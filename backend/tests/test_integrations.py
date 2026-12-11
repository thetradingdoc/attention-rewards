import tempfile,unittest,uuid,os,json,threading
from pathlib import Path
from unittest.mock import patch
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from http.server import ThreadingHTTPServer
from backend.auth import identify
from backend.wallet import Wallet
from backend.catalog import fetch_lootably
from backend.providers import normalize_edgecash,lootably_postback
from backend.reconciliation import Evidence
from backend.payout import create_sandbox_order,external_id
from backend.service import handler

class Integrations(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.w=Wallet(str(Path(self.tmp.name)/"test.sqlite"))
    def tearDown(self): self.tmp.cleanup()
    def test_auth(self):
        self.assertEqual(identify("Bearer "+"a"*32,{"alice":"a"*32}),"alice")
        self.assertIsNone(identify("Bearer wrong",{"alice":"a"*32}))
    def test_reject_callback(self):
        with self.assertRaises(ValueError): lootably_postback({}, "test-only-secret-1234")
    def test_evidence_and_report(self):
        # Test the internal evidence contract; not a real provider event.
        e=Evidence(self.w)
        row=dict(transactionID="fixture-tx",userID="alice",offerID="o",revenue="0.10",currencyReward="0.05")
        self.assertTrue(e.ingest(row,{"alice"})); self.assertFalse(e.ingest(row,{"alice"}))
        with self.assertRaises(ValueError): e.ingest(dict(row,currencyReward="0.08"),{"alice"})
        self.assertEqual(e.reconcile([row])["matched"],1)
        self.assertEqual(e.for_user("alice")[0]["state"],"report_matched")
        self.assertEqual(e.for_user("bob"),[])
        self.assertEqual(self.w.snapshot("alice")["balances"]["available"],0)
        self.assertEqual(e.reconcile([dict(row,revenue="0.20")])["conflicts"],1)
    def test_lootably_response(self):
        row=dict(type="singlestep",offerID="1",name="Video",categories=["video"],currencyReward=.05,link="https://example.org")
        with patch.dict(os.environ,dict(LOOTABLY_APPROVED="yes",LOOTABLY_CENTS_PER_UNIT="100",LOOTABLY_API_KEY="test",LOOTABLY_PLACEMENT_ID="test")),patch("backend.catalog.request_json",return_value={"success":True,"data":{"offers":[row]}}):
            self.assertEqual(fetch_lootably("alice","192.0.2.1","test")[0]["cents"],5)
    def test_edgecash(self):
        row=dict(id=1,currency="USD",name="Video",categories=[{"name":"Videos"}],tracking_link="https://edgecash.ai/click?t=test",events=[dict(id=2,is_completed=False,is_pending_review=False,is_attempted=False,payout=1,estimated_time_to_complete=60,geo_payouts=[dict(country="US",payout=2)])])
        o=normalize_edgecash(row,"US",7000)
        self.assertEqual((o["cents"],o["seconds"],o["gross_cents"]),(140,60,200))
        row["events"][0]["is_attempted"]=True
        self.assertIsNone(normalize_edgecash(row,"US",7000))
    def test_sandbox(self):
        pid=str(uuid.uuid4())
        response={"order":{"id":"test-order","external_id":external_id("alice",pid),"status":"PROCESSED","rewards":[{"id":"test-reward","value":{"denomination":5,"currency_code":"USD"}}]}}
        with patch.dict(os.environ,dict(TREMENDOUS_SANDBOX_ENABLED="yes",TREMENDOUS_SANDBOX_API_KEY="test",TREMENDOUS_FUNDING_SOURCE_ID="test",TREMENDOUS_PRODUCT_ID="test")),patch("backend.payout.request_json",return_value=response) as req:
            self.assertEqual(create_sandbox_order("alice",pid,500)["mode"],"sandbox")
            self.assertTrue(req.call_args.args[0].startswith("https://testflight.tremendous.com/"))
            with self.assertRaises(RuntimeError): create_sandbox_order("bob",pid,500)
    def test_http_isolation(self):
        server=ThreadingHTTPServer(("127.0.0.1",0),handler(self.w,{"alice":"a"*32,"bob":"b"*32},"z"*32))
        t=threading.Thread(target=server.serve_forever,daemon=True); t.start()
        base=f"http://127.0.0.1:{server.server_port}"
        def call(path,token,body=None):
            req=Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers={"Authorization":"Bearer "+token})
            with urlopen(req,timeout=5) as res: return json.load(res)
        try:
            with self.assertRaises(HTTPError): call("/v2/wallet","wrong")
            call("/v2/demo/complete","a"*32,dict(offer_id="demo-reggae",confirmed_fixture=True))
            self.assertEqual(call("/v2/wallet","a"*32)["balances"]["pending"],5)
            self.assertEqual(call("/v2/wallet","b"*32)["balances"]["pending"],0)
            with self.assertRaises(HTTPError): call("/v2/admin/reconcile","a"*32,dict(start="2026-12-01",end="2026-12-02"))
        finally: server.shutdown(); server.server_close(); t.join()
