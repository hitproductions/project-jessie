#!/usr/bin/env python3
"""Builds Slack Interactions v99 - back to the GCal link only, 4 Dec (PENDING 164 closed). Built on the v98 live download.

Patchbay's booking links (v94-v98) open all-day and early bookings on the day before (Patchbay works out the day in UTC); its
developer is not changing Cloud Run dates, as other departments use the platform too. Decided 4 Dec: link to Google Calendar only, and
take out everything Patchbay:
- the Booked card (After Book) and the Changed card (After Move) end with "🗓️ View booking in GCal" ("GCal" the link) - kept from
  v95-v97: 🗓️, the Changed card's GCal link (built from the new event id), no link preview, the DM Changed text without the line;
- the share-link code (v98) and the board address (v94) are gone; Read Cache 3 / 7 fetch only the "jessie-reference" row again, as in v97.
The "patchbay-link" row in the Jessie Reference Cache data table is no longer read (it can be deleted in n8n).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
si = json.load(open(W("imported/slack-interactions-v98-imported.json")))
N = {n["name"]: n for n in si["nodes"]}

for k in ("Read Cache 3", "Read Cache 7"):
    p = N[k]["parameters"]
    assert [c["keyValue"] for c in p["filters"]["conditions"]] == ["jessie-reference", "patchbay-link"], p["filters"]
    p["filters"]["conditions"] = [{"keyName": "cache_key", "keyValue": "jessie-reference"}]
    p["matchType"] = "allConditions"

ab = N["After Book"]["parameters"]["jsCode"]
i, j = ab.index("// v94 (Howard, 2 Dec): Patchbay"), ab.index("// v23: the length note")
ab = ab[:i] + ("// v99 (4 Dec): the GCal link only (v94-v98's board links taken out) - once the event is confirmed\n"
               "const cardL = card + (/^https:\\/\\/(?:www\\.)?google\\.com\\/calendar\\/event\\?eid=[A-Za-z0-9_-]+$/.test(_gl) ? '\\n\\n🗓️ View booking in <' + _gl + '|GCal>' : '');\n") + ab[j:]
assert "PATCHBAY" not in ab and "Patchbay" not in ab and "Read Cache 3" not in ab
N["After Book"]["parameters"]["jsCode"] = ab

am = N["After Move"]["parameters"]["jsCode"]
i, j = am.index("  // v98 (4 Dec): Patchbay's share link"), am.index("  const card = bkCard")
am = am[:i] + "  const _links = _gl ? '\\n\\n🗓️ View booking in <' + _gl + '|GCal>' : '';   // v99 (4 Dec): the GCal link only\n" + am[j:]
am = am.replace("; Patchbay: the Studio Board\n", "\n")
assert "atchbay" not in am, [l for l in am.split("\n") if "atchbay" in l]
N["After Move"]["parameters"]["jsCode"] = am

dm = N["DM Changed"]["parameters"]
a = ".replace(/\\n\\n🗓️ View booking:[^\\n]*/, '')"
assert dm["jsonBody"].count(a) == 1
dm["jsonBody"] = dm["jsonBody"].replace(a, ".replace(/\\n\\n🗓️ View booking[^\\n]*/, '')")

left = [n["name"] for n in si["nodes"] if "atchbay" in json.dumps(n.get("parameters", {}))]
assert not left, left
si["name"] = "Jessie — Slack Interactions — v99 (GCal link only)"
json.dump(si, open(W("slack-interactions-v99.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v99.json", len(si["nodes"]))
