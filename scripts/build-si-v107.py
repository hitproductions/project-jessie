#!/usr/bin/env python3
"""Slack Interactions v107 (11 Dec 2026, PENDING 176) - fixes v106: the Booked card's Change button had no note.

Howard's re-test (~16:18): Change from the "✅ Booked." card opened with an empty Note; from My bookings it was filled in. After
Book wrote the note on the card (from Book Session's description) but built the booking behind its buttons without it, so
bkValue had nothing to carry. Booked Notices copies those buttons for the engineer / arranger, so it is fixed with it.
Builds on the imported download of v106. Writes workflows/slack-interactions-v107.json.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/slack-interactions-v106-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'After Book')
old = "  r: F['Room'] || R.rooms || R.room || '', t: title, st: (R.s && R.s.kind !== 'booth' ? R.s.purpose : '') || '' };   // v24: st"
new = ("  r: F['Room'] || R.rooms || R.room || '', t: title, st: (R.s && R.s.kind !== 'booth' ? R.s.purpose : '') || '',   // v24: st\n"
       "  nt: evNote({ description: (A.book || {}).description }) };   // v107: the note, for the Change form (the card already shows it)")
c = n['parameters']['jsCode']
if c.count(old) != 1: raise SystemExit('anchor %d' % c.count(old))
n['parameters']['jsCode'] = c.replace(old, new)
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v107 (Booked card keeps the note)'
json.dump(d, open(W('slack-interactions-v107.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote slack-interactions-v107.json', len(d['nodes']), 'nodes')
