#!/usr/bin/env python3
"""Builds Slack Interactions v94 - "View on Patchbay" on the Booked card, 2 Dec. Built on the v93 live download.

Howard, 2 Dec: the goal is to stop looking things up in Google Calendar and use Patchbay's Studio Board (the company's own board, which
reads the KDC Bookings calendar). Patchbay keeps its view in the browser (the last view reopens; the address never changes), so a link
cannot open a given day or room yet - that waits on Patchbay reading the address. As a proof of concept the Booked card's link
"🔗 Check your booking in GCal" (v76 / v78) stays, and "🔗 View booking in Patchbay" (the board's address) goes under it - both once Book Session confirms the event (Howard: keep GCal for now).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
PATCHBAY = "https://hit-patchbay-859795997771.asia-southeast1.run.app"
si = json.load(open(W("imported/slack-interactions-v93-imported.json")))
nd = next(x for x in si["nodes"] if x["name"] == "After Book")
a = ("const cardL = card + (/^https:\\/\\/(?:www\\.)?google\\.com\\/calendar\\/event\\?eid=[A-Za-z0-9_-]+$/.test(_gl) ? "
     "'\\n\\n🔗 <' + _gl + '|Check your booking in GCal>'   /* v78 (Howard) */ : '');")
b = ("// v94 (Howard, 2 Dec): Patchbay's Studio Board beside Google Calendar (a proof of concept - it opens the board's last view;\n"
     "// a day / room in the address once Patchbay reads it)\n"
     "const PATCHBAY = '" + PATCHBAY + "';\n"
     "const cardL = card + (/^https:\\/\\/(?:www\\.)?google\\.com\\/calendar\\/event\\?eid=[A-Za-z0-9_-]+$/.test(_gl) ? '\\n\\n🔗 <' + _gl + '|Check your booking in GCal>'   /* v78 (Howard) */\n"
     "  + '\\n🔗 <' + PATCHBAY + '|View booking in Patchbay>' : '');   // v94: the GCal link kept, Patchbay under it - once the event is confirmed")
js = nd["parameters"]["jsCode"]
assert js.count(a) == 1, js.count(a)
nd["parameters"]["jsCode"] = js.replace(a, b)
si["name"] = "Jessie — Slack Interactions — v94 (view on Patchbay)"
json.dump(si, open(W("slack-interactions-v94.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v94.json", len(si["nodes"]))
