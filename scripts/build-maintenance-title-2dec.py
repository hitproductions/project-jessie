#!/usr/bin/env python3
"""Builds Slack Interactions v93 - Maintenance titles with commas, studios together, 2 Dec (PENDING 163). On the v92 live download.

Howard, 2 Dec (after "STUDIO F + STUDIO E + SALIN - MAINTENANCE" booked fine): commas, not pluses, and two or more studios written
once - "STUDIOS 7, 8, F, SALIN - MAINTENANCE"; one studio stays "STUDIO F, SALIN - MAINTENANCE"; other rooms (M booths, conference
rooms, the lobby) after the studios; each sorted (studios by number, then letter; M booths, then the rest). The same on a new booking (Read Step 2) and when a Change moves its rooms (detTitle in
Build Change, Read Change, To Move, After Move, Note Toggle, Build Change C).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)
si = json.load(open(W("imported/slack-interactions-v92-imported.json")))
JOIN = ("(rs => { const _n = (x, y) => x.localeCompare(y, 'en', { numeric: true }), st = rs.filter(r => /^studio\\s/i.test(r)).sort(_n),   /* v93 (Howard, 2 Dec): \"STUDIOS 7, 8, F, SALIN\" */\n"
        "    ot = rs.filter(r => !/^studio\\s/i.test(r)).sort((x, y) => (/^M\\d/i.test(x) ? 0 : 1) - (/^M\\d/i.test(y) ? 0 : 1) || _n(x, y));\n"
        "    return [].concat(st.length > 1 ? ['STUDIOS ' + st.map(r => r.replace(/^studio\\s+/i, '').toUpperCase()).join(', ')] : st.map(r => r.toUpperCase()), ot.map(r => r.toUpperCase())).join(', '); })")
n = 0
for nd in si["nodes"]:
    if "jsCode" not in nd["parameters"]:   # Code nodes only (the first build wrote an empty jsCode into every other node; n8n dropped it)
        continue
    js = nd["parameters"]["jsCode"]
    a1 = "calTitle = __mr.map(x => x.toUpperCase()).join(' + ') + ' - MAINTENANCE';"
    if a1 in js:
        js = js.replace(a1, "calTitle = " + JOIN + "(__mr) + ' - MAINTENANCE';"); n += 1
    a2 = "return String(room || b.r || '').split(',').map(x => x.trim()).filter(Boolean).map(x => x.toUpperCase()).join(' + ') + ' - MAINTENANCE';"
    if a2 in js:
        js = js.replace(a2, "return " + JOIN + "(String(room || b.r || '').split(',').map(x => x.trim()).filter(Boolean)) + ' - MAINTENANCE';"); n += js.count("STUDIOS ") and 1
    nd["parameters"]["jsCode"] = js
cnt = sum((nd["parameters"].get("jsCode") or "").count("v93 (Howard, 2 Dec)") for nd in si["nodes"])
assert cnt == 7, cnt   # Read Step 2 + the six Change copies
si["name"] = "Jessie — Slack Interactions — v93 (maintenance titles)"
json.dump(si, open(W("slack-interactions-v93.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v93.json", len(si["nodes"]), "spots", cnt)
