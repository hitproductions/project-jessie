#!/usr/bin/env python3
"""Room Check v7 (11 Dec 2026, PENDING 176) - fixes v6: the #studio-m post's Time was the start only ("12:00PM", the Calendar
Bot's way). Howard (~17:31): the whole span, as everywhere else in Jessie - "Time: 12:00 PM – 4:00 PM" (All day unchanged).
Builds on the imported download of v6. Writes workflows/room-check-v7.json.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/room-check-v6-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'Studio M New'); c = n['parameters']['jsCode']
def sub(old, new):
    global c
    if c.count(old) != 1: raise SystemExit('anchor %d: %s' % (c.count(old), old[:70]))
    c = c.replace(old, new)
sub("return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ap; };",
    "return h + ':' + String(m).padStart(2, '0') + ' ' + ap; };   // v7: Jessie's 12:00 PM")
sub("time = (_t12(s) === '12:00AM' && (_t12(e) === '12:00AM' || _t12(e) === '11:59PM')) ? 'All day' : _t12(s); }",
    "time = (_t12(s) === '12:00 AM' && (_t12(e) === '12:00 AM' || _t12(e) === '11:59 PM')) ? 'All day' : _t12(s) + ' – ' + _t12(e); }   // v7 (Howard): the whole span")
n['parameters']['jsCode'] = c
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v7 (Studio M post: whole time)'
json.dump(d, open(W('room-check-v7.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote room-check-v7.json', len(d['nodes']), 'nodes')
