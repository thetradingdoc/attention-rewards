"""SQLite transactional DEMO ledger. No live-money writes."""
import sqlite3, uuid
from datetime import datetime, timezone
from contextlib import contextmanager

def now(): return datetime.now(timezone.utc).isoformat()
class Wallet:
    def __init__(self,path):
        self.path=path
        with self.tx() as c:
            c.executescript("""
            CREATE TABLE IF NOT EXISTS entries(id INTEGER PRIMARY KEY,user TEXT NOT NULL,event TEXT NOT NULL,bucket TEXT NOT NULL,cents INTEGER NOT NULL,created TEXT NOT NULL,UNIQUE(user,event,bucket));
            CREATE TABLE IF NOT EXISTS completions(user TEXT NOT NULL,offer TEXT NOT NULL,amount INTEGER NOT NULL,state TEXT NOT NULL,PRIMARY KEY(user,offer));
            CREATE TABLE IF NOT EXISTS payouts(user TEXT NOT NULL,id TEXT NOT NULL,amount INTEGER NOT NULL,state TEXT NOT NULL,receipt TEXT,PRIMARY KEY(user,id));
            CREATE TABLE IF NOT EXISTS feedback(user TEXT NOT NULL,offer TEXT NOT NULL,value INTEGER NOT NULL,PRIMARY KEY(user,offer));
            """)
    @contextmanager
    def tx(self):
        c=sqlite3.connect(self.path,timeout=10)
        c.row_factory=sqlite3.Row
        try:
            c.execute("BEGIN IMMEDIATE")
            yield c
            c.commit()
        except BaseException:
            c.rollback(); raise
        finally: c.close()
    def entry(self,c,u,event,bucket,amount):
        c.execute("INSERT INTO entries(user,event,bucket,cents,created) VALUES(?,?,?,?,?)",(u,event,bucket,amount,now()))
    def balance(self,c,u,bucket):
        return c.execute("SELECT COALESCE(SUM(cents),0) FROM entries WHERE user=? AND bucket=?",(u,bucket)).fetchone()[0]
    def snapshot(self,u):
        with self.tx() as c:
            b={k:self.balance(c,u,k) for k in ("pending","available","reserved","paid","reversed")}
            rows=[dict(r) for r in c.execute("SELECT event,bucket,cents,created FROM entries WHERE user=? ORDER BY id DESC LIMIT 100",(u,))]
            payouts=[dict(r) for r in c.execute("SELECT id,amount,state,receipt FROM payouts WHERE user=?",(u,))]
            return dict(mode="demo",currency="USD",balances=b,transactions=rows,payouts=payouts)
    def completed(self,u):
        with self.tx() as c: return [r[0] for r in c.execute("SELECT offer FROM completions WHERE user=?",(u,))]
    def complete(self,u,offer):
        if offer.get("mode")!="demo": raise ValueError("Only fixture completions supported")
        oid=offer["id"]; amount=offer["cents"]
        with self.tx() as c:
            old=c.execute("SELECT amount FROM completions WHERE user=? AND offer=?",(u,oid)).fetchone()
            if old: return False
            c.execute("INSERT INTO completions VALUES(?,?,?,?)",(u,oid,amount,"pending"))
            self.entry(c,u,"complete:"+oid,"pending",amount)
            return True
    def settle(self,u,oid):
        with self.tx() as c:
            r=c.execute("SELECT amount,state FROM completions WHERE user=? AND offer=?",(u,oid)).fetchone()
            if not r: raise ValueError("Unknown completion")
            if r["state"]!="pending": return False
            self.entry(c,u,"settle:"+oid,"pending",-r["amount"])
            self.entry(c,u,"settle:"+oid,"available",r["amount"])
            c.execute("UPDATE completions SET state='cleared' WHERE user=? AND offer=?",(u,oid))
            return True
    def reverse(self,u,oid):
        with self.tx() as c:
            r=c.execute("SELECT amount,state FROM completions WHERE user=? AND offer=?",(u,oid)).fetchone()
            if not r: raise ValueError("Unknown completion")
            if r["state"]=="reversed": return False
            bucket="pending" if r["state"]=="pending" else "available"
            if self.balance(c,u,bucket)<r["amount"]: raise ValueError("Insufficient balance for reversal; review required")
            self.entry(c,u,"reverse:"+oid,bucket,-r["amount"])
            self.entry(c,u,"reverse:"+oid,"reversed",r["amount"])
            c.execute("UPDATE completions SET state='reversed' WHERE user=? AND offer=?",(u,oid))
            return True
    def reserve(self,u,pid,amount):
        uuid.UUID(pid)
        if type(amount) is not int or amount<=0: raise ValueError("Invalid amount")
        with self.tx() as c:
            r=c.execute("SELECT amount,state,receipt FROM payouts WHERE user=? AND id=?",(u,pid)).fetchone()
            if r:
                if r["amount"]!=amount: raise ValueError("Idempotency conflict")
                return dict(r)
            if amount>self.balance(c,u,"available"): raise ValueError("Insufficient cleared funds")
            self.entry(c,u,"reserve:"+pid,"available",-amount)
            self.entry(c,u,"reserve:"+pid,"reserved",amount)
            c.execute("INSERT INTO payouts VALUES(?,?,?,?,NULL)",(u,pid,amount,"reserved"))
            return dict(amount=amount,state="reserved",receipt=None)
    def finish(self,u,pid,success):
        with self.tx() as c:
            r=c.execute("SELECT amount,state,receipt FROM payouts WHERE user=? AND id=?",(u,pid)).fetchone()
            if not r: raise ValueError("Unknown payout")
            if r["state"]!="reserved": return dict(r)
            state="paid" if success else "failed"; receipt="DEMO-"+pid if success else None
            self.entry(c,u,"finish:"+pid,"reserved",-r["amount"])
            self.entry(c,u,"finish:"+pid,"paid" if success else "available",r["amount"])
            c.execute("UPDATE payouts SET state=?,receipt=? WHERE user=? AND id=?",(state,receipt,u,pid))
            return dict(amount=r["amount"],state=state,receipt=receipt)
    def rate(self,u,offer,value):
        if type(value) is not int or value not in (-1,0,1): raise ValueError("Invalid feedback")
        with self.tx() as c:
            c.execute("INSERT INTO feedback VALUES(?,?,?) ON CONFLICT(user,offer) DO UPDATE SET value=excluded.value",(u,offer,value))
    def feedback(self,u):
        with self.tx() as c: return {r[0]:r[1] for r in c.execute("SELECT offer,value FROM feedback WHERE user=?",(u,))}
