#!/usr/bin/env python3
"""Builds workflows/slack-interactions-v104.json - Jessie — Slack Interactions — v104 (cancel timings), 10 Dec. PENDING 170.

The usage report (9 Dec) could not say how long a cancel takes: the Jessie Timings data table has running figures for show free
rooms, book, change and repeating bookings, but none for cancel. v104 times a cancel the way Book and Change are timed: Timing
Sample also runs after Update Cancelled (the Cancelled card), above Cancel DM, so the DM is not counted; route 9 (bk_cancel) is
the "cancel" scenario, from the tap (Read Request's receivedAt) to the card - only when After Cancel says it was cancelled (ok).
Next Estimate's fallback for it is 10 s. Read Timing -> Next Estimate -> Save Timing write the row as for the others (upsert on
scenario, so the first cancel adds the "cancel" row). Nothing shows the estimate to anyone yet.
Built on workflows/imported/slack-interactions-v103-imported.json (the live download, 10 Dec ~15:10).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "slack-interactions-v103-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
OUT = os.path.join(ROOT, "workflows", "slack-interactions-v104.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:120])
    return js.replace(a, b)


c = by["Timing Sample"]["parameters"]["jsCode"]
c = sub(c, "else if (c.route === 11) scenario = 'change';", """else if (c.route === 11) scenario = 'change';
else if (c.route === 9) { let k = false; try { k = $('After Cancel').first().json.ok === true; } catch (e) { k = false; } if (!k) return []; scenario = 'cancel'; }   // v104 (PENDING 170)""")
by["Timing Sample"]["parameters"]["jsCode"] = c

c = by["Next Estimate"]["parameters"]["jsCode"]
c = sub(c, "'rooms-span': 15, 'check-span': 15 };", "'rooms-span': 15, 'check-span': 15, cancel: 10 };   // v104: cancel")
by["Next Estimate"]["parameters"]["jsCode"] = c

C = wf["connections"]
uc = C["Update Cancelled"]["main"][0]
assert uc == [{"node": "Cancel DM", "type": "main", "index": 0}], uc
C["Update Cancelled"]["main"][0] = [{"node": "Timing Sample", "type": "main", "index": 0}, {"node": "Cancel DM", "type": "main", "index": 0}]

wf["name"] = "Jessie — Slack Interactions — v104 (cancel timings)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT)
