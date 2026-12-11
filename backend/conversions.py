"""Lootably conversion webhook evidence. No live funds created by webhook."""
import hmac,json,hashlib
from decimal import Decimal,InvalidOperation
from datetime import datetime,timezone
from .wallet import now

def parse_webhook(headers,body,secret,placement):
    if not secret or not placement or not hmac.compare_digest(headers.get("x-lootably-webhook-secret",""),secret): raise ValueError("Invalid webhook")
    wid=headers.get("x-lootably-webhook-id","")
    ts=headers.get("x-lootably-webhook-timestamp","")
    event=body.get("event"); data=body.get("data")
    if event not in ("pending","approved","rejected") or headers.get("x-lootably-webhook-type")!=event or not isinstance(data,dict): raise ValueError("Invalid event")
    if data.get("placementID")!=placement or data.get("offerType")!="singlestep": raise ValueError("Unrecognized placement or offer type")
    for value in (wid,data.get("userID"),data.get("transactionID"),data.get("offerID")):
        if not isinstance(value,str) or not 1<=len(value)<=200: raise ValueError("Invalid identifier")
    stamp=datetime.fromisoformat(ts.replace("Z","+00:00"))
    if stamp.tzinfo is None: raise ValueError("Timestamp must include timezone")
    # Delayed provider delivery allowed; store immutable history and use conservative status rules.
    out=dict(webhook_id=wid,event=event,user=data["userID"],tx=data["transactionID"],offer=data["offerID"],timestamp=stamp.astimezone(timezone.utc).isoformat())
    for name in ("revenue","currencyReward"):
        d=Decimal(str(data[name]))
        if not d.is_finite() or d<0 or d>1000000: raise ValueError("Invalid amount")
        out[name]=str(d.normalize())
    return out

class Conversions:
    def __init__(self,wallet):
        self.wallet=wallet
        with wallet.tx() as c:
            c.execute("""CREATE TABLE IF NOT EXISTS conversion_events(wid TEXT PRIMARY KEY, tx TEXT, user TEXT, offer TEXT, event TEXT, timestamp TEXT, reward TEXT, revenue TEXT, digest TEXT)""")
    def ingest(self,e,users):
        if e["user"] not in users: raise ValueError("Unknown user")
        # Delivery timestamp can change on retry; event identity must not.
        digest=hashlib.sha256(json.dumps({k:v for k,v in e.items() if k!="timestamp"},sort_keys=True).encode()).hexdigest()
        with self.wallet.tx() as c:
            old=c.execute("SELECT digest FROM conversion_events WHERE wid=?",(e["webhook_id"],)).fetchone()
            if old:
                if old[0]!=digest: raise ValueError("Conflicting webhook")
                return False
            other=c.execute("SELECT user,offer FROM conversion_events WHERE tx=? LIMIT 1",(e["tx"],)).fetchone()
            if other and (other["user"],other["offer"])!=(e["user"],e["offer"]): raise ValueError("Conflicting conversion")
            c.execute("INSERT INTO conversion_events VALUES(?,?,?,?,?,?,?,?,?)",(e["webhook_id"],e["tx"],e["user"],e["offer"],e["event"],e["timestamp"],e["currencyReward"],e["revenue"],digest))
            return True
    def summary(self,user):
        with self.wallet.tx() as c:
            rows=c.execute("SELECT tx,offer,event,timestamp,reward,revenue FROM conversion_events WHERE user=? ORDER BY timestamp DESC",(user,)).fetchall()
        grouped={}
        for r in rows: grouped.setdefault(r["tx"],[]).append(dict(r))
        result=[]
        for tx,events in grouped.items():
            latest=events[0]
            # Rejection wins conservatively, even for out-of-order delivery; later approval needs review.
            state="rejected_review" if any(x["event"]=="rejected" for x in events) else "approved_unsettled" if any(x["event"]=="approved" for x in events) else "pending"
            if len({(x["reward"],x["revenue"]) for x in events})>1: state="amount_review"
            result.append(dict(transaction_id=tx,offer_id=latest["offer"],provider_state=state,provider_reward=latest["reward"],provider_revenue=latest["revenue"],cleared_cents=0))
        return result
