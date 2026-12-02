#!/usr/bin/env python3
"""Builds Slack Interactions v92 - "Booked – ask to use" labels by title, 2 Dec. Built on the v91 live download.

Howard, 2 Dec (Maintenance's "Already booked – Ask to use"): a booking made through Jessie was labelled by its session type ("Studio 5 ·
Event", "Studio 2 · Localization Dubbing"), one made by hand by its title ("Studio 4 · NET | PANDA ANI | JL") - the type was there for
priority requests (the rank decides), the title is what tells you whose booking it is. Decided: the title, always - the room not
repeated at its start, shortened to fit Slack's 75 characters with the time; the type only when there is no title. Every booking
type's "Booked – ask to use" list (Build Step 2's ASK.rooms and Note Toggle's copy); the 🔒 line after a pick reads the label, so it
follows; Request Messages already names the title.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
si = json.load(open(W("imported/slack-interactions-v91-imported.json")))

LABEL = ("out.push({ k: 'P', room, text: (() => {   // v92 (Howard, 2 Dec): the booking's title, not its session type\n"
         "        const _tm = (e.allDay || (_hm(e.start) === '00:00' && _hm(e.end) === '00:00')) ? 'all day' : _t12(_hm(e.start)) + '–' + _t12(_hm(e.end));\n"
         "        let _tt = String(e.title || '').replace(/\\s+/g, ' ').replace(new RegExp('^\\\\s*' + room.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '\\\\s*-\\\\s*', 'i'), '').trim() || e.stype || 'Booked';\n"
         "        const _max = 75 - (room + ' · ' + ', ' + _tm).length; if (_tt.length > _max) _tt = _tt.slice(0, Math.max(1, _max - 1)).trim() + '…';\n"
         "        return room + ' · ' + _tt + ', ' + _tm; })() });")
OLD = {
    "Build Step 2": "out.push({ k: 'P', room, text: (room + ' · ' + (e.stype || String(e.title || '').replace(/\\s+/g, ' ').replace(new RegExp('^\\\\s*' + room.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '\\\\s*-\\\\s*', 'i'), '').slice(0, 30)) + ', ' + ((e.allDay || (_hm(e.start) === '00:00' && _hm(e.end) === '00:00')) ? 'all day' : _t12(_hm(e.start)) + '–' + _t12(_hm(e.end)))).slice(0, 75) });   // v91: \"M3 · Tricia, all day\"",
    "Note Toggle": "out.push({ k: 'P', room, text: (room + ' · ' + e.stype + ', ' + ((e.allDay || (_hm(e.start) === '00:00' && _hm(e.end) === '00:00')) ? 'all day' : _t12(_hm(e.start)) + '–' + _t12(_hm(e.end)))).slice(0, 75) });",
}
for nm, a in OLD.items():
    nd = next(x for x in si["nodes"] if x["name"] == nm)
    js = nd["parameters"]["jsCode"]
    assert js.count(a) == 1, (nm, js.count(a))
    nd["parameters"]["jsCode"] = js.replace(a, LABEL)
si["name"] = "Jessie — Slack Interactions — v92 (ask-to-use titles)"
json.dump(si, open(W("slack-interactions-v92.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v92.json", len(si["nodes"]))
