import unittest
from backend.provider_preview import offerwallme,clixwall,bitlabs,monlix
from backend.provider_readiness import readiness

class PreviewTests(unittest.TestCase):
    def test_offerwall(self):
        row=dict(id="one",title="Survey",reward="100",loi=10,prescreener_required=False,url="test")
        out=offerwallme(row,"surveys",1)
        self.assertEqual((out["cents"],out["seconds"]),(100,600))
        self.assertFalse(out["launch_ready"]);self.assertNotIn("url",out)
        self.assertIsNone(offerwallme(dict(row,prescreener_required=True),"surveys",1))
    def test_clixwall(self):
        row=dict(id=1,name="Survey",payout=.5,currency="$",category="Surveys")
        self.assertIsNone(clixwall(row))
        self.assertEqual(clixwall(row,True)["cents"],50)
    def test_bitlabs(self):
        event=dict(payable=True,multiple_conversions_allowed=False,type="flat",status="",points="20",ttc_minutes=5)
        row=dict(id=1,anchor="Offer",events=[event])
        self.assertEqual(bitlabs(row,1)["seconds"],300)
        self.assertIsNone(bitlabs(dict(row,events=[event,event]),1))
    def test_monlix(self):
        row=dict(id=1,name="Offer",multiEvent=False,events=[dict(isIAP=False,multipleTimes=False)],totalRewards=dict(variable=False,default=5,sale=7))
        self.assertEqual(monlix(row,1,True)["cents"],7)
        self.assertIsNone(monlix(dict(row,totalRewards=dict(variable=True)),1))
    def test_readiness_redaction(self):
        env={"LOOTABLY_API_KEY":"never-print-this","LOOTABLY_PLACEMENT_ID":"p","LOOTABLY_CENTS_PER_UNIT":"100","LOOTABLY_APPROVED":"yes","LIVE_DISCOVERY_ENABLED":"yes"}
        data=readiness(env)
        self.assertNotIn("never-print-this",str(data))
        p={x["id"]:x for x in data["providers"]}
        self.assertTrue(p["lootably"]["configured_for_live_test"])
        self.assertFalse(p["offerwallme"]["configured_for_live_test"])
        self.assertEqual(len(p),13)
