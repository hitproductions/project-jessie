#!/usr/bin/env python3
"""My bookings: no "You're invited" line on an invitation - its RSVP line and buttons already say it (Howard, 14 Dec).

  Slack Interactions v114 -> v115   Render My Bookings (the My bookings button)
  main v311 -> v312                 Mine Reply (typed "my bookings")
Builds on the imported downloads.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)


def build(src, dst, node, label, old, new):
    d = json.load(open(W(src)))
    n = next(x for x in d['nodes'] if x['name'] == node)
    c = n['parameters']['jsCode']
    if c.count(old) != 1: raise SystemExit('%s: anchor found %d times' % (node, c.count(old)))
    n['parameters']['jsCode'] = c.replace(old, new)
    assert 'invited_' not in n['parameters']['jsCode'] and "'You’re invited'" not in n['parameters']['jsCode']
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label
    names = [x['name'] for x in d['nodes']]; assert len(names) == len(set(names))
    json.dump(d, open(W(dst), 'w'), indent=2, ensure_ascii=False)
    print('wrote', dst)


build('imported/slack-interactions-v114-imported.json', 'slack-interactions-v115.json', 'Render My Bookings', 'v115 (no "You\'re invited")',
      "rows.push({ b: evBooking(e), note: 'You’re invited', inv:",
      "rows.push({ b: evBooking(e), note: '', inv:")   # v115: the RSVP line and buttons say it
build('imported/project-jessie-v311-imported.json', 'project-jessie-v312.json', 'Mine Reply', 'v312 (no "You\'re invited")',
      " + (b.inv ? '\\n_You’re invited_' : '')", "")
