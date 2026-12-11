"""Operator-facing configuration readiness; never returns credential values."""
import os, json
from pathlib import Path

REQUIRED={
    "lootably":("LOOTABLY_API_KEY","LOOTABLY_PLACEMENT_ID","LOOTABLY_CENTS_PER_UNIT"),
    "edgecash":("EDGECASH_PUBLISHER_ID","EDGECASH_API_KEY","EDGECASH_REWARD_BPS"),
    "offerwallme":("OFFERWALLME_PUBLIC_KEY","OFFERWALLME_BEARER_TOKEN","OFFERWALLME_PRIVATE_SECRET","OFFERWALLME_CENTS_PER_UNIT"),
    "clixwall":("CLIXWALL_API_KEY",),
    "bitlabs":("BITLABS_API_TOKEN","BITLABS_CENTS_PER_UNIT"),
    "monlix":("MONLIX_APP_KEY","MONLIX_APP_ZONE_ID","MONLIX_CENTS_PER_UNIT"),
}
PREVIEW={"offerwallme","clixwall","bitlabs","monlix"}

def readiness(environ=None):
    env=os.environ if environ is None else environ
    registry=json.loads((Path(__file__).parent/"provider_registry.json").read_text())
    out=[]
    for item in registry["providers"]:
        name=item["id"]; missing=[k for k in REQUIRED.get(name,()) if not env.get(k)]
        approved=env.get(name.upper()+"_APPROVED")=="yes"
        stage="catalog_preview" if name in PREVIEW else item["status"]
        out.append({"id":name,"name":item["name"],"stage":stage,"missing_configuration":missing,
            "approval_confirmed_by_operator":approved,
            "configured_for_live_test":name in ("lootably","edgecash") and approved and not missing and env.get("LIVE_DISCOVERY_ENABLED")=="yes",
            "external_verification":"not_checked"})
    return {"providers":out,"live_money_enabled":False,"note":"Configuration readiness only; no external API requests made."}

if __name__=="__main__":
    print(json.dumps(readiness(),indent=2))
