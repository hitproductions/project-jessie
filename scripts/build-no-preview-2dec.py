#!/usr/bin/env python3
"""Builds Slack Interactions v97 - no link preview under the Changed DM, 2 Dec.

Howard's Slack test of v96 (17:59): the Changed DM, now carrying "🔗 View booking: GCal • Patchbay", got Slack's link preview under
it (a "Google Workspace - Google Calendar" box). The Booked DM has had unfurl_links / unfurl_media false since v77; DM Changed had not.
v97 sets both on DM Changed - the only other message with these links - and its notification text is the card without the links line,
as the Booked DM's is. And (Howard) 🗓️ instead of 🔗 at the start of the links line, on both cards. Built on workflows/slack-interactions-v96.json (v96's after-import download not yet taken; check it MATCHES v96
before importing v97).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
src = W("imported/slack-interactions-v96-imported.json")
si = json.load(open(src if os.path.exists(src) else W("slack-interactions-v96.json")))
nd = next(x for x in si["nodes"] if x["name"] == "DM Changed")
a = "={{ JSON.stringify({ channel: $('After Move').first().json.dmChannel, text: $('After Move').first().json.card, blocks: $('After Move').first().json.dmBlocks }) }}"
b = ("={{ JSON.stringify({ channel: $('After Move').first().json.dmChannel, text: String($('After Move').first().json.card || '').replace(/\\n\\n🔗 View booking:[^\\n]*/, ''), "
     "blocks: $('After Move').first().json.dmBlocks, unfurl_links: false, unfurl_media: false }) }}")
assert nd["parameters"]["jsonBody"] == a, nd["parameters"]["jsonBody"]
nd["parameters"]["jsonBody"] = b
# Howard, 2 Dec: 🗓️ instead of 🔗 on the links line (the Booked card, After Book; the Changed card, After Move; DM Changed's text strip)
n = 0
for x in si["nodes"]:
    for k in ("jsCode", "jsonBody"):
        v = x["parameters"].get(k)
        if isinstance(v, str) and "🔗 View booking:" in v:
            n += v.count("🔗 View booking:"); x["parameters"][k] = v.replace("🔗 View booking:", "🗓️ View booking:")
assert n == 3, n
si["name"] = "Jessie — Slack Interactions — v97 (no link preview, 🗓️)"
json.dump(si, open(W("slack-interactions-v97.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v97.json from", "the v96 download" if os.path.exists(src) else "the v96 build")
