#!/usr/bin/env python3
"""Builds Book Session v137 - no engineer on a Maintenance booking, 2 Dec (PENDING 163). Built on the v136 live download.

Howard, 2 Dec (his Slack test, "STUDIO C - MAINTENANCE"): the event read "Engineer: Howard Luistro | Booked by: Howard Luistro".
Book Session's v71 rule (decided 30 Sep) makes a booker who is an engineer in Bookers the engineer when none is named - right for
a session, not for Maintenance (IT books it; an engineer booking it got the line). v137 skips that rule for Maintenance; nothing
else reads the engineer of a Maintenance booking (title, ask list), and the booker keeps notices, reminders and My bookings
through Booked by / ref:.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
bs = json.load(open(W("imported/book-session-v136-imported.json")))
nd = next(x for x in bs["nodes"] if x["name"] == "Check Conflicts")
a = "let __selfEngineer = '';\nif (__prep && String(REQ.session_type || '').trim()) {"
b = ("let __selfEngineer = '';\n"
     "// v137 (Howard, 2 Dec): not for Maintenance - IT books it; an engineer booking it is not its engineer\n"
     "if (__prep && String(REQ.session_type || '').trim() && !/^maintenance$/i.test(String(REQ.session_type || '').trim())) {")
js = nd["parameters"]["jsCode"]
assert js.count(a) == 1, js.count(a)
nd["parameters"]["jsCode"] = js.replace(a, b)
bs["name"] = "Jessie — Book Session — v137 (maintenance: no engineer)"
json.dump(bs, open(W("book-session-v137.json"), "w"), indent=2, ensure_ascii=False)
print("wrote book-session-v137.json", len(bs["nodes"]))
