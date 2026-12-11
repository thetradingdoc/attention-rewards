"""Bounded, explicit category learning; no financial or implicit engagement signals."""
import re, time, math
from collections import defaultdict

def features(o):
    vals={"kind:"+o["kind"]}
    for t in o.get("tags",[]):
        if isinstance(t,str):
            t=t.lower().strip()
            if re.fullmatch(r"[a-z0-9][a-z0-9 &+_-]{0,39}",t): vals.add("tag:"+t)
    return sorted(vals)[:16]

class Learning:
    def __init__(self,discovery):
        self.d=discovery; self.w=discovery.wallet
        with self.w.tx() as c:
            c.execute("""CREATE TABLE IF NOT EXISTS learning_feedback(user TEXT,mode TEXT,offer TEXT,value INTEGER,features TEXT,updated INTEGER,PRIMARY KEY(user,mode,offer))""")
    def record(self,user,mode,oid,value):
        import json
        if type(value) is not int or value not in (-1,0,1): raise ValueError("Feedback must be -1, 0 or 1")
        p=self.d.get_profile(user)
        if not p or not p["consent"]: raise ValueError("Consent required")
        o=next((o for o in self.d.offers(user,mode) if o["id"]==oid),None)
        if o is None: raise ValueError("Unknown or expired offer")
        with self.w.tx() as c:
            row=c.execute("SELECT data FROM consumer_profile WHERE user=?",(user,)).fetchone()
            if not row or not json.loads(row[0])["consent"]: raise ValueError("Consent required")
            if value==0: c.execute("DELETE FROM learning_feedback WHERE user=? AND mode=? AND offer=?",(user,mode,oid))
            else: c.execute("INSERT INTO learning_feedback VALUES(?,?,?,?,?,?) ON CONFLICT(user,mode,offer) DO UPDATE SET value=excluded.value,features=excluded.features,updated=excluded.updated",(user,mode,oid,value,json.dumps(features(o)),int(time.time())))
            # Bound per-user data. Explicit ratings only; no repeated-event amplification.
            c.execute("DELETE FROM learning_feedback WHERE user=? AND mode=? AND offer NOT IN (SELECT offer FROM learning_feedback WHERE user=? AND mode=? ORDER BY updated DESC,offer LIMIT 200)",(user,mode,user,mode))
    def summary(self,user,mode):
        import json
        if mode not in ("demo","live_inventory"): raise ValueError("Invalid mode")
        counts=defaultdict(float); exact={}; now=int(time.time())
        with self.w.tx() as c:
            rows=c.execute("SELECT offer,value,features,updated FROM learning_feedback WHERE user=? AND mode=?",(user,mode)).fetchall()
        for r in rows:
            weight=2**(-max(0,now-r["updated"])/(30*86400))
            exact[r["offer"]]=r["value"]*weight
            for f in json.loads(r["features"]): counts[f]+=r["value"]*weight
        return dict(mode=mode,ratings=len(rows),feature_weights={k:round(max(-3,min(3,v)),3) for k,v in sorted(counts.items())},exact=exact)
    def scores(self,user,mode,offers):
        s=self.summary(user,mode)
        return {o["id"]:max(-3,min(3,s["exact"].get(o["id"],0)+sum(s["feature_weights"].get(f,0) for f in features(o))/max(1,len(features(o))))) for o in offers}
    def reset(self,user):
        with self.w.tx() as c:
            c.execute("DELETE FROM learning_feedback WHERE user=?",(user,))
            c.execute("DELETE FROM feedback WHERE user=?",(user,))
