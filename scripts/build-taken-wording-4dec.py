#!/usr/bin/env python3
"""Slack Interactions v102 (Howard, 4 Dec): "Nothing that does M booth is free then" -> "All M booths are taken then – you can
request a booked room below." The same wording everywhere a form says nothing of a kind is free: step 2 (no rooms, with or
without bookings to ask for), the vocal booth and holding room lines, and a Change into a taken room ("All other M booths are
taken then"). Built on the live download of v101."""
import json, sys
SRC = 'workflows/imported/slack-interactions-v101-imported.json'
OUT = 'workflows/slack-interactions-v102.json'
d = json.load(open(SRC))
N = {n['name']: n for n in d['nodes']}

def sub(node, old, new, count=1):
    c = N[node]['parameters']['jsCode']
    k = c.count(old)
    if k != count:
        sys.exit('%s: expected %d of %r, found %d' % (node, count, old[:70], k))
    N[node]['parameters']['jsCode'] = c.replace(old, new)

# step 2: one phrase for "every room of this kind is taken"
HELP = ("const label = s.kind === 'booth' ? 'M booth' : s.purpose;\n"
        "// v102 (Howard, 4 Dec): \"All M booths are taken then\" (was an awkward line about what is free)\n"
        "const _allTaken = () => (ONLY ? ONLY + ' is taken then' : s.kind === 'booth' ? 'All M booths are taken then'\n"
        "  : s.kind === 'meeting' ? 'All meeting rooms are taken then' : (s.kind === 'maint' || s.purpose === 'Event') ? 'All rooms are taken then'\n"
        "  : 'All rooms for ' + label + ' are taken then');\n")
sub('Build Step 2', "const label = s.kind === 'booth' ? 'M booth' : s.purpose;\n", HELP)
sub('Build Step 2', "('Nothing that does ' + label + ' is free then. Go *Back* and try another time.')",
    "(_allTaken() + '. Go *Back* and try another time.')")
sub('Build Step 2', "md('Nothing that does ' + label + ' is free then – you can ask for a booked room below.')",
    "md(_allTaken() + ' – you can request a booked room below.')")
# booths and holding rooms (the same lines in three nodes)
for nd in ('Build Step 1', 'Build Step 2', 'Note Toggle'):
    sub(nd, "'⚠️ No vocal booth is free then'", "'⚠️ All vocal booths are taken then'")
for nd in ('Build Step 2', 'Note Toggle'):
    sub(nd, "'⚠️ No holding room is free then.'", "'⚠️ All holding rooms are taken then.'")
# Change into a taken room
sub('After Move', "(__ASKS.length ? ' Or ask to use a booked one.' : '')", "(__ASKS.length ? ' Or request a booked one below.' : '')")
sub('After Move', "' No other ' + kw + ' is free then – pick another date or time' + (__ASKS.length ? ', or ask to use a booked one below.' : '.')",
    "' All other ' + kw + 's are taken then – pick another date or time' + (__ASKS.length ? ', or request a booked one below.' : '.')")

d['name'] = 'Jessie — Slack Interactions — v102 (all taken wording)'
json.dump(d, open(OUT, 'w'), indent=2, ensure_ascii=False)
print('wrote', OUT)
