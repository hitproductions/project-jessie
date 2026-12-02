#!/usr/bin/env python3
"""Builds Slack Interactions v96 - the links on the Changed card too, 2 Dec. Built on the v95 live download.

Howard, 2 Dec (a Change in Slack, 17:43 / 17:48): the Changed card had no "🔗 View booking: GCal • Patchbay" line - v95 put it on the
Booked card only (After Book). After Move builds the Changed card once (the form, the DM, and the original message's row through Fix
Message all use it), so the line goes there: GCal is the changed booking's event, its link built from the event id Move Booking returns
(the same way Book Session's Verify builds it when Google sends none); Patchbay the Studio Board. Shown once the change is made (MOVED,
or PARTIAL - the new booking exists). Move Booking is not changed.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
si = json.load(open(W("imported/slack-interactions-v95-imported.json")))
nd = next(x for x in si["nodes"] if x["name"] == "After Move")
a = "  const card = bkCard(nb, '✅ *Changed.*') + (r.status === 'PARTIAL' ? '\\n⚠️ The old booking could not be removed - delete it from the calendar.' : '');"
b = ("  // v96 (Howard, 2 Dec): the same links as the Booked card (v95) - GCal: the changed booking's event (its link built from the id, as\n"
     "  // Book Session's Verify does); Patchbay: the Studio Board\n"
     "  let _gl = ''; try { if (r.event_id) _gl = 'https://www.google.com/calendar/event?eid=' + Buffer.from(String(r.event_id) + ' c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com').toString('base64').replace(/=+$/, ''); } catch (e) { _gl = ''; }\n"
     "  const _links = _gl ? '\\n\\n🔗 View booking: <' + _gl + '|GCal> • <https://hit-patchbay-859795997771.asia-southeast1.run.app|Patchbay>' : '';\n"
     "  const card = bkCard(nb, '✅ *Changed.*') + _links + (r.status === 'PARTIAL' ? '\\n⚠️ The old booking could not be removed - delete it from the calendar.' : '');")
js = nd["parameters"]["jsCode"]
assert js.count(a) == 1, js.count(a)
nd["parameters"]["jsCode"] = js.replace(a, b)
si["name"] = "Jessie — Slack Interactions — v96 (links on Changed)"
json.dump(si, open(W("slack-interactions-v96.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v96.json", len(si["nodes"]))
