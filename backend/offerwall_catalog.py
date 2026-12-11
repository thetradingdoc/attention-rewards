"""Validate Offerwall.me catalog responses supplied by an approved server integration.
No network calls, tracking URLs, wallet writes, or credential handling.
"""
from decimal import Decimal, InvalidOperation
from .provider_preview import offerwallme

def validate_catalog(section, payload, cents_per_unit):
    if section not in ("offers","surveys","ptc"): raise ValueError("Unknown catalog section")
    try: rate=Decimal(str(cents_per_unit))
    except InvalidOperation: raise ValueError("Invalid conversion") from None
    if not rate.is_finite() or rate<=0: raise ValueError("Invalid conversion")
    if not isinstance(payload,dict): raise ValueError("Invalid provider response")
    status=payload.get("status")
    if type(status) is not int: raise ValueError("Invalid provider status")
    base=dict(provider="offerwallme",section=section,provider_status=status,mode="catalog_preview",count=0,excluded=0,offers=[],earned_cents=0)
    if status==404 and payload.get("message")=="No data found":
        return dict(base,state="empty")
    if status!=200:
        return dict(base,state="authentication_or_identity_error" if status==403 else "provider_error")
    rows=payload.get("data")
    if not isinstance(rows,list) or len(rows)>5000: raise ValueError("Invalid catalog list")
    offers=[]; seen=set()
    for row in rows:
        if not isinstance(row,dict): continue
        # PTC has no standalone ID in the documented response; report its count only.
        # Never infer a video label or an activity ID from a tracking URL.
        if section=="ptc": continue
        o=offerwallme(row,section,rate)
        if o is None or o["id"] in seen: continue
        seen.add(o["id"])
        # No raw provider URLs or credentials are returned, even in descriptive text.
        # Titles and descriptions are not needed in a diagnostic response.
        offers.append(dict(kind=o["kind"],cents=o["cents"],seconds=o["seconds"],launch_ready=False))
    return dict(base,state="catalog_received" if rows else "empty",count=len(rows),excluded=len(rows)-len(offers),offers=offers)
