"""Approved inventory adapter and explicit fictional fixtures."""
import json, os
from decimal import Decimal, InvalidOperation
from urllib.request import Request, urlopen
from urllib.parse import urlsplit

FIXTURES = [
 dict(id="demo-reggae", title="Reggae music video", tags=["reggae","music"], kind="video", seconds=180, cents=5),
 dict(id="demo-tech", title="Technology video", tags=["technology","ai"], kind="video", seconds=300, cents=8),
 dict(id="demo-survey", title="Music preferences survey", tags=["music"], kind="survey", seconds=420, cents=40),
 dict(id="demo-unknown", title="Music discovery offer", tags=["music"], kind="offer", seconds=None, cents=25),
]
def fixtures():
    return [dict(o, mode="demo", provider="fixture", no_spend=True) for o in FIXTURES]

def request_json(url, payload=None, headers=None, timeout=15):
    h={"Accept":"application/json", **(headers or {})}
    data=None
    if payload is not None:
        h["Content-Type"]="application/json"
        data=json.dumps(payload).encode()
    with urlopen(Request(url, data=data, headers=h), timeout=timeout) as r:
        return json.load(r)

def minor(value, cents_per_unit):
    try:
        d=Decimal(str(value))*Decimal(str(cents_per_unit))
        if not d.is_finite() or d <= 0 or d > 1000000 or d != d.to_integral_value():
            return None
        return int(d)
    except (InvalidOperation, ValueError, TypeError):
        return None

def normalize(raw, cents_per_unit):
    # No guessing duration, spending requirements, or points conversion.
    if raw.get("type") != "singlestep" or not isinstance(raw.get("offerID"),str):
        return None
    cats=raw.get("categories",[])
    if not isinstance(cats,list) or not all(isinstance(c,str) for c in cats):
        return None
    cents=minor(raw.get("currencyReward"),cents_per_unit)
    if cents is None: return None
    kind=next((x for x in ("video","survey") if x in cats),"offer")
    link=raw.get("link","")
    if not isinstance(link,str) or urlsplit(link).scheme!="https" or not urlsplit(link).hostname:
        return None
    return dict(id="lootably:"+raw["offerID"], title=str(raw.get("name",""))[:200],
        tags=cats, kind=kind, seconds=None, cents=cents, mode="live_inventory",
        provider="lootably", no_spend=None, terms=str(raw.get("description",""))[:1000],
        raw_reward=str(raw["currencyReward"]), launch_url=link)

def fetch_lootably(user_id, ip_address, user_agent):
    """Server-only, one real user; caller must obtain consent and trusted IP/UA.
    Explicit placement confirmation and currency conversion required. Preview only."""
    if os.getenv("LOOTABLY_APPROVED")!="yes":
        raise RuntimeError("Provider approval not confirmed")
    rate=Decimal(os.environ["LOOTABLY_CENTS_PER_UNIT"])
    if not rate.is_finite() or rate<=0: raise ValueError("Invalid reward conversion")
    body={"apiKey":os.environ["LOOTABLY_API_KEY"],"placementID":os.environ["LOOTABLY_PLACEMENT_ID"],
          "userData":{"userID":user_id,"ipAddress":ip_address,"userAgentHeader":user_agent}}
    raw=request_json("https://api.lootably.com/api/v2/offers/get",body)
    # Handle documented list and explicit wrapped list; fail closed on other response.
    rows=raw.get("data",{}).get("offers") if isinstance(raw,dict) and raw.get("success") is True and isinstance(raw.get("data"),dict) else None
    if not isinstance(rows,list): raise RuntimeError("Unrecognized provider response")
    return [o for r in rows if isinstance(r,dict) and (o:=normalize(r,rate)) is not None]
