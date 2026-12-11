import os,tempfile,unittest,uuid,json
from pathlib import Path
from unittest.mock import patch
from backend.wallet import Wallet
from backend.planner import plan_offers
from backend.discovery import Discovery
from backend.conversions import Conversions,parse_webhook
from backend.sandbox_state import SandboxState

class Phase3(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.w=Wallet(str(Path(self.tmp.name)/"db"))
        self.d=Discovery(self.w); self.p=dict(consent=True,interests=["music"],types=["video"],minutes=10,no_spend=False)
    def tearDown(self): self.tmp.cleanup()
    def test_optimizer(self):
        a=[dict(id="a",seconds=6,cents=10),dict(id="b",seconds=5,cents=9),dict(id="c",seconds=5,cents=9),dict(id="d",seconds=None,cents=100)]
        out,t=plan_offers(a,10)
        self.assertEqual([o["id"] for o in out],["b","c"]); self.assertEqual(t,10)
    def test_modes(self):
        self.d.save_profile("u",self.p)
        self.assertEqual(self.d.offers("u","live_inventory"),[])
        self.assertGreater(len(self.d.offers("u","demo")),0)
        self.assertEqual(self.d.plan("u","live_inventory")["estimated_cents"],0)
        with self.assertRaises(ValueError): self.d.offers("u","other")
    def test_live_snapshot(self):
        self.d.save_profile("u",self.p)
        offer=dict(id="edgecash:7:1",title="Music video",tags=["music"],kind="video",seconds=60,cents=23,provider="edgecash",mode="live_inventory",no_spend=None,launch_url="https://example.org")
        with patch.dict(os.environ,{"LIVE_DISCOVERY_ENABLED":"yes"}),patch("backend.discovery.fetch_edgecash",return_value=[offer]):
            r=self.d.fetch("u","edgecash",{"country":"US","platform":4})
        self.assertEqual(r["count"],1); self.assertNotIn("launch_url",r["offers"][0])
        self.assertEqual(self.d.plan("u","live_inventory")["estimated_cents"],23)
        self.assertEqual(self.d.offers("other","live_inventory"),[])
        self.assertEqual(self.d.launch("u",offer["id"])["launch_url"],offer["launch_url"])
        self.d.save_profile("u",dict(self.p,consent=False))
        self.assertEqual(self.d.offers("u","live_inventory"),[])
        with self.assertRaises(ValueError): self.d.launch("u",offer["id"])
    def test_webhook_lifecycle(self):
        c=Conversions(self.w); body={"event":"pending","data":{"placementID":"placement","userID":"u","transactionID":"tx","offerID":"o","offerType":"singlestep","revenue":.1,"currencyReward":.05}}
        h={"x-lootably-webhook-secret":"test","x-lootably-webhook-id":"one","x-lootably-webhook-timestamp":"2026-12-11T12:00:00Z","x-lootably-webhook-type":"pending"}
        with self.assertRaises(ValueError): parse_webhook(h,body,"wrong","placement")
        event=parse_webhook(h,body,"test","placement")
        self.assertTrue(c.ingest(event,{"u"})); self.assertFalse(c.ingest(event,{"u"}))
        for state in ("approved","rejected"):
            body["event"]=state; h.update({"x-lootably-webhook-id":state,"x-lootably-webhook-type":state})
            c.ingest(parse_webhook(h,body,"test","placement"),{"u"})
        self.assertEqual(c.summary("u")[0]["provider_state"],"rejected_review")
        self.assertEqual(c.summary("other"),[])
        self.assertEqual(self.w.snapshot("u")["balances"]["available"],0)
    def test_sandbox_observation(self):
        s=SandboxState(self.w); pid=str(uuid.uuid4())
        r=dict(mode="sandbox",order_id="test",provider_status="EXECUTED")
        s.record("u",pid,5,r)
        self.assertEqual(SandboxState(self.w).get("u")[0]["order_id"],"test")
        self.assertEqual(s.get("other"),[])
        with self.assertRaises(ValueError): s.record("u",pid,6,r)
