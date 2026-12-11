"""Explicit demo/live modes, approved providers and durable per-user catalog snapshots."""
import os,json,time,ipaddress,re
from .catalog import fixtures,fetch_lootably
from .providers import fetch_edgecash
from .recommend import profile,recommend
from .wallet import now

class Discovery:
    def __init__(self,wallet):
        self.wallet=wallet
        with wallet.tx() as c:
            c.execute("CREATE TABLE IF NOT EXISTS catalog_snapshot(user TEXT, provider TEXT, offer TEXT, data TEXT, fetched INTEGER, PRIMARY KEY(user,provider,offer))")
            c.execute("CREATE TABLE IF NOT EXISTS consumer_profile(user TEXT PRIMARY KEY, data TEXT NOT NULL)")
            c.execute("CREATE TABLE IF NOT EXISTS preference_revision(user TEXT PRIMARY KEY, revision INTEGER NOT NULL)")
    def save_profile(self,user,p):
        p=profile(p)
        with self.wallet.tx() as c:
            self.write_profile(c,user,p)
        return p
    def write_profile(self,c,user,p):
        c.execute("INSERT INTO consumer_profile VALUES(?,?) ON CONFLICT(user) DO UPDATE SET data=excluded.data",(user,json.dumps(p)))
        c.execute("INSERT INTO preference_revision VALUES(?,1) ON CONFLICT(user) DO UPDATE SET revision=revision+1",(user,))
        tables={r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if "preference_proposals" in tables: c.execute("DELETE FROM preference_proposals WHERE user=?",(user,))
        if not p["consent"]:
            c.execute("DELETE FROM catalog_snapshot WHERE user=?",(user,))
            c.execute("DELETE FROM feedback WHERE user=?",(user,))
            if "learning_feedback" in tables: c.execute("DELETE FROM learning_feedback WHERE user=?",(user,))
    def get_profile(self,user):
        with self.wallet.tx() as c:
            r=c.execute("SELECT data FROM consumer_profile WHERE user=?",(user,)).fetchone()
        return json.loads(r[0]) if r else None
    def fetch(self,user,provider,context):
        p=self.get_profile(user)
        if not p or not p["consent"]: raise ValueError("Opt-in required")
        # Only the authenticated Base44 server may provide this context; never invent it.
        if os.getenv("LIVE_DISCOVERY_ENABLED")!="yes": raise RuntimeError("Live discovery disabled")
        if not isinstance(context,dict): raise ValueError("Context required")
        if provider=="lootably":
            ip=str(ipaddress.ip_address(context["ip_address"]))
            if not ipaddress.ip_address(ip).is_global: raise ValueError("Real public user IP required")
            ua=context["user_agent"]
            if not isinstance(ua,str) or not 1<=len(ua)<=512: raise ValueError("Invalid user agent")
            rows=fetch_lootably(user,ip,ua)
        elif provider=="edgecash":
            rows=fetch_edgecash(user,context["country"],context["platform"])
        else: raise ValueError("Unknown provider")
        fetched=int(time.time()); unique={}
        for o in rows:
            if o.get("provider")!=provider or o.get("mode")!="live_inventory": raise RuntimeError("Invalid inventory provenance")
            if o["id"] in unique: continue
            unique[o["id"]]=dict(o,fetched_at=fetched)
        with self.wallet.tx() as c:
            r=c.execute("SELECT data FROM consumer_profile WHERE user=?",(user,)).fetchone()
            if not r or not json.loads(r[0])["consent"]: raise ValueError("Opt-in withdrawn")
            c.execute("DELETE FROM catalog_snapshot WHERE user=? AND provider=?",(user,provider))
            c.executemany("INSERT INTO catalog_snapshot VALUES(?,?,?,?,?)",[(user,provider,k,json.dumps(v),fetched) for k,v in unique.items()])
        return dict(mode="live_inventory",provider=provider,fetched_at=fetched,count=len(unique),offers=[public(o) for o in unique.values()])
    def offers(self,user,mode):
        if mode=="demo": return fixtures()
        if mode!="live_inventory": raise ValueError("Explicit mode required")
        p=self.get_profile(user)
        if not p or not p["consent"]: return []
        ttl=int(os.getenv("LIVE_CATALOG_TTL_SECONDS","600"))
        if not 1<=ttl<=1200: raise ValueError("Invalid TTL")
        with self.wallet.tx() as c:
            rows=c.execute("SELECT data FROM catalog_snapshot WHERE user=? AND fetched>=?",(user,int(time.time())-ttl)).fetchall()
        return [json.loads(r[0]) for r in rows]
    def plan(self,user,mode,use_oasis=False):
        p=self.get_profile(user)
        if not p: raise ValueError("Save preferences first")
        rows=self.offers(user,mode)
        seen=self.wallet.completed(user) if mode=="demo" else self.live_seen(user)
        result=recommend(p,rows,self.wallet.feedback(user),seen,use_oasis)
        for k in ("plan","ranked"): result[k]=[public(o) for o in result[k]]
        return dict(result,mode=mode,offer_count=len(rows))
    def live_seen(self,user):
        with self.wallet.tx() as c:
            if not c.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='conversion_events'").fetchone(): return []
            return ["lootably:"+r[0] for r in c.execute("SELECT DISTINCT offer FROM conversion_events WHERE user=?",(user,))]
    def launch(self,user,offer_id):
        p=self.get_profile(user)
        if not p or not p["consent"]: raise ValueError("Opt-in required")
        from .recommend import eligible
        candidates=eligible(p,self.offers(user,"live_inventory"),self.live_seen(user))
        # Return the provider's per-user tracking link only after explicit selection; no automatic visit.
        for o in candidates:
            if o["id"]==offer_id:
                return dict(mode="live_inventory",offer_id=offer_id,launch_url=o["launch_url"],note="Complete personally; reward not yet confirmed.")
        raise ValueError("Offer unavailable or ineligible")

def public(o):
    # Tracking links and private identifiers never enter agent context or catalog list.
    return {k:v for k,v in o.items() if k not in ("launch_url","raw_reward")}
