import tempfile,unittest,uuid
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
from backend.catalog import fixtures,normalize
from backend.recommend import recommend,validate_order
from backend.wallet import Wallet

class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.w=Wallet(str(Path(self.tmp.name)/"test.sqlite"))
        self.o=fixtures()
        self.p=dict(consent=True,interests=["reggae","technology","music"],types=["video","survey","offer"],minutes=15)
    def tearDown(self): self.tmp.cleanup()
    def test_plan(self):
        r=recommend(self.p,self.o)
        self.assertEqual(r["estimated_cents"],53)
        self.assertEqual(r["seconds"],900)
        self.assertEqual(r["unknown_duration_ids"],["demo-unknown"])
    def test_video_only(self):
        self.assertEqual(recommend(dict(self.p,types=["video"]),self.o)["estimated_cents"],13)
    def test_no_audio(self):
        self.assertTrue(recommend(dict(self.p,types=["audio"]),self.o)["no_match"])
    def test_opt_out(self):
        self.assertEqual(recommend(dict(self.p,consent=False),self.o)["estimated_cents"],0)
    def test_seen(self):
        self.assertEqual(recommend(self.p,self.o,seen=["demo-reggae"])["estimated_cents"],48)
    def test_agent_ids(self):
        for ids in (["bogus"],["demo-reggae","demo-reggae"]):
            with self.assertRaises(ValueError): validate_order(ids,self.o)
    def test_oasis_fallback(self):
        with patch("backend.recommend.oasis_order",side_effect=RuntimeError):
            r=recommend(self.p,self.o,use_oasis=True)
        self.assertEqual(r["method"],"deterministic"); self.assertTrue(r["warning"])
    def test_oasis_validated_plan(self):
        with patch("backend.recommend.oasis_order",return_value=(["demo-reggae"],"mock-message")):
            r=recommend(self.p,self.o,use_oasis=True)
        self.assertEqual(r["estimated_cents"],5); self.assertEqual(r["method"],"oasis")
    def test_provider_unknown_duration(self):
        r=normalize(dict(type="singlestep",offerID="1",name="Video",categories=["video"],currencyReward=0.05,link="https://example.org",minutesUntilExpiration=60),100)
        self.assertIsNone(r["seconds"]); self.assertEqual(r["cents"],5); self.assertIsNone(r["no_spend"])
    def test_wallet_lifecycle(self):
        w=self.w; o=self.o[0]; u="u"; oid=o["id"]
        self.assertTrue(w.complete(u,o)); self.assertFalse(w.complete(u,o))
        self.assertEqual(w.snapshot(u)["balances"]["pending"],5)
        self.assertTrue(w.settle(u,oid)); self.assertFalse(w.settle(u,oid))
        pid=str(uuid.uuid4())
        w.reserve(u,pid,5); w.reserve(u,pid,5)
        with self.assertRaises(ValueError): w.reserve(u,str(uuid.uuid4()),1)
        w.finish(u,pid,True); w.finish(u,pid,True)
        self.assertEqual(w.snapshot(u)["balances"]["paid"],5)
        self.assertEqual(w.snapshot("other")["balances"]["paid"],0)
    def test_reversal_and_failure(self):
        w=self.w; u="u"; o=self.o[0]; w.complete(u,o); w.settle(u,o["id"])
        pid=str(uuid.uuid4()); w.reserve(u,pid,5); w.finish(u,pid,False); w.finish(u,pid,False)
        self.assertTrue(w.reverse(u,o["id"])); self.assertFalse(w.reverse(u,o["id"]))
        self.assertEqual(w.snapshot(u)["balances"]["available"],0)
        self.assertEqual(w.snapshot(u)["balances"]["reversed"],5)
    def test_concurrent_credit(self):
        with ThreadPoolExecutor(max_workers=4) as e:
            r=list(e.map(lambda _:self.w.complete("u",self.o[0]),range(8)))
        self.assertEqual(sum(r),1)
    def test_concurrent_cashout(self):
        w=self.w; w.complete("u",self.o[0]); w.settle("u","demo-reggae")
        def go(_):
            try: w.reserve("u",str(uuid.uuid4()),5); return True
            except ValueError: return False
        with ThreadPoolExecutor(max_workers=4) as e: r=list(e.map(go,range(8)))
        self.assertEqual(sum(r),1)

if __name__=="__main__": unittest.main()
