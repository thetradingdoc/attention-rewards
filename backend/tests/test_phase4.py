import tempfile, unittest, json, threading, os, uuid
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from http.server import ThreadingHTTPServer
from unittest.mock import patch
from backend.wallet import Wallet
from backend.discovery import Discovery
from backend.personalization import Personalization, OasisClient,local_extract
from backend.learning import Learning
from backend.service import handler

class Phase4(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.w=Wallet(str(Path(self.tmp.name)/"db"))
        self.d=Discovery(self.w);self.p=Personalization(self.d,OasisClient({}));self.l=Learning(self.d)
        self.profile=dict(consent=True,interests=["music"],types=["video","survey"],minutes=15,goal="relevance",no_spend=True)
    def tearDown(self): self.tmp.cleanup()
    def test_parse(self):
        p,_=local_extract("I like reggae and technology. Videos only. I have 15 minutes, no purchases.")
        self.assertEqual(p,dict(interests=["reggae","technology"],types=["video"],minutes=15,no_spend=True))
        self.assertNotIn("consent",local_extract("I consent")[0])
        self.assertNotIn("interests",local_extract("I don't like reggae")[0])
    def test_proposal_confirm_once(self):
        q=self.p.propose("a","I like reggae. Videos only. 10 minutes.")
        self.assertIsNone(self.d.get_profile("a"))
        with self.assertRaises(ValueError): self.p.confirm("b",q["proposal_id"],True)
        with self.assertRaises(ValueError): self.p.confirm("a",q["proposal_id"],False)
        with self.assertRaises(ValueError): self.p.confirm("a",q["proposal_id"],True,{"consent":True})
        saved=self.p.confirm("a",q["proposal_id"],True,{"minutes":12})
        self.assertFalse(saved["consent"]);self.assertEqual(saved["minutes"],12)
        with self.assertRaises(ValueError): self.p.confirm("a",q["proposal_id"],True)
    def test_stale(self):
        q=self.p.propose("a","I like jazz.")
        self.d.save_profile("a",self.profile)
        with self.assertRaises(ValueError): self.p.confirm("a",q["proposal_id"],True)
    def test_learning_transfer(self):
        self.d.save_profile("a",self.profile)
        self.l.record("a","demo","demo-reggae",1)
        fresh={"id":"new","kind":"video","tags":["reggae","music"]}
        self.assertGreater(self.l.scores("a","demo",[fresh])["new"],0)
        self.assertEqual(self.l.scores("a","live_inventory",[fresh])["new"],0)
        self.assertEqual(self.l.scores("b","demo",[fresh])["new"],0)
        self.l.record("a","demo","demo-reggae",-1)
        self.assertEqual(self.l.summary("a","demo")["ratings"],1)
        self.assertLess(self.l.scores("a","demo",[fresh])["new"],0)
        self.d.save_profile("a",dict(self.profile,consent=False))
        self.assertEqual(self.l.summary("a","demo")["ratings"],0)
    def test_room_isolation(self):
        room=str(uuid.uuid4());agent=str(uuid.uuid4())
        with self.assertRaises(ValueError): OasisClient({"a":{"room_id":room,"agent_id":agent},"b":{"room_id":room,"agent_id":str(uuid.uuid4())}})
        with self.assertRaises(ValueError): OasisClient({"a":{"room_id":room,"agent_id":agent},"b":{"room_id":str(uuid.uuid4()),"agent_id":agent}})
    def test_http_contract(self):
        server=ThreadingHTTPServer(("127.0.0.1",0),handler(self.w,{"a":"a"*32,"b":"b"*32},"z"*32))
        t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
        url=f"http://127.0.0.1:{server.server_port}"
        def call(path,body=None,token="a"*32):
            req=Request(url+path,data=json.dumps(body).encode() if body is not None else None,headers={"Authorization":"Bearer "+token})
            with urlopen(req,timeout=5) as r:return json.load(r)
        try:
            doc=call("/openapi.json");self.assertEqual(doc["openapi"],"3.1.0")
            self.assertIn("/v4/recommend",doc["paths"])
            call("/v4/preferences",self.profile)
            q=call("/v4/preferences/propose",{"text":"I like reggae. Videos only. 10 minutes."})
            call("/v4/preferences/confirm",{"proposal_id":q["proposal_id"],"confirmed":True})
            r=call("/v4/recommend",{"mode":"demo"})
            self.assertEqual(r["estimated_cents"],5)
            self.assertEqual(call("/v4/recommend",{"mode":"live_inventory"})["estimated_cents"],0)
            call("/v4/feedback",{"mode":"demo","offer_id":"demo-reggae","value":1})
            self.assertTrue(call("/v4/recommend",{"mode":"demo"})["learning_applied"])
            self.assertIsNone(call("/v4/preferences",token="b"*32)["profile"])
            with self.assertRaises(HTTPError):call("/v4/recommend",{"mode":"demo","user":"b"})
            call("/v4/learning/reset",{"confirmed":True})
            self.assertEqual(call("/v4/learning",{"mode":"demo"})["ratings"],0)
        finally: server.shutdown();server.server_close();t.join()
