"""Pure catalog normalization. No network access or activity tracking.

Provider responses must be obtained through approved integrations. Preview
records are not eligible for recommendations, activity launch or wallet credit.
"""
from decimal import Decimal, InvalidOperation

def amount(value, cents_per_unit):
    try:
        n=Decimal(str(value))*Decimal(str(cents_per_unit))
        if n.is_finite() and n>0 and n<=1000000 and n==n.to_integral_value():
            return int(n)
    except (InvalidOperation, ValueError, TypeError):
        pass
    return None

def duration(value, multiplier=1):
    return amount(value,multiplier) if value is not None else None

def make(provider, identifier, title, kind, cents, seconds, description):
    if not isinstance(identifier,(str,int)) or isinstance(identifier,bool) or not str(identifier): return None
    if not isinstance(title,str) or not title.strip() or cents is None: return None
    return dict(provider=provider,id=provider+":"+str(identifier)[:180],title=title[:200],
        kind=kind,cents=cents,seconds=seconds,terms=description[:1000] if isinstance(description,str) else "",
        mode="catalog_preview",launch_ready=False,no_spend=None)

def offerwallme(row,section,cents_per_unit):
    if section=="offers" and row.get("is_multi_step") is False:
        return make("offerwallme",row.get("id"),row.get("title") or row.get("name"),"offer",
            amount(row.get("reward"),cents_per_unit),None,row.get("description"))
    if section=="surveys" and row.get("prescreener_required") is False:
        return make("offerwallme",row.get("id"),row.get("title") or row.get("name"),"survey",
            amount(row.get("reward"),cents_per_unit),duration(row.get("loi"),60),row.get("description"))
    # PTC rows do not expose a standalone ID in the documented sample.
    # Never infer an ID or a video category from a tracking URL.
    return None

def clixwall(row,listing_is_user_usd=False):
    # Do not guess whether listing payout represents consumer or publisher revenue.
    if listing_is_user_usd is not True or row.get("currency") not in ("USD","$"): return None
    kind="survey" if str(row.get("category","")).lower() in ("survey","surveys") else "offer"
    return make("clixwall",row.get("id"),row.get("name"),kind,amount(row.get("payout"),100),
        None,row.get("description"))

def bitlabs(row,cents_per_unit):
    events=row.get("events")
    if not isinstance(events,list) or len(events)!=1 or not isinstance(events[0],dict): return None
    ev=events[0]
    if ev.get("payable") is not True or ev.get("multiple_conversions_allowed") is not False or ev.get("type")!="flat" or ev.get("status")!="": return None
    if row.get("completed") is True: return None
    return make("bitlabs",row.get("id"),row.get("anchor"),"offer",amount(ev.get("points"),cents_per_unit),
        duration(ev.get("ttc_minutes"),60),row.get("requirements") or row.get("description"))

def monlix(row,cents_per_unit,sale_active=False):
    if row.get("multiEvent") is not False: return None
    events=row.get("events"); reward=row.get("totalRewards")
    if not isinstance(events,list) or len(events)!=1 or not isinstance(events[0],dict) or not isinstance(reward,dict): return None
    ev=events[0]
    if reward.get("variable") is not False or ev.get("isIAP") is not False or ev.get("multipleTimes") is not False: return None
    raw=reward.get("sale") if sale_active and reward.get("sale") is not None else reward.get("default")
    return make("monlix",row.get("id"),row.get("name"),"offer",amount(raw,cents_per_unit),None,row.get("description"))
