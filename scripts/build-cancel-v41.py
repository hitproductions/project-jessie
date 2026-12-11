#!/usr/bin/env python3
"""Cancel Booking v41 (11 Dec 2026, PENDING 176) - the #studio-m cancel post ends "Cancelled by: NAME", no "through Jessie."
(Howard, ~17:44), like the new-booking post's "Booked by: NAME". Builds on the imported v40. Writes cancel-booking-v41.json.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/cancel-booking-v40-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'Studio M Notice'); c = n['parameters']['jsCode']
old = "'\\nCancelled by ' + who + ' through Jessie.'"
if c.count(old) != 1: raise SystemExit('anchor %d' % c.count(old))
n['parameters']['jsCode'] = c.replace(old, "'\\nCancelled by: ' + who   /* v41 (Howard) */")
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v41 (Studio M post: Cancelled by)'
json.dump(d, open(W('cancel-booking-v41.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote cancel-booking-v41.json', len(d['nodes']), 'nodes')
