#!/usr/bin/env python3
"""Room Check v8 (11 Dec 2026, PENDING 176) - the #studio-m post's title in bold (Howard, ~17:36), like Jessie's cards.
An asterisk typed in a title would break Slack's bold, so it is left out of the bold title. Builds on the imported v7.
Writes workflows/room-check-v8.json.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/room-check-v7-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'Studio M New'); c = n['parameters']['jsCode']
old = "'\\n\\n' + ttl + '\\nDate: '"
if c.count(old) != 1: raise SystemExit('anchor %d' % c.count(old))
c = c.replace(old, "'\\n\\n*' + (ttl.replace(/\\*/g, '') || ttl) + '*\\nDate: '   /* v8 (Howard): the title in bold */ + ''")
n['parameters']['jsCode'] = c
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v8 (Studio M post: bold title)'
json.dump(d, open(W('room-check-v8.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote room-check-v8.json', len(d['nodes']), 'nodes')
