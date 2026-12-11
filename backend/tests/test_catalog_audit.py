import csv
import tempfile
import unittest
from pathlib import Path
from backend.catalog_audit import audit_file, audit_rows, device_label, reward_label, duration_label

def row(**overrides):
    return {"Category":"Sponsored offers","Campaign":"Example","Provider":"fixture",
        "Reward":"$0.10","Duration":"5m","Device eligibility":"Mobile, Android",
        "Purchase requirement":"No purchase","Description":"Example",**overrides}

class CatalogAuditTests(unittest.TestCase):
    def test_device_labels(self):
        for value, expected in [("Mobile, Android","mobile_without_desktop"),("All","reported_all"),("Desktop","desktop_only"),("Desktop, iPad","desktop_and_mobile"),("Not reported","unknown"),("Android, Mystery","unknown")]:
            self.assertEqual(device_label(value),expected)
    def test_reward_precision(self):
        for value, expected in [("$0.00","displayed_zero"),("$0.0003","positive_subcent"),("$1.23","positive"),("Not reported","unknown"),("$-1","unknown"),("NaN","unknown")]:
            self.assertEqual(reward_label(value),expected)
    def test_unknown_duration(self):
        self.assertEqual(duration_label("Not disclosed"),"unknown")
        self.assertEqual(duration_label("0m"),"unknown")
        self.assertEqual(duration_label("2s"),"known")
    def test_flags_and_no_sensitive_content(self):
        report=audit_rows([row(Campaign="Casino",Description="Earn 500 per day private.example"),row(**{"Purchase requirement":"Terms unclear","Device eligibility":"Not reported"})])
        t=report["totals"]
        self.assertEqual(t["rows"],2)
        self.assertEqual(t["review_wagering_or_deposit_words"],1)
        self.assertEqual(t["review_income_claim_words"],1)
        self.assertEqual(t["purchase_unknown"],1)
        self.assertNotIn("private.example",str(report))
        self.assertNotIn("Casino",str(report))
    def test_bom_csv(self):
        with tempfile.TemporaryDirectory() as d:
            path=Path(d)/"export.csv"
            with path.open("w",encoding="utf-8-sig",newline="") as f:
                w=csv.DictWriter(f,fieldnames=list(row()))
                w.writeheader();w.writerow(row())
            self.assertEqual(audit_file(path)["totals"]["rows"],1)
    def test_invalid_rows(self):
        with self.assertRaises(ValueError): audit_rows([{}])
        with self.assertRaises(ValueError): audit_rows([row(Reward=None)])
    def test_categories_and_repeat_rows(self):
        r=row(Category="Unrecognized")
        a=audit_rows([r,r])
        self.assertEqual(a["categories"]["Other"]["rows"],2)
