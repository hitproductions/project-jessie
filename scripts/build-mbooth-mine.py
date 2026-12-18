#!/usr/bin/env python3
"""Slack Interactions v119 (Howard, 18 Dec, on the v118 live test): Book a room -> M booth.
  - Your own booking in a booth then is flagged above the rooms ("📌 You already have M2 booked then (all day).") - it is still
    not under "Already booked – Ask to use" (you can't ask yourself), but it no longer vanishes without a word.
  - A booth booked outside Jessie (from someone's own calendar - Jessie sees only its busy times) reads
    "M7 · booked outside Jessie, 5:00 AM–10:00 AM" under "Also booked then" (was "Booked outside KDC Bookings").
Built on the imported v118 (live 18 Dec ~17:00). M booths only; studios, Change and every other path unchanged.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/slack-interactions-v118-imported.json')))


def node(name): return next(x for x in d['nodes'] if x['name'] == name)


def rep(name, old, new, n=1):
    x = node(name); c = x['parameters']['jsCode']
    if c.count(old) != n: raise SystemExit('%s: anchor found %d times, wanted %d: %r' % (name, c.count(old), n, old[:80]))
    x['parameters']['jsCode'] = c.replace(old, new)


for nm in ('Build Step 2', 'Note Toggle'):
    rep(nm, "let _UN = [];", "let _UN = [], _MINE = [];   // v119: _MINE - your own booth bookings then")
    rep(nm, "    _UN = [];\n", "    _UN = []; _MINE = [];\n")
    rep(nm, "const h = evs[0]; if (evs.length === 1 && h.ref && h.ref === s.requester) continue;   // v118: yours - not listed",
        "const _ad = e => (e.allDay || (_hm(e.start) === '00:00' && _hm(e.end) === '00:00')) ? 'all day' : _t12(_hm(e.start)) + '–' + _t12(_hm(e.end));\n"
        "        for (const e of evs) if (e.ref && e.ref === s.requester) _MINE.push({ room, text: '*' + room + '* booked then (' + _ad(e) + ')' });   // v119: flagged, not asked\n"
        "        const h = evs[0]; if (evs.length === 1 && h.ref && h.ref === s.requester) continue;   // v118: yours - not listed")
    rep(nm, "const who = (String(h.title || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1] || String(h.bookedBy || '').trim() || String(h.title || '').trim() || 'someone';",
        "const who = /^Booked outside KDC Bookings$/i.test(String(h.title || '').trim()) ? 'booked outside Jessie'   // v119: from someone's own calendar (only its times are known)\n"
        "          : (String(h.title || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1] || String(h.bookedBy || '').trim() || String(h.title || '').trim() || 'someone';")
    rep(nm, "unasked: () => _UN.slice() };", "unasked: () => _UN.slice(), mine: () => _MINE.slice() };   // v119")

rep('Build Step 2', "const _unLine = _unM.length ? 'Also booked then: ' + _unM.map(x => x.text).join(' · ') : '';\n",
    "const _unLine = _unM.length ? 'Also booked then: ' + _unM.map(x => x.text).join(' · ') : '';\n"
    "// v119 (Howard, 18 Dec): your own booth booking then - flagged above the rooms, never under Ask to use\n"
    "const _mineM = s.kind === 'booth' ? ASK.mine().sort((x, y) => x.room.localeCompare(y.room, 'en', { numeric: true })) : [];\n"
    "const _mineLine = _mineM.length ? '📌 You already have ' + _mineM.map(x => x.text).join(' and ') + '.' : '';\n")
rep('Build Step 2', "if (preNote) blocks.push({ type: 'section', block_id: 'pre_note', text: md('⚠️ ' + preNote) });   // v34: tagged - not repeated after a problem",
    "if (preNote) blocks.push({ type: 'section', block_id: 'pre_note', text: md('⚠️ ' + preNote) });   // v34: tagged - not repeated after a problem\n"
    "  if (_mineLine) blocks.push({ type: 'section', text: md(_mineLine) });   // v119", n=2)

d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v119 (own booth flagged)'
names = [x['name'] for x in d['nodes']]; assert len(names) == len(set(names))
json.dump(d, open(W('slack-interactions-v119.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote slack-interactions-v119.json')
