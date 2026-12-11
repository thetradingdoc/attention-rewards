import json,unittest
from pathlib import Path

class Base44Schemas(unittest.TestCase):
    def test_restricted_entities(self):
        root=Path(__file__).resolve().parents[2]/"earnability-web/base44/entities"
        for name in ("ConsumerPreferences","ProviderEvidence","RecommendationFeedback","WalletEvent","PayoutRequest"):
            data=json.loads((root/(name+".jsonc")).read_text())
            self.assertEqual(data["name"],name)
            self.assertTrue(set(data["required"])<=set(data["properties"]))
            for action in ("read","create","update","delete"):
                self.assertEqual(data["rls"][action],{"user_condition":{"role":"admin"}})
