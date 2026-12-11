"""Offline aggregate quality audit of an authorized Earnability CSV export.

No network, launch links, identity handling, recommendation or wallet writes.
Counts describe exported rows, not unique campaigns or confirmed eligibility.
"""
import argparse
import csv
import json
import re
from collections import Counter
from decimal import Decimal, InvalidOperation

CATEGORIES = {"Sponsored offers", "Surveys", "PTC advertisements"}
REQUIRED = {"Category", "Campaign", "Provider", "Reward", "Duration",
            "Device eligibility", "Purchase requirement", "Description"}
MOBILE = {"mobile", "android", "iphone", "ipad", "tablet"}
KNOWN = MOBILE | {"desktop"}
DURATION = re.compile(r"^(\d{1,5})\s*([smh])$", re.I)
AMOUNT = re.compile(r"^\$?([0-9]{1,12}(?:\.[0-9]{1,12})?)$")
RISK = re.compile(r"\b(?:casino|wager(?:ing)?|gambl(?:e|ing)|sportsbook|betting|slot(?:s)?|deposit)\b", re.I)
CLAIM = re.compile(r"\b(?:earn|make)\b.{0,30}\b(?:per day|every day|daily|per hour)\b", re.I)

def device_label(value):
    tokens = {x.strip().lower() for x in value.split(",") if x.strip()}
    if tokens == {"all"}:
        return "reported_all"
    if not tokens or not tokens <= KNOWN:
        return "unknown"
    if "desktop" in tokens:
        return "desktop_and_mobile" if tokens & MOBILE else "desktop_only"
    return "mobile_without_desktop"

def duration_label(value):
    match = DURATION.fullmatch(value.strip())
    if not match:
        return "unknown"
    seconds = int(match[1]) * {"s": 1, "m": 60, "h": 3600}[match[2].lower()]
    return "known" if seconds > 0 else "unknown"

def reward_label(value):
    match = AMOUNT.fullmatch(value.strip())
    if not match:
        return "unknown"
    try:
        amount = Decimal(match[1])
    except InvalidOperation:
        return "unknown"
    if amount == 0:
        return "displayed_zero"
    if amount < Decimal("0.01"):
        return "positive_subcent"
    return "positive"

def audit_rows(rows):
    summary = Counter()
    categories = {}
    for n, row in enumerate(rows, 1):
        if n > 20000:
            raise ValueError("export exceeds row limit")
        if not REQUIRED <= row.keys() or any(not isinstance(row[k], str) for k in REQUIRED):
            raise ValueError("invalid export row")
        category = row["Category"].strip()
        if category not in CATEGORIES:
            category = "Other"
        counts = categories.setdefault(category, Counter())
        labels = [
            "rows",
            "device_" + device_label(row["Device eligibility"]),
            "duration_" + duration_label(row["Duration"]),
            "reward_" + reward_label(row["Reward"]),
            "purchase_" + {"no purchase": "reported_no", "purchase required": "required"}.get(row["Purchase requirement"].strip().lower(), "unknown"),
        ]
        # Review signals only; a missing keyword is not proof of safe content or terms.
        text = (row["Campaign"] + " " + row["Description"])[:10000]
        if RISK.search(text):
            labels.append("review_wagering_or_deposit_words")
        if CLAIM.search(text):
            labels.append("review_income_claim_words")
        for label in labels:
            counts[label] += 1
            summary[label] += 1
    return {"source": "exported_csv_not_live_verification",
            "totals": dict(sorted(summary.items())),
            "categories": {k: dict(sorted(v.items())) for k,v in sorted(categories.items())},
            "limitations": ["Counts are rows, not unique activities.",
                "Displayed zero may hide sub-cent precision.",
                "Reported device and purchase labels are not independent verification.",
                "Keyword signals require human review; absence is not safety approval."]}

def audit_file(path):
    with open(path, encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if not reader.fieldnames or not REQUIRED <= set(reader.fieldnames) or len(set(reader.fieldnames)) != len(reader.fieldnames):
            raise ValueError("invalid export header")
        return audit_rows(reader)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_path")
    args = parser.parse_args()
    print(json.dumps(audit_file(args.csv_path), indent=2))

if __name__ == "__main__":
    main()
