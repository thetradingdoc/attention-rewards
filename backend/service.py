"""Multi-account demo HTTP API; protected provider evidence and sandbox checkout.
Use only behind a trusted TLS gateway, for a small pre-provisioned hackathon pilot."""
import os,json,hmac
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from urllib.parse import urlsplit,parse_qs
from .auth import accounts,identify
from .catalog import fixtures
from .recommend import recommend
from .wallet import Wallet
from .providers import lootably_postback,lootably_report
from .reconciliation import Evidence
from .payout import create_sandbox_order,lookup_sandbox_order
from .discovery import Discovery
from .conversions import Conversions,parse_webhook
from .sandbox_state import SandboxState
from .api_v4 import APIv4
from pathlib import Path

def handler(wallet,users,operator):
    if len(operator)<32 or operator in users.values(): raise ValueError("Separate operator token required")
    evidence=Evidence(wallet); discovery=Discovery(wallet); conversions=Conversions(wallet); sandbox=SandboxState(wallet); offers=fixtures(); by={o["id"]:o for o in offers}
    v4=APIv4(discovery)
    # Oasis room is dedicated to a single configured account, not shared among customers.
    oasis_user=os.getenv("OASIS_DEMO_USER","")
    class H(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def reply(self,status,obj,plain=False):
            data=(obj if plain else json.dumps(obj)).encode()
            self.send_response(status); self.send_header("Content-Type","text/plain" if plain else "application/json")
            self.send_header("Cache-Control","no-store"); self.send_header("Content-Length",str(len(data)))
            self.end_headers(); self.wfile.write(data)
        def route(self):
            path=urlsplit(self.path)
            if path.path=="/health" and self.command=="GET":
                return self.reply(200,{"mode":"demo","live_money":False,"sandbox_enabled":os.getenv("TREMENDOUS_SANDBOX_ENABLED")=="yes"})
            if path.path=="/openapi.json" and self.command=="GET":
                return self.reply(200,json.loads((Path(__file__).parent/"openapi.json").read_text()))
            try:
                if path.path=="/v2/provider/lootably" and self.command=="GET":
                    if os.getenv("LOOTABLY_APPROVED")!="yes": return self.reply(503,{"error":"Provider disabled"})
                    raw=parse_qs(path.query,strict_parsing=True,max_num_fields=20)
                    if any(len(v)!=1 for v in raw.values()): raise ValueError("Duplicate field")
                    event=lootably_postback({k:v[0] for k,v in raw.items()},os.environ["LOOTABLY_POSTBACK_SECRET"])
                    evidence.ingest(event,users); return self.reply(200,"1",True)
                if path.path=="/v3/provider/lootably" and self.command=="POST":
                    if os.getenv("LOOTABLY_APPROVED")!="yes": return self.reply(503,{"error":"Provider disabled"})
                    n=int(self.headers.get("Content-Length","0"))
                    if not 0<n<=32768: raise ValueError("Invalid size")
                    body=json.loads(self.rfile.read(n))
                    if not isinstance(body,dict): raise ValueError("Invalid body")
                    e=parse_webhook({k.lower():v for k,v in self.headers.items()},body,os.environ["LOOTABLY_WEBHOOK_SECRET"],os.environ["LOOTABLY_PLACEMENT_ID"])
                    conversions.ingest(e,users)
                    return self.reply(200,{"ok":True})
                auth=self.headers.get("Authorization","")
                admin=hmac.compare_digest(auth,"Bearer "+operator)
                u=identify(auth,users)
                if not u and not admin: return self.reply(401,{"error":"Unauthorized"})
                p={}
                if self.command=="POST":
                    n=int(self.headers.get("Content-Length","0"))
                    if not 0<n<=16384: raise ValueError("Invalid size")
                    p=json.loads(self.rfile.read(n))
                    if not isinstance(p,dict): raise ValueError("Invalid body")
                route=(self.command,path.path)
                if route==("POST","/v2/admin/reconcile"):
                    if not admin: return self.reply(403,{"error":"Forbidden"})
                    # Operator controls bounded reporting window; no client-supplied report data.
                    from datetime import datetime
                    start=datetime.fromisoformat(p["start"]); end=datetime.fromisoformat(p["end"])
                    if not 0<(end-start).total_seconds()<=31*86400: raise ValueError("Invalid date range")
                    out=evidence.reconcile(lootably_report(p["start"],p["end"]))
                elif not u: return self.reply(403,{"error":"Consumer account required"})
                elif path.path.startswith("/v4/"):
                    out=v4.dispatch(route,u,p)
                    if out is None: return self.reply(404,{"error":"Not found"})
                elif route==("POST","/v3/profile"): out=discovery.save_profile(u,p)
                elif route==("GET","/v3/profile"): out={"profile":discovery.get_profile(u)}
                elif route==("POST","/v3/inventory/refresh"): out=discovery.fetch(u,p["provider"],p["context"])
                elif route==("POST","/v3/recommend"): out=discovery.plan(u,p["mode"],u==oasis_user and os.getenv("OASIS_ENABLED")=="yes")
                elif route==("POST","/v3/launch"): out=discovery.launch(u,p["offer_id"])
                elif route==("GET","/v3/conversions"): out={"mode":"live_evidence_only","events":conversions.summary(u)}
                elif route==("GET","/v3/sandbox/orders"): out={"mode":"sandbox","orders":sandbox.get(u)}
                elif route==("GET","/v2/catalog"): out={"mode":"demo","offers":offers}
                elif route==("GET","/v2/wallet"): out=wallet.snapshot(u)
                elif route==("GET","/v2/provider-evidence"): out={"mode":"live_evidence_only","events":evidence.for_user(u),"cashout_enabled":False}
                elif route==("POST","/v2/recommend"):
                    out=recommend(p["profile"],offers,wallet.feedback(u),wallet.completed(u),
                      u==oasis_user and os.getenv("OASIS_ENABLED")=="yes"); out["mode"]="demo"
                elif route==("POST","/v2/feedback"):
                    wallet.rate(u,by[p["offer_id"]]["id"],p["value"]); out={"ok":True,"mode":"demo"}
                elif route==("POST","/v2/demo/complete"):
                    if p.get("confirmed_fixture") is not True: raise ValueError("Fixture confirmation required")
                    out={"mode":"demo","credited":wallet.complete(u,by[p["offer_id"]])}
                elif route==("POST","/v2/demo/settle"): out={"mode":"demo","changed":wallet.settle(u,p["offer_id"])}
                elif route==("POST","/v2/demo/reverse"): out={"mode":"demo","changed":wallet.reverse(u,p["offer_id"])}
                elif route==("POST","/v2/sandbox/cashout"):
                    if p.get("confirmed_sandbox") is not True: raise ValueError("Confirm sandbox")
                    if os.getenv("TREMENDOUS_SANDBOX_ENABLED")!="yes": raise RuntimeError("Sandbox disabled")
                    # Use a separate sandbox database/pilot; test-only amount, never live evidence.
                    state=wallet.reserve(u,p["id"],p["amount_cents"])
                    if state["state"]!="reserved": raise ValueError("Payout already finalized")
                    # Unknown result leaves reservation intact; retrieve using stable external ID.
                    out=sandbox.record(u,p["id"],state["amount"],create_sandbox_order(u,p["id"],state["amount"]))
                elif route==("POST","/v2/sandbox/lookup"):
                    with wallet.tx() as c:
                        r=c.execute("SELECT amount FROM payouts WHERE user=? AND id=?",(u,p["id"])).fetchone()
                        if not r: raise ValueError("Unknown payout")
                    out=sandbox.record(u,p["id"],r["amount"],lookup_sandbox_order(u,p["id"],r["amount"]))
                else: return self.reply(404,{"error":"Not found"})
                self.reply(200,out)
            except (KeyError,ValueError,TypeError,ArithmeticError): self.reply(400,{"error":"Invalid request or state"})
            except Exception: self.reply(503,{"error":"Unavailable; reconcile uncertain operations before retry"})
        do_GET=route
        do_POST=route
    return H
if __name__=="__main__":
    w=Wallet(os.getenv("DEMO_DB","attention-demo.sqlite"))
    server=ThreadingHTTPServer(("127.0.0.1",int(os.getenv("PORT","8765"))),handler(w,accounts(),os.environ["OPERATOR_TOKEN"]))
    print("Protected multi-account demo on loopback",flush=True); server.serve_forever()
