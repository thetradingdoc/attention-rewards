"""Provider adapters. Live conversions remain quarantined until independently reconciled."""
import os, re, hmac, hashlib, base64
from decimal import Decimal
from urllib.parse import urlencode, urlsplit
from .catalog import request_json, minor

def lootably_postback(fields, secret):
    keys=("userID","ip","revenue","currencyReward","transactionID","offerID","status","hash")
    if len(secret)<16 or any(not isinstance(fields.get(k),str) or not fields[k] or len(fields[k])>512 for k in keys):
        raise ValueError("Invalid callback configuration or fields")
    if fields["status"]!="1": raise ValueError("Unsupported callback status")
    expected=hashlib.sha256(("".join(fields[k] for k in keys[:4])+secret).encode()).hexdigest()
    if not hmac.compare_digest(expected,fields["hash"]): raise ValueError("Invalid callback")
    # Callback hash does not independently bind every metadata field; report must corroborate.
    return {k:fields[k] for k in ("transactionID","userID","offerID","revenue","currencyReward")}

def lootably_report(start,end):
    if os.getenv("LOOTABLY_APPROVED")!="yes": raise RuntimeError("Provider not approved")
    response=request_json("https://api.lootably.com/api/v2/report/generate",
      dict(apiKey=os.environ["LOOTABLY_API_KEY"],placementID=os.environ["LOOTABLY_PLACEMENT_ID"],
           startingDate=start,endingDate=end,reportType="conversions"))
    if response.get("success") is not True or not isinstance(response.get("data"),list):
        raise RuntimeError("Invalid reporting response")
    return response["data"]

def normalize_edgecash(row,country,share_bps):
    if type(share_bps) is not int or not 1<=share_bps<=10000: raise ValueError("Invalid reward share")
    events=row.get("events",[])
    if row.get("currency")!="USD" or len(events)!=1: return None
    ev=events[0]
    if not all(ev.get(k) is False for k in ("is_completed","is_pending_review","is_attempted")): return None
    cats=[str(x.get("name","")).lower() for x in row.get("categories",[]) if isinstance(x,dict)]
    if any(x in cats for x in ("casino","gambling","finance","credit card")): return None
    link=row.get("tracking_link")
    if not isinstance(link,str) or urlsplit(link).scheme!="https" or urlsplit(link).hostname!="edgecash.ai": return None
    overrides=[x["payout"] for x in ev.get("geo_payouts",[]) if x.get("country")==country]
    if len(overrides)>1: return None
    gross=minor(overrides[0] if overrides else ev.get("payout"),100)
    if gross is None: return None
    reward=gross*share_bps//10000
    if reward<=0: return None
    duration=ev.get("estimated_time_to_complete")
    if type(duration) is not int or not 1<=duration<=86400: duration=None
    kind="video" if any(x in cats for x in ("video","videos")) else "survey" if "surveys" in cats else "offer"
    if type(row.get("id")) is not int or type(ev.get("id")) is not int: return None
    return dict(id=f'edgecash:{row["id"]}:{ev["id"]}',title=str(row.get("display_name") or row.get("name") or "")[:200],
      tags=cats,kind=kind,seconds=duration,cents=reward,provider="edgecash",mode="live_inventory",no_spend=None,
      gross_cents=gross,terms=str(row.get("display_description") or row.get("description") or "")[:1000],launch_url=link)

def fetch_edgecash(user,country,platform):
    if os.getenv("EDGECASH_APPROVED")!="yes": raise RuntimeError("Provider not approved")
    if not re.fullmatch("[A-Z]{2}",country) or platform not in (2,3,4): raise ValueError("Invalid targeting")
    pub=os.environ["EDGECASH_PUBLISHER_ID"]
    if not re.fullmatch("[A-Za-z0-9_-]{1,80}",pub): raise ValueError("Invalid publisher")
    basic=base64.b64encode((pub+":"+os.environ["EDGECASH_API_KEY"]).encode()).decode()
    q=urlencode({"subid1":user,"countries[]":country,"platforms[]":platform,"per_page":100})
    result=request_json("https://edgecash.ai/api/v1/publishers/"+pub+"/offers?"+q,headers={"Authorization":"Basic "+basic})
    if not isinstance(result.get("data"),list): raise RuntimeError("Invalid catalog")
    share=int(os.environ["EDGECASH_REWARD_BPS"])
    return [o for r in result["data"] if (o:=normalize_edgecash(r,country,share)) is not None]
