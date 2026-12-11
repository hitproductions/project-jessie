#!/usr/bin/env python3
"""Move Booking v56 (11 Dec 2026, PENDING 176) - the #studio-m change post easier to read (Howard, ~17:40): "Was ... / Now ..."
becomes "_Previously: ..._" (italic) / "Now: ...". A change that keeps the time shows the time alone, as before.
And "Changed by: NAME", no "through Jessie." (Howard, ~17:44, on the cancel post; the same here).
Builds on the imported download of v55. Writes workflows/move-booking-v56.json.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/move-booking-v55-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'Studio M Notice'); c = n['parameters']['jsCode']
old = "(was === now ? now : 'Was ' + was + '\\nNow ' + now)"
if c.count(old) != 1: raise SystemExit('anchor %d' % c.count(old))
c = c.replace(old, "(was === now ? now : '_Previously: ' + was + '_\\nNow: ' + now)   /* v56 (Howard): the old time in italics */ + ''")
old2 = "'\\nChanged by ' + who + ' through Jessie.'"
if c.count(old2) != 1: raise SystemExit('anchor2 %d' % c.count(old2))
c = c.replace(old2, "'\\nChanged by: ' + who")
n['parameters']['jsCode'] = c
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v56 (Studio M post: Previously / Now)'
json.dump(d, open(W('move-booking-v56.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote move-booking-v56.json', len(d['nodes']), 'nodes')
