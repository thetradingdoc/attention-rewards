"""Pre-provisioned test accounts; service-side secrets only. No public registration."""
import os,json,hmac,re
def accounts():
    raw=json.loads(os.environ.get("DEMO_ACCOUNTS_JSON","{}"))
    if not isinstance(raw,dict) or not raw: raise ValueError("Configure demo accounts")
    if any(not isinstance(u,str) or not re.fullmatch("[A-Za-z0-9_-]{1,60}",u) or not isinstance(t,str) or len(t)<32 for u,t in raw.items()):
        raise ValueError("Invalid account mapping")
    if len(set(raw.values()))!=len(raw): raise ValueError("Duplicate credentials")
    return raw
def identify(header,users):
    if not isinstance(header,str) or not header.startswith("Bearer "): return None
    token=header[7:]
    return next((u for u,t in users.items() if hmac.compare_digest(token,t)),None)
