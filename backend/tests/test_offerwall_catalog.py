import unittest
from backend.offerwall_catalog import validate_catalog

class OfferwallCatalogTests(unittest.TestCase):
    def test_decimal_reward_not_publisher_payout(self):
        r={"id":"s1","title":"Example survey","reward":"0.35","payout":"0.50","loi":5,"prescreener_required":False,"url":"https://example.invalid/?token=private"}
        out=validate_catalog("surveys",{"status":200,"data":[r,r]},100)
        self.assertEqual(out["count"],2)
        self.assertEqual(out["excluded"],1)
        self.assertEqual(out["offers"],[{"kind":"survey","cents":35,"seconds":300,"launch_ready":False}])
        self.assertEqual(out["earned_cents"],0)
        self.assertNotIn("private",str(out))
    def test_empty_and_errors(self):
        self.assertEqual(validate_catalog("offers",{"status":404,"message":"No data found"},100)["state"],"empty")
        self.assertEqual(validate_catalog("offers",{"status":403,"message":"secret"},100)["state"],"authentication_or_identity_error")
        self.assertNotIn("secret",str(validate_catalog("offers",{"status":403,"message":"secret"},100)))
    def test_ptc_count_only(self):
        r=validate_catalog("ptc",{"status":200,"data":[{"type":0,"reward":0.05,"url":"private"}]},100)
        self.assertEqual(r["count"],1); self.assertEqual(r["offers"],[])
    def test_invalid(self):
        for rate in ("NaN","0","-1"):
            with self.assertRaises(ValueError): validate_catalog("offers",{"status":200,"data":[]},rate)
        with self.assertRaises(ValueError): validate_catalog("offers",{"status":200,"data":{}},100)
