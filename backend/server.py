"""Single-user authenticated local demo API; no live settlement or payout routes."""
import hmac,json,os
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from .catalog import fixtures
from .recommend import recommend
from .wallet import Wallet

def make_handler(wallet,token):
    if len(token)<24: raise ValueError("DEMO_API_TOKEN must be at least 24 characters")
    offers=fixtures(); by={o["id"]:o for o in offers}; user="local-demo-user"
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def respond(self,status,obj):
            data=json.dumps(obj).encode()
            self.send_response(status); self.send_header("Content-Type","application/json")
            self.send_header("Cache-Control","no-store"); self.send_header("Content-Length",str(len(data)))
            self.end_headers(); self.wfile.write(data)
        def handle_api(self):
            if self.path=="/health" and self.command=="GET":
                return self.respond(200,{"mode":"demo","live_money":False,"oasis_configured":all(os.getenv(x) for x in ("OASIS_API_KEY","OASIS_ROOM_ID","OASIS_AGENT_ID"))})
            if not hmac.compare_digest(self.headers.get("Authorization",""),"Bearer "+token):
                return self.respond(401,{"error":"Unauthorized"})
            try:
                p={}
                if self.command=="POST":
                    n=int(self.headers.get("Content-Length","0"))
                    if not 0<n<=16384: raise ValueError("Invalid body size")
                    p=json.loads(self.rfile.read(n))
                    if not isinstance(p,dict): raise ValueError("Object required")
                elif self.command!="GET": return self.respond(405,{"error":"Method"})
                route=(self.command,self.path)
                if route==("GET","/v1/catalog"): out={"mode":"demo","offers":offers}
                elif route==("GET","/v1/wallet"): out=wallet.snapshot(user)
                elif route==("POST","/v1/recommend"):
                    out=recommend(p["profile"],offers,wallet.feedback(user),wallet.completed(user),os.getenv("OASIS_ENABLED")=="yes")
                    out["mode"]="demo"
                elif route==("POST","/v1/feedback"):
                    wallet.rate(user,by[p["offer_id"]]["id"],p["value"]); out={"mode":"demo","ok":True}
                elif route==("POST","/v1/demo/complete"):
                    if p.get("confirmed_fixture") is not True: raise ValueError("Explicit fixture confirmation required")
                    out={"mode":"demo","credited":wallet.complete(user,by[p["offer_id"]])}
                elif route==("POST","/v1/demo/settle"): out={"mode":"demo","changed":wallet.settle(user,p["offer_id"])}
                elif route==("POST","/v1/demo/reverse"): out={"mode":"demo","changed":wallet.reverse(user,p["offer_id"])}
                elif route==("POST","/v1/demo/cashout"):
                    if p.get("confirmed_fixture") is not True: raise ValueError("Explicit fixture confirmation required")
                    out={"mode":"demo",**wallet.reserve(user,p["id"],p["amount_cents"])}
                elif route==("POST","/v1/demo/cashout-result"):
                    if type(p.get("success")) is not bool: raise ValueError("Boolean result required")
                    out={"mode":"demo",**wallet.finish(user,p["id"],p["success"])}
                else: return self.respond(404,{"error":"Not found"})
                self.respond(200,out)
            except (ValueError,KeyError,TypeError,OverflowError): self.respond(400,{"error":"Invalid request, state or amount"})
            except Exception: self.respond(503,{"error":"Operation unavailable"})
        do_GET=handle_api
        do_POST=handle_api
    return Handler

if __name__=="__main__":
    token=os.environ["DEMO_API_TOKEN"]
    wallet=Wallet(os.getenv("DEMO_DB","attention-demo.sqlite"))
    server=ThreadingHTTPServer(("127.0.0.1",int(os.getenv("PORT","8765"))),make_handler(wallet,token))
    print("Demo only: http://127.0.0.1:"+str(server.server_port),flush=True)
    server.serve_forever()
