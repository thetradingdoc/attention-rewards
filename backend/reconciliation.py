"""Durable live-provider evidence inbox, isolated from the demo wallet."""
import sqlite3,json,hashlib
from decimal import Decimal,InvalidOperation
from .wallet import now

class Evidence:
    def __init__(self,wallet):
        self.wallet=wallet
        with wallet.tx() as c:
            c.execute("""CREATE TABLE IF NOT EXISTS provider_evidence(provider TEXT,txid TEXT,user TEXT,offer TEXT,
                reward TEXT,revenue TEXT,digest TEXT,state TEXT,created TEXT, PRIMARY KEY(provider,txid))""")
    def ingest(self,event,known_users):
        if event["userID"] not in known_users: raise ValueError("Unknown mapped user")
        for key in ("currencyReward","revenue"):
            d=Decimal(event[key])
            if not d.is_finite() or d<=0: raise ValueError("Invalid amount")
        digest=hashlib.sha256(json.dumps(event,sort_keys=True).encode()).hexdigest()
        with self.wallet.tx() as c:
            old=c.execute("SELECT digest FROM provider_evidence WHERE provider='lootably' AND txid=?",(event["transactionID"],)).fetchone()
            if old:
                if old["digest"]!=digest: raise ValueError("Conflicting event")
                return False
            c.execute("INSERT INTO provider_evidence VALUES(?,?,?,?,?,?,?,?,?)",("lootably",event["transactionID"],event["userID"],event["offerID"],event["currencyReward"],event["revenue"],digest,"unreconciled",now()))
            return True
    def reconcile(self,rows):
        """Match authenticated provider report. Never infer funding from conversion reports."""
        confirmed=0; conflicts=0
        with self.wallet.tx() as c:
            for r in rows:
                if not isinstance(r,dict): continue
                old=c.execute("SELECT * FROM provider_evidence WHERE provider='lootably' AND txid=?",(r.get("transactionID"),)).fetchone()
                if not old: continue
                try:
                    match=(r["userID"]==old["user"] and r["offerID"]==old["offer"] and
                      Decimal(str(r["currencyReward"]))==Decimal(old["reward"]) and Decimal(str(r["revenue"]))==Decimal(old["revenue"]))
                except (KeyError,InvalidOperation,TypeError,ValueError): match=False
                state="report_matched" if match else "review_required"
                c.execute("UPDATE provider_evidence SET state=? WHERE provider='lootably' AND txid=?",(state,old["txid"]))
                confirmed+=int(match); conflicts+=int(not match)
        return dict(matched=confirmed,conflicts=conflicts,cleared_cents=0)
    def for_user(self,user):
        with self.wallet.tx() as c:
            return [dict(r) for r in c.execute("SELECT provider,txid,offer,reward,revenue,state,created FROM provider_evidence WHERE user=? ORDER BY created DESC LIMIT 100",(user,))]
