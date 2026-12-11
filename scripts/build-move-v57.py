#!/usr/bin/env python3
"""Move Booking v57 (11 Dec 2026, PENDING 176) - fixes v56: the #studio-m change post repeated "Booked by: NAME" under
"Changed by: NAME" (Howard, ~17:50: redundant). The note alone follows. Builds on the imported v56. Writes move-booking-v57.json.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/move-booking-v56-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'Studio M Notice'); c = n['parameters']['jsCode']
old = "return (by ? '\\n\\nBooked by: ' + by : '') + (nt.trim() ? '\\n\\n' + nt.trim() : '');"
if c.count(old) != 1: raise SystemExit('anchor %d' % c.count(old))
c = c.replace(old, "return nt.trim() ? '\\n\\n' + nt.trim() : '';   // v57 (Howard): no Booked by - Changed by says who")
n['parameters']['jsCode'] = c
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v57 (v56 fixed: no Booked by)'
json.dump(d, open(W('move-booking-v57.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote move-booking-v57.json', len(d['nodes']), 'nodes')
