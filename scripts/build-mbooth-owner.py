#!/usr/bin/env python3
"""M booth owner fix (Howard, 18 Dec): an M booth booking made by hand in Google Calendar ("M5 - Ana", "M5 - GM") with no
ref: and no "Booked by" line had no owner, so Book a room left that booth out of both lists (not free, not "Already booked - Ask
to use") and booking it failed - the booth just disappeared. main's room board already names such a booking by its creator.

The owner of an M booth booking, everywhere a request is decided, is now (the first that gives one person):
  1. ref: (as before)   2. the "Booked by" name in Bookers (as before)
  3. who made the event - its creator's Email / Alt email in Bookers (main's board rule; PENDING 155 for My bookings / Cancel / Change)
  4. the name the title gives ("M5 - Ana"): a Bookers Name, "Goes by" name or Initials - one person only
Studios and priority requests are unchanged (steps 3-4 are for M booths only).

  Room Availability v28 -> v29   busy_detail events carry `creator` (the event creator's email)
  Book Session v143 -> v144      Check Conflicts' conflicts carry `creator`; Decide Preempt's M booth holder uses steps 3-4
  Move Booking v65 -> v66        Check New Window's clashes carry `creator`; Decide Preempt's M booth request uses steps 2-4
                                 (through `people`: names -> Slack id, new in Slack Interactions v118)
  Slack Interactions v117 -> v118
    - Build Step 2 / Note Toggle (ASK): an M booth booking with no ref: gets its owner by steps 2-4; a booked booth nobody can
      be asked for (two bookings, or its maker not in Bookers) is named under the list ("Also booked then: M5 · GM, all day")
      instead of vanishing
    - After Move (Change into a booked booth): the same owner rule for "Already booked - Ask to use"
    - peopleMap (To Cancel, To Move, Later Plan): `n` - each Bookers Name and "Goes by" name -> Slack id (shared -> '')
Builds on the live builds (all before / after MATCH, 15 Dec).
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)


def load(p): return json.load(open(W(p)))
def node(d, name): return next(x for x in d['nodes'] if x['name'] == name)


def rep(d, name, old, new, n=1):
    x = node(d, name); c = x['parameters']['jsCode']
    if c.count(old) != n: raise SystemExit('%s: anchor found %d times, wanted %d: %r' % (name, c.count(old), n, old[:80]))
    x['parameters']['jsCode'] = c.replace(old, new)


def rep_all(d, old, new, want):
    tot = 0
    for x in d['nodes']:
        c = x['parameters'].get('jsCode')
        if c and old in c: tot += c.count(old); x['parameters']['jsCode'] = c.replace(old, new)
    if tot != want: raise SystemExit('anchor found %d times, wanted %d: %r' % (tot, want, old[:80]))


def prepend(d, name, code):
    x = node(d, name); x['parameters']['jsCode'] = code + x['parameters']['jsCode']


def save(d, dst, label):
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label
    names = [x['name'] for x in d['nodes']]; assert len(names) == len(set(names)), 'duplicate node names'
    json.dump(d, open(W(dst), 'w'), indent=2, ensure_ascii=False)
    print('wrote', dst)


GOESBY = "String(f.Info || '').match(/goes by\\s+([^\\n]*)/i)"

# ---------------------------------------------------------------- Room Availability v29
ra = load('room-availability-v28.json')
rep(ra, 'Compute Availability',
    "allDay: !!(ev.start && ev.start.date && !ev.start.dateTime), recurring: !!ev.recurringEventId,",
    "allDay: !!(ev.start && ev.start.date && !ev.start.dateTime), recurring: !!ev.recurringEventId,\n"
    "    creator: String((ev.creator && ev.creator.email) || '').trim().toLowerCase(),   // v29 (18 Dec): who made it - an M booth booking made by hand is theirs")
save(ra, 'room-availability-v29.json', 'v29 (event creator)')

# ---------------------------------------------------------------- Book Session v144
bs = load('book-session-v143.json')
rep(bs, 'Check Conflicts',
    "description: __jd(ev) || '', transparent: (ev.transparency === 'transparent'),",
    "description: __jd(ev) || '', creator: String((ev.creator && ev.creator.email) || '').trim().toLowerCase(), transparent: (ev.transparency === 'transparent'),")
rep(bs, 'Decide Preempt',
    "const h=cc2.conflicts[0]; const holder=refOf(__jd(h)); if(!holder) return {action:'unidentified_holder'};",
    "const h=cc2.conflicts[0]; const holder=refOf(__jd(h))||mOwner(h); if(!holder) return {action:'unidentified_holder'};   // v144: or who made it / the title's name")
rep(bs, 'Decide Preempt',
    "  function refOf(x){ return parseRef(x)||refByName(parseBookedBy(x)); }",
    "  function refOf(x){ return parseRef(x)||refByName(parseBookedBy(x)); }\n"
    "  // v144 (Howard, 18 Dec): an M booth booking made by hand (\"M5 - GM\", no ref:, no Booked by) - whoever made it (the creator's\n"
    "  // Email / Alt email in Bookers), else the one person its title names (Name, Goes by, Initials)\n"
    "  function mOwner(h){ let rows=[]; try{ rows=$('All Bookers').all().map(function(i){ return (i&&i.json&&i.json.fields)||{}; }); }catch(_){ return null; }\n"
    "    const id=function(f){ return String((f&&f['Slack User ID'])||'').split(/[\\s,]+/).filter(Boolean)[0]||null; };\n"
    "    const cr=String((h&&h.creator)||'').trim().toLowerCase();\n"
    "    if(/@/.test(cr)){ const c=rows.filter(function(f){ return [f.Email,f['Alt email']].some(function(x){ return String(x||'').trim().toLowerCase()===cr; }); }); if(c.length===1&&id(c[0])) return id(c[0]); }\n"
    "    const t=parseHoldName(h&&h.summary); if(!t) return null; const k=t.toLowerCase();\n"
    "    let hit=rows.filter(function(f){ return String(f.Name||'').trim().toLowerCase()===k; });\n"
    "    if(hit.length!==1) hit=rows.filter(function(f){ const m=" + GOESBY + "; return !!m && m[1].split(/,|\\bor\\b|\\band\\b/i).map(function(x){ return x.replace(/[.\\s]+$/,'').trim().toLowerCase(); }).indexOf(k)!==-1; });\n"
    "    if(hit.length!==1) hit=rows.filter(function(f){ return String(f.Initials||'').trim().toUpperCase()===t.toUpperCase(); });\n"
    "    return hit.length===1?id(hit[0]):null; }")
save(bs, 'book-session-v144.json', 'v144 (M booth owner)')

# ---------------------------------------------------------------- Move Booking v66
mv = load('move-booking-v65.json')
rep(mv, 'Check New Window',
    "clashes.push({ summary: e.summary || '(no title)', id: e.id || '', description: __jd(e) || '', recurring: !!e.recurringEventId });",
    "clashes.push({ summary: e.summary || '(no title)', id: e.id || '', description: __jd(e) || '', recurring: !!e.recurringEventId, creator: String((e.creator && e.creator.email) || '').trim().toLowerCase() });   // v66: creator")
rep(mv, 'Decide Preempt',
    "  const _me = String(R.bookerRef || '').trim();\n"
    "  if (/^M\\d+$/i.test(_room) && _cs.length === 1 && _me && _ref(__jd(_cs[0])) && _ref(__jd(_cs[0])) !== _me) {\n"
    "    const inc = _cs[0], ap = _ref(__jd(inc));",
    "  const _me = String(R.bookerRef || '').trim();\n"
    "  // v66 (Howard, 18 Dec): the booth's owner - ref:, else (a booking made by hand) its Booked by name, whoever made it, or the one\n"
    "  // person its title names (\"M5 - Ana\"), from `people` (Slack Interactions v118: e emails, n names, i initials)\n"
    "  const _own = c => { const r = _ref(__jd(c)); if (r) return r;\n"
    "    let P = {}; try { P = JSON.parse(String(REQ.people || '') || '{}') || {}; } catch (x) { P = {}; }\n"
    "    const E = P.e || {}, N = P.n || {}, I = P.i || {};\n"
    "    const by = ((String(__jd(c) || '').split(/\\n|<br\\s*\\/?>/i)[0].match(/Booked by:\\s*([^|\\n(]+)/i) || [])[1] || '').trim().toLowerCase();\n"
    "    if (by && N[by]) return String(N[by]);\n"
    "    const cr = String((c && c.creator) || '').trim().toLowerCase(); if (cr && E[cr] && E[cr][0]) return String(E[cr][0]);\n"
    "    const t = ((String((c && c.summary) || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1] || '').trim();\n"
    "    return t ? String(N[t.toLowerCase()] || I[t.toUpperCase()] || '') : ''; };\n"
    "  const _ow = _cs.length === 1 ? _own(_cs[0]) : '';\n"
    "  if (/^M\\d+$/i.test(_room) && _cs.length === 1 && _me && _ow && _ow !== _me) {\n"
    "    const inc = _cs[0], ap = _ow;")
save(mv, 'move-booking-v66.json', 'v66 (M booth owner)')

# ---------------------------------------------------------------- Slack Interactions v118
si = load('slack-interactions-v117.json')
OWNER = (
    "// v118 (Howard, 18 Dec): the owner of an M booth booking with no ref: (made by hand in Google Calendar) - its Booked by name, else\n"
    "// whoever made it (the creator's Email / Alt email in Bookers), else the one person its title names (\"M5 - Ana\": Name,\n"
    "// Goes by, Initials). The same rule as Book Session v144 / Move v66; main's room board names it the same way.\n"
    "function __mOwner(e, rows) {\n"
    "  const id = f => String((f && f['Slack User ID']) || '').split(/[\\s,]+/).filter(Boolean)[0] || '';\n"
    "  const gb = f => { const m = " + GOESBY + "; return m ? m[1].split(/,|\\bor\\b|\\band\\b/i).map(x => x.replace(/[.\\s]+$/, '').trim().toLowerCase()) : []; };\n"
    "  const byName = n => { const k = String(n || '').replace(/\\(.*$/, '').trim().toLowerCase(); if (!k) return '';\n"
    "    let h = rows.filter(f => String(f.Name || '').trim().toLowerCase() === k); if (h.length !== 1) h = rows.filter(f => gb(f).indexOf(k) !== -1);\n"
    "    if (h.length !== 1) h = rows.filter(f => String(f.Initials || '').trim().toUpperCase() === k.toUpperCase());\n"
    "    return h.length === 1 ? id(h[0]) : ''; };\n"
    "  if (!e) return '';\n"
    "  const b = byName(e.bookedBy); if (b) return b;\n"
    "  const cr = String(e.creator || '').trim().toLowerCase();\n"
    "  if (/@/.test(cr)) { const h = rows.filter(f => [f.Email, f['Alt email']].some(x => String(x || '').trim().toLowerCase() === cr)); if (h.length === 1 && id(h[0])) return id(h[0]); }\n"
    "  return byName((String(e.title || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1]);\n"
    "}\n")
for nm in ('Build Step 2', 'Note Toggle', 'After Move'):
    prepend(si, nm, OWNER)
# ASK (Build Step 2, Note Toggle): the owner, and the booked booths nobody can be asked for
rep_all(si,
    "return hit.length === 1 ? (String(hit[0]['Slack User ID'] || '').split(/[\\s,]+/).filter(Boolean)[0] || '') : ''; })() }));",
    "return hit.length === 1 ? (String(hit[0]['Slack User ID'] || '').split(/[\\s,]+/).filter(Boolean)[0] || '') : ''; })() }));\n"
    "      if (/^M\\d+$/i.test(String(d.room || ''))) d.events = d.events.map(e => e.ref ? e : Object.assign({}, e, { ref: __mOwner(e, ((data && data.bookers) || []).map(b => b.fields || {})) }));   // v118",
    2)
rep_all(si,
    "function rooms(ra, data, s, fits) {\n",
    "let _UN = [];   // v118: the booked M booths nobody can be asked for, from the last rooms() call\n"
    "  function rooms(ra, data, s, fits) {\n    _UN = [];\n", 2)
rep_all(si,
    "        if (evs.length !== 1) continue;\n        const h = evs[0]; if (!h.ref || h.ref === s.requester) continue;",
    "        const h = evs[0]; if (evs.length === 1 && h.ref && h.ref === s.requester) continue;   // v118: yours - not listed", 2)
rep_all(si,
    "out.push({ k: 'M', room, text: room + ' · ' + _w + ', ' + _tm }); continue;",
    "if (evs.length !== 1 || !h.ref) { _UN.push({ room, text: evs.length !== 1 ? room + ' · ' + evs.length + ' bookings' : room + ' · ' + _w + ', ' + _tm }); continue; }   // v118: named, not hidden\n"
    "        out.push({ k: 'M', room, text: room + ' · ' + _w + ', ' + _tm }); continue;", 2)
rep_all(si, "return { rooms, value, parse, line };", "return { rooms, value, parse, line, unasked: () => _UN.slice() };   // v118", 2)
# Build Step 2: name them under the list (an M booth booking only)
rep(si, 'Build Step 2',
    "const asks = ASK.rooms(ra, data, s, n => sameKind(n) && (!ONLY || n === ONLY) && (s.kind === 'booth' ? /^M\\d+$/i.test(n) : _usualNames.indexOf(n) !== -1));\n",
    "const asks = ASK.rooms(ra, data, s, n => sameKind(n) && (!ONLY || n === ONLY) && (s.kind === 'booth' ? /^M\\d+$/i.test(n) : _usualNames.indexOf(n) !== -1));\n"
    "// v118 (Howard, 18 Dec): a booked booth nobody can be asked for is named, not left out (it used to vanish from both lists)\n"
    "const _unM = s.kind === 'booth' ? ASK.unasked().sort((x, y) => x.room.localeCompare(y.room, 'en', { numeric: true })) : [];\n"
    "const _unLine = _unM.length ? 'Also booked then: ' + _unM.map(x => x.text).join(' · ') : '';\n")
rep(si, 'Build Step 2',
    "blocks.push({ type: 'section', text: md(note || (_allTaken() + '. Go *Back* and try another time.')) });",
    "blocks.push({ type: 'section', text: md(note || (_allTaken() + '. Go *Back* and try another time.')) });\n"
    "  if (_unLine) blocks.push(ctx(_unLine));   // v118")
rep(si, 'Build Step 2',
    "{ options: others.map(n => opt(n, n)) }) });",
    "{ options: others.map(n => opt(n, n)) }) });\n  if (_unLine) blocks.push(ctx(_unLine));   // v118")
# After Move: a change into a booked M booth - the same owner
rep(si, 'After Move',
    "const e = evs[0], ref = String(e.ref || '').trim(); if (!ref ||",
    "const e = evs[0], ref = String(e.ref || __mOwner(e, ((data && data.bookers) || []).map(q => q.fields || {})) /* v118: or made by hand */ || '').trim(); if (!ref ||")
# peopleMap: names -> Slack id, for Move's owner of a booth booking made by hand
rep_all(si,
    "function peopleMap(data) { const fs = ((data && data.bookers) || []).map(b => b.fields || {}), e = {}, i = {};",
    "function peopleMap(data) { const fs = ((data && data.bookers) || []).map(b => b.fields || {}), e = {}, i = {}, n = {};", 3)
rep_all(si,
    "const q = String(f.Initials || '').trim().toUpperCase(); if (q && !(q in i)) { const o = _p161Owner(fs, q); i[q] = o ? _p161Id(o) : ''; } }\n  return JSON.stringify({ e, i }); }",
    "const q = String(f.Initials || '').trim().toUpperCase(); if (q && !(q in i)) { const o = _p161Owner(fs, q); i[q] = o ? _p161Id(o) : ''; }\n"
    "    // v118: each Name and \"Goes by\" name -> Slack id (shared by two people -> ''), for an M booth booking made by hand (Move v66)\n"
    "    const _g = (" + GOESBY + " || [])[1] || '';\n"
    "    for (const k of [String(f.Name || '')].concat(_g.split(/,|\\bor\\b|\\band\\b/i)).map(x => x.replace(/[.\\s]+$/, '').trim().toLowerCase()).filter(Boolean)) n[k] = (k in n && n[k] !== u) ? '' : u; }\n"
    "  return JSON.stringify({ e, i, n }); }", 3)
save(si, 'slack-interactions-v118.json', 'v118 (M booth owner)')
