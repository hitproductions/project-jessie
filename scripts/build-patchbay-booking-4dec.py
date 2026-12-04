#!/usr/bin/env python3
"""Builds Slack Interactions v98 - "Patchbay" opens the booking itself, 4 Dec (PENDING 164). Built on the v97 live download.

Patchbay's Studio Board now takes a share link (Studio Board -> Share link; it opens the board with no sign-in, so it is a secret)
plus `?booking=<Google event id>` (opens that day, the room in view, the booking's details), or `?day=YYYY-MM-DD&room=<board room
name>` (`&view=room` for the room's week). Checked 4 Dec in a browser: a recurring booking's instance id opened its day, Studio 4 and its
details; `?day=…&room=Studio 1` opened that day.

The share link is kept in n8n only - a row of the Jessie Reference Cache data table (cache_key "patchbay-link", payload the link),
never in this repo; only a complete share link (https://<host>/studio/<code of 16+ letters / digits>) is used. Read Cache 3 (Book a room) and Read Cache 7 (Change) also fetch that row (any of the two keys; every reader of the
cache keeps only the "jessie-reference" row, and Timings 2 after Read Cache 3 runs once). The Booked card (After Book) and the Changed
card (After Move) link "Patchbay" to <share link>?booking=<the event id Book Session / Move Booking return>; without the row, or without
an event id, the plain board address as in v94-v97.
"""
import copy
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
si = json.load(open(W("imported/slack-interactions-v97-imported.json")))
N = {n["name"]: n for n in si["nodes"]}

for k in ("Read Cache 3", "Read Cache 7"):
    p = N[k]["parameters"]
    assert p["filters"]["conditions"] == [{"keyName": "cache_key", "keyValue": "jessie-reference"}], p["filters"]
    p["filters"]["conditions"].append({"keyName": "cache_key", "keyValue": "patchbay-link"})
    p["matchType"] = "anyCondition"

PB = "https://hit-patchbay-859795997771.asia-southeast1.run.app"
def finder(node):
    return ("let _pbShare = ''; try { for (const _it of $('" + node + "').all()) { const _j = (_it && _it.json) || {};   // v98: the share link, kept in n8n only - a complete one only\n"
            "    const _v = String(_j.payload || '').trim().replace(/\\/+$/, ''); if (_j.cache_key === 'patchbay-link' && /^https:\\/\\/[A-Za-z0-9.-]+\\/studio\\/[A-Za-z0-9_-]{16,}$/.test(_v)) _pbShare = _v; } } catch (e) { _pbShare = ''; }\n")

ab = N["After Book"]["parameters"]["jsCode"]
a = "const PATCHBAY = '" + PB + "';\n"
assert ab.count(a) == 1
ab = ab.replace(a, a + "// v98 (4 Dec): Patchbay's share link (a row of the Jessie Reference Cache, \"patchbay-link\") opened on this booking -\n"
                "// ?booking=<event id>; without the row or an id, the board's address as before\n"
                + finder("Read Cache 3") +
                "const PATCHBAY_LINK = _pbShare && r.event_id ? _pbShare + '?booking=' + encodeURIComponent(String(r.event_id)) : PATCHBAY;\n")
a = "'|GCal> • <' + PATCHBAY + '|Patchbay>'"
assert ab.count(a) == 1
ab = ab.replace(a, "'|GCal> • <' + PATCHBAY_LINK + '|Patchbay>'")
N["After Book"]["parameters"]["jsCode"] = ab

am = N["After Move"]["parameters"]["jsCode"]
a = "  const _links = _gl ? '\\n\\n🗓️ View booking: <' + _gl + '|GCal> • <" + PB + "|Patchbay>' : '';"
assert am.count(a) == 1, am.count(a)
b = ("  // v98 (4 Dec): Patchbay's share link (the Jessie Reference Cache row \"patchbay-link\") opened on the changed booking; else the board\n  "
     + finder("Read Cache 7").replace("\n", "\n  ").rstrip() + "\n"
     "  const _pb = _pbShare && r.event_id ? _pbShare + '?booking=' + encodeURIComponent(String(r.event_id)) : '" + PB + "';\n"
     "  const _links = _gl ? '\\n\\n🗓️ View booking: <' + _gl + '|GCal> • <' + _pb + '|Patchbay>' : '';")
am = am.replace(a, b)
N["After Move"]["parameters"]["jsCode"] = am

si["name"] = "Jessie — Slack Interactions — v98 (Patchbay booking link)"
json.dump(si, open(W("slack-interactions-v98.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v98.json", len(si["nodes"]))
