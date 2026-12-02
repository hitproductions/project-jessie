#!/usr/bin/env python3
"""Builds Slack Interactions v95 - one short links line on the Booked card, 2 Dec. Built on the v94 live download.

Howard, 2 Dec: "🔗 Check your booking in GCal" + "🔗 View booking in Patchbay" (v94, two lines) becomes one line,
"🔗 View booking: GCal • Patchbay" - "GCal" links to the event in Google Calendar, "Patchbay" to the Studio Board. Shown as before, once
Book Session confirms the event (PENDING 164).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
si = json.load(open(W("imported/slack-interactions-v94-imported.json")))
nd = next(x for x in si["nodes"] if x["name"] == "After Book")
a = ("'\\n\\n🔗 <' + _gl + '|Check your booking in GCal>'   /* v78 (Howard) */\n"
     "  + '\\n🔗 <' + PATCHBAY + '|View booking in Patchbay>' : '');   // v94: the GCal link kept, Patchbay under it - once the event is confirmed")
b = ("'\\n\\n🔗 View booking: <' + _gl + '|GCal> • <' + PATCHBAY + '|Patchbay>' : '');   // v95 (Howard, 2 Dec): one line - GCal • Patchbay, once the event is confirmed")
js = nd["parameters"]["jsCode"]
assert js.count(a) == 1, js.count(a)
nd["parameters"]["jsCode"] = js.replace(a, b)
si["name"] = "Jessie — Slack Interactions — v95 (booking links line)"
json.dump(si, open(W("slack-interactions-v95.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v95.json", len(si["nodes"]))
