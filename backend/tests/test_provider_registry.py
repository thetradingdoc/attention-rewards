import json, unittest
from pathlib import Path

class ProviderRegistryTests(unittest.TestCase):
    def test_registry(self):
        data=json.loads((Path(__file__).parents[1]/"provider_registry.json").read_text())
        providers=data["providers"]
        self.assertEqual(len(providers),13)
        self.assertEqual(len({p["id"] for p in providers}),len(providers))
        self.assertEqual({p["id"] for p in providers if p["status"]=="adapter_written_unverified"},{"lootably","edgecash"})
        for p in providers:
            for k in ("signup","docs","callbacks"): self.assertTrue(p[k].startswith("https://"))
            self.assertIn(p["status"],("planned","research","adapter_written_unverified"))
        self.assertEqual(sorted(p["priority"] for p in providers),list(range(1,14)))
