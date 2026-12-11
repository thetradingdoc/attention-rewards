"""Persistent sandbox order observations; sandbox execution is not redemption."""
import json
class SandboxState:
    def __init__(self,wallet):
        self.wallet=wallet
        with wallet.tx() as c:
            c.execute("CREATE TABLE IF NOT EXISTS sandbox_orders(user TEXT,id TEXT,amount INTEGER,observation TEXT,PRIMARY KEY(user,id))")
    def record(self,user,pid,amount,result):
        if result.get("mode")!="sandbox": raise ValueError("Sandbox response required")
        with self.wallet.tx() as c:
            r=c.execute("SELECT amount,observation FROM sandbox_orders WHERE user=? AND id=?",(user,pid)).fetchone()
            if r and (r["amount"]!=amount or json.loads(r["observation"])["order_id"]!=result["order_id"]): raise ValueError("Order conflict")
            c.execute("INSERT INTO sandbox_orders VALUES(?,?,?,?) ON CONFLICT(user,id) DO UPDATE SET observation=excluded.observation",(user,pid,amount,json.dumps(result)))
        return result
    def get(self,user):
        with self.wallet.tx() as c:
            return [dict(id=r["id"],amount_cents=r["amount"],**json.loads(r["observation"])) for r in c.execute("SELECT id,amount,observation FROM sandbox_orders WHERE user=?",(user,))]
