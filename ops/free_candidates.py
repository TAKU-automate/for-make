"""List public, funded, log-optional leads. Never authenticates or submits."""
import json
import re
from datetime import datetime, timezone
from decimal import Decimal
from urllib.parse import urlencode
from urllib.request import build_opener

from cloud_preflight import NoRedirect

API = "https://make.fun/api/competitions"
client = build_opener(NoRedirect)


def fetch(suffix):
    with client.open(API + suffix, timeout=20) as response:
        if response.status != 200:
            raise ValueError("Unexpected API status")
        return json.load(response)


def pages():
    query = {"status": "open"}
    seen = set()
    while True:
        page = fetch("?" + urlencode(query))
        yield from page["items"]
        cursor = page["next_cursor"]
        if not cursor:
            return
        if cursor in seen:
            raise ValueError("Repeated page cursor")
        seen.add(cursor)
        query["cursor"] = cursor


def funded_optional(req, slug, now):
    escrow = req.get("escrow") or {}
    docs = {d["name"]: d["required"] for d in req["deliverables"]}
    return (
        req["competition"]["slug"] == slug
        and req["competition"]["status"] == "open"
        and req["entry_fee"] is None
        and datetime.fromisoformat(req["deadlines"]["entries_close"]) > now
        and escrow.get("status") == "open"
        and int(escrow["funded_base_units"]) >= int(escrow["total_base_units"]) > 0
        and docs.get("bundle") is False
        and not docs.get("recording_ids")
        and not req["how_to_submit"].get("strict_transcripts")
    )


def main():
    now = datetime.now(timezone.utc)
    rows = {item["slug"]: item for item in pages()}
    current = free = leads = 0
    for slug, item in rows.items():
        if not re.fullmatch("[a-z0-9_-]+", slug) or item.get("demo"):
            continue
        if not datetime.fromisoformat(item["publishedAt"]) <= now < datetime.fromisoformat(item["deadline"]):
            continue
        current += 1
        if Decimal(str(item["entryFeeUsd"] or 0)) != 0:
            continue
        req = fetch("/" + slug + "/requirements")
        if req["entry_fee"] is not None:
            continue
        free += 1
        if funded_optional(req, slug, datetime.now(timezone.utc)):
            leads += 1
            print(slug, req["deadlines"]["entries_close"])
    print(now.isoformat(), "in window:", current, "free:", free, "leads:", leads)
    print("Review the kit, prerequisites, reward rules and account eligibility before acting.")


if __name__ == "__main__":
    main()
