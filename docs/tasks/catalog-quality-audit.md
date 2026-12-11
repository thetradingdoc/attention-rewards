# Offline catalog quality audit

Independent backend QA utility, not a new hosted service. Run from repository root:

    python3 -m backend.catalog_audit /path/to/earnability-inventory.csv

Accepts the existing exported column format (UTF-8 BOM supported). Outputs aggregate JSON only, no campaign titles, descriptions, consumer IDs, secrets or launch links. No network requests and no modification to Base44. Keep user-specific exports outside Git.

Report highlights mobile-only reported restrictions, unknown time, purchase terms, displayed zeros, positive sub-cent values and keyword review signals. It does not verify provider terms or certify an offer safe. Use the aggregate to prioritize data quality and UI disclosure. The exported $0.00 values may be rounded; the current export is not raw API evidence. Unknown requirements must not become confirmed eligibility. Device label counts do not establish actual supported OS or prove launch success. No recommendation or eligibility decision is made by this audit.

Test with:

    python3 -m unittest backend.tests.test_catalog_audit -v

Base44 handoff: compare fresh exports before/after the device-aware launch work; no UI or provider endpoint changes in this branch. No independent validation of the latest unpublished/unsynced Base44 source.
