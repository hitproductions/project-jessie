#!/usr/bin/env python3
"""Builds Slack Interactions v91 - Maintenance's "Taken then", 2 Dec (PENDING 163). Built on the v90 live download.

Howard's Slack check of v90 (2 Dec ~11:20): "Taken then" showed only M2 while "Already booked – Ask to use" listed Studio 2, 3, 4, 5, 8,
B, M1, M3. M2 was "M2 - GM", made by hand in Google Calendar with no description (no ref:, no Booked by) - nobody Jessie can ask, so
it was not in the ask list, and v90's "Taken then" named only rooms that could not be asked for.
1. "Taken then" names every booked room (those under "Already booked – Ask to use" too).
2. The line "A booked room is asked for on its own: …" is removed (Howard).
3. The ask list's labels (every booking type's "Booked – ask to use", Slack Interactions' ASK.rooms): a booking from 12:00 AM to
   12:00 AM reads "all day" (was "12:00 AM–12:00 AM"); a title that starts with its room ("M3 - Tricia") is not repeated
   ("M3 · Tricia, all day", was "M3 · M3 - Tricia, 12:00 AM–12:00 AM").
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
si = json.load(open(W("imported/slack-interactions-v90-imported.json")))


def sub_all(node_names, a, b, expect):
    n = 0
    for nd in si["nodes"]:
        js = nd["parameters"].get("jsCode") or ""
        if nd["name"] in node_names and a in js:
            n += js.count(a); nd["parameters"]["jsCode"] = js.replace(a, b)
    assert n == expect, (n, expect, a[:100])


B2 = ["Build Step 2"]
sub_all(B2, "  const _taken = _ok ? _all.filter(n => _free.indexOf(n) === -1 && !_asks.some(a => a.room === n)).sort(_srt) : [];",
        "  const _taken = _ok ? _all.filter(n => _free.indexOf(n) === -1).sort(_srt) : [];   // v91 (Howard): every booked room, those asked for too", 1)
sub_all(B2, "    if (_ao.length) bl.push(ctx('A booked room is asked for on its own: its booker gets a request, and no answer keeps their booking (a standing M-booth hold: no answer books it for you).'));\n", "", 1)
# the ask list's labels - every node that carries ASK.rooms
ASKN = [n["name"] for n in si["nodes"] if "out.push({ k: 'P', room, text: (room + ' · ' + (e.stype ||" in (n["parameters"].get("jsCode") or "")]
print("ASK.rooms in", ASKN)
sub_all(ASKN, "out.push({ k: 'P', room, text: (room + ' · ' + (e.stype || String(e.title || '').replace(/\\s+/g, ' ').slice(0, 30)) + ', ' + (e.allDay ? 'all day' : _t12(_hm(e.start)) + '–' + _t12(_hm(e.end)))).slice(0, 75) });",
        "out.push({ k: 'P', room, text: (room + ' · ' + (e.stype || String(e.title || '').replace(/\\s+/g, ' ').replace(new RegExp('^\\\\s*' + room.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '\\\\s*-\\\\s*', 'i'), '').slice(0, 30)) + ', ' + ((e.allDay || (_hm(e.start) === '00:00' && _hm(e.end) === '00:00')) ? 'all day' : _t12(_hm(e.start)) + '–' + _t12(_hm(e.end)))).slice(0, 75) });   // v91: \"M3 · Tricia, all day\"",
        len(ASKN))
sub_all(["Note Toggle"], "out.push({ k: 'P', room, text: (room + ' · ' + e.stype + ', ' + (e.allDay ? 'all day' :",
        "out.push({ k: 'P', room, text: (room + ' · ' + e.stype + ', ' + ((e.allDay || (_hm(e.start) === '00:00' && _hm(e.end) === '00:00')) ? 'all day' :", 1)   # v91: the same in Note Toggle's copy
si["name"] = "Jessie — Slack Interactions — v91 (maintenance: taken rooms)"
json.dump(si, open(W("slack-interactions-v91.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v91.json", len(si["nodes"]))
