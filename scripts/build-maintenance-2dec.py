#!/usr/bin/env python3
"""Builds Slack Interactions v89 + Book Session v135 - Maintenance (IT), 2 Dec (PENDING 163).

Howard, 2 Dec: a Maintenance booking type for IT, working now - before it is in Airtable's Session Types (Tel adds it; only
she has access for now), and still working after. Decided: every room; the calendar title "[ROOM] - MAINTENANCE"
("STUDIO F - MAINTENANCE"; several rooms "STUDIO F + STUDIO 4 - MAINTENANCE"); on the form, under Bookings (not Sessions),
no recommended rooms - one multi-select "Choose a room" - and the Note; everyone sees it; a taken room stays taken.

Slack Interactions v89 (on the v88 live download):
- Build Step 1: Maintenance under Bookings (always - it is not read from Airtable; a Session Types row of that name later is
  left out of Sessions); All day allowed (as for an Event) - Build Step 1, Check Signature, Read Step 1, Note Toggle.
- Read Step 1: the kind "maint". To Room Availability: no session type for it (every free room, as for an M booth).
- Build Step 2: Maintenance's own step 2 - "Choose a room" (multi-select; the rooms free then - on every date of a series),
  the taken ones named under it, the Note; no title, client, engineer or guests.
- Read Step 2: the rooms picked (at least one), the title "<ROOMS> - MAINTENANCE", the booker's department, session type
  Maintenance.
- Change (Build Change, Read Change, To Move, After Move, Note Toggle, Build Change C): no "What's it for?" for a Maintenance
  booking, the Note only, every room in the Room list (+ Multiple rooms as a meeting's), the title follows the rooms.
Book Session v135 (on the v134 live download): Maintenance is a known type without Airtable (the type check, NEED_SESSION_TYPE
never asked); Internal, no client and no engineer asked; any room - Studio M and Studio E included; Graphite.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)


def sub_all(wf, a, b, expect=None, nodes=None):
    n = 0
    for nd in wf["nodes"]:
        if nodes and nd["name"] not in nodes:
            continue
        js = nd["parameters"].get("jsCode")
        if js and a in js:
            n += js.count(a)
            nd["parameters"]["jsCode"] = js.replace(a, b)
    assert n and (expect is None or n == expect), (n, expect, a[:100])
    return n


def sub1(wf, node, a, b):
    nd = next(x for x in wf["nodes"] if x["name"] == node)
    js = nd["parameters"]["jsCode"]
    assert js.count(a) == 1, (node, js.count(a), a[:100])
    nd["parameters"]["jsCode"] = js.replace(a, b)


# ================= Slack Interactions v89 =================
si = json.load(open(W("imported/slack-interactions-v88-imported.json")))
CH = ["Build Change", "Read Change", "To Move", "After Move", "Note Toggle", "Build Change C"]

# typeKind everywhere it is defined
sub_all(si, "if (/^(meeting|event)$/i.test(t)) return 'meeting';",
        "if (/^maintenance$/i.test(t)) return 'maint';   /* v89: Maintenance (IT) */ if (/^(meeting|event)$/i.test(t)) return 'meeting';")

# Build Step 1: under Bookings, never under Sessions; All day allowed
sub1(si, "Build Step 1", "const NOT_SESSION = ['Meeting', 'Event'];", "const NOT_SESSION = ['Meeting', 'Event', 'Maintenance'];   // v89")
sub1(si, "Build Step 1", "options: [opt('M booth', '__booth')].concat(['Meeting', 'Event'].filter(t => types.indexOf(t) !== -1).map(t => opt(t))) });",
     "options: [opt('M booth', '__booth')].concat(['Meeting', 'Event'].filter(t => types.indexOf(t) !== -1).map(t => opt(t)), [opt('Maintenance')]) });   // v89 (Howard, 2 Dec): Maintenance (IT) - not read from Airtable")
sub1(si, "Build Step 1", "(purposeOpt.value === '__booth' || purposeOpt.value === 'Event')", "(purposeOpt.value === '__booth' || purposeOpt.value === 'Event' || purposeOpt.value === 'Maintenance')")
sub1(si, "Check Signature", "if (g.ad && (p === '__booth' || p === 'Event')) return true;", "if (g.ad && (p === '__booth' || p === 'Event' || p === 'Maintenance')) return true;   // v89")
sub_all(si, "allDay = !!g.ad && (purpose === '__booth' || purpose === 'Event');", "allDay = !!g.ad && (purpose === '__booth' || purpose === 'Event' || purpose === 'Maintenance');", nodes=["Read Step 1"])
sub_all(si, "['__booth', 'Event'].indexOf(", "['__booth', 'Event', 'Maintenance'].indexOf(", nodes=["Read Step 1"])
sub_all(si, "const kind = purpose === '__booth' ? 'booth' : (purpose === 'Meeting' || purpose === 'Event') ? 'meeting'",
        "const kind = purpose === '__booth' ? 'booth' : /^maintenance$/i.test(purpose) ? 'maint' : (purpose === 'Meeting' || purpose === 'Event') ? 'meeting'", nodes=["Read Step 1"])
sub1(si, "Note Toggle", "else { if (pv === 'Event') blocks.splice(", "else { if (pv === 'Event' || pv === 'Maintenance') blocks.splice(")

# To Room Availability: no session type for Maintenance (every free room)
sub_all(si, "session_type: s.kind === 'booth' ? '' : s.purpose,", "session_type: (s.kind === 'booth' || s.kind === 'maint') ? '' : s.purpose,", nodes=["To Room Availability"])

# Build Step 2: Maintenance's own step 2
sub1(si, "Build Step 2", "if (ra.status !== 'OK') {\n  note = '⚠️ Couldn’t check the calendar. Go *Back* and try again.';",
     r"""// v89 (Howard, 2 Dec): Maintenance (IT) - every room; one "Choose a room" (the rooms free then, on every date of a series - no
// recommendations), the taken ones named under it, and the Note. Its title is the rooms ("STUDIO F - MAINTENANCE", Read Step 2).
if (s.kind === 'maint') {
  const _pre = (s.pre && typeof s.pre === 'object') ? s.pre : {};
  const _all = (data.rooms || []).map(r => String((r.fields || {})['Room Name'] || '').trim()).filter((n, i, a) => n && a.indexOf(n) === i);
  const _ok = RAS.length > 0 && RAS.every(x => x && x.status === 'OK');
  const _sets = RAS.map(x => new Set([].concat(x.free_rooms || [], x.free_priority || [], x.free_last_resort || [])));
  const _ord = n => /^Studio\s/i.test(n) ? 0 : /^M\d+$/i.test(n) ? 1 : 2;
  const _srt = (x, y) => _ord(x) - _ord(y) || x.localeCompare(y, 'en', { numeric: true });
  const _free = _ok ? _all.filter(n => _sets.every(st => st.has(n))).sort(_srt) : [];
  const _taken = _ok ? _all.filter(n => _free.indexOf(n) === -1).sort(_srt) : [];
  const _DSm = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const _sh = d => { const x = new Date(d + 'T12:00:00Z'); return _DSm[x.getUTCDay()] + ' ' + MON[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
  const _time = s.allDay ? 'All day' : fmtT(s.t0) + '–' + fmtT(s.t1);
  const bl = [ctx('*Step 2 of 2*'), { type: 'section', text: md(SER
    ? '🗓️ ' + [SER.dates.length + ' dates', _time, 'Maintenance'].map(x => '*' + x + '*').join('\n')
    : '🗓️ ' + [String(when).split(' · ')[0], _time, 'Maintenance'].map(x => '*' + x + '*').join('\n')) }];
  if (SER) bl.push(ctx(SER.dates.map(_sh).join(' · ')));
  if (!_ok) bl.push({ type: 'section', text: md('⚠️ Couldn’t check the calendar. Go *Back* and try again.') });
  else if (!_free.length) bl.push({ type: 'section', text: md('Every room is taken then. Go *Back* and try another time.') });
  else {
    const _picked = String(_pre.r || '').split(',').map(x => x.trim()).filter(x => _free.indexOf(x) !== -1);
    const _el = { type: 'multi_static_select', action_id: 'maint_rooms_pick', placeholder: { type: 'plain_text', text: 'Select rooms' }, options: _free.slice(0, 100).map(n => opt(n, n)) };
    if (_picked.length) _el.initial_options = _el.options.filter(o => _picked.indexOf(o.value) !== -1);
    bl.push(input('maint_rooms', 'Choose a room', _el));
    if (_taken.length) bl.push(ctx((SER ? 'Taken on at least one of the dates: ' : 'Taken then: ') + _taken.join(', ')));
    const _nEl = { type: 'plain_text_input', action_id: 'notes_in', multiline: true, placeholder: { type: 'plain_text', text: '⠀' } };
    const _nt = String(_pre.nt || '').trim().slice(0, 600); if (_nt) _nEl.initial_value = _nt;
    bl.push(input('notes', 'Note', _nEl, { optional: true }));
  }
  if (s.skip) { const g = Object.assign({}, _pre, { d: s.date, s: s.allDay ? '' : s.t0, e: s.allDay ? '' : s.t1, ad: s.allDay ? 1 : 0, p: s.purpose });
    Object.keys(g).forEach(k => { if (!g[k]) delete g[k]; }); let gv = JSON.stringify(g); if (gv.length > 1900) { delete g.nt; gv = JSON.stringify(g); }
    if (gv.length <= 1900) bl.splice(2, 0, { type: 'actions', block_id: 'step1_back', elements: [{ type: 'button', action_id: 'step1_back', value: gv,
      text: { type: 'plain_text', text: 'Change date or time' } }] }); }
  const _v = { type: 'modal', callback_id: 'book_step2', title: { type: 'plain_text', text: 'Book a room' }, close: { type: 'plain_text', text: 'Back' },
    private_metadata: JSON.stringify(Object.assign({}, __packS(s), { when, label: 'Maintenance' })), blocks: bl };
  if (_free.length) _v.submit = { type: 'plain_text', text: SER ? 'Check ' + SER.dates.length + ' dates' : 'Book' };
  return [{ json: { external_id: s.ext, view: _v } }];
}
if (ra.status !== 'OK') {
  note = '⚠️ Couldn’t check the calendar. Go *Back* and try again.';""")

# Read Step 2: the rooms picked, the title, the department
sub1(si, "Read Step 2", "const room = room0 === '__other' ? '' : room0;   // v22: \"Another room…\" with nothing picked",
     "// v89: Maintenance - the rooms picked under \"Choose a room\" (every room on the one booking)\n"
     "const __mr = s.kind === 'maint' ? (((v.maint_rooms || {}).maint_rooms_pick || {}).selected_options || []).map(o => o.value).filter((x, i, a) => x && a.indexOf(x) === i) : [];\n"
     "const room = s.kind === 'maint' ? (__mr[0] || '') : room0 === '__other' ? '' : room0;   // v22: \"Another room…\" with nothing picked")
sub1(si, "Read Step 2", "const roomsAll = [room].concat(", "const roomsAll = s.kind === 'maint' ? __mr : [room].concat(")
sub1(si, "Read Step 2", "if (s.kind === 'meeting' && !title) errors.title = 'Give the meeting a title.';",
     "if (s.kind === 'meeting' && !title) errors.title = 'Give the meeting a title.';\nif (s.kind === 'maint' && !__mr.length) errors.maint_rooms = 'Pick at least one room.';   // v89")
sub1(si, "Read Step 2", "if (s.kind === 'meeting') calTitle = room.toUpperCase() + ' - ' + cap1(title);",
     "if (s.kind === 'maint') calTitle = __mr.map(x => x.toUpperCase()).join(' + ') + ' - MAINTENANCE';   // v89 (Howard, 2 Dec): \"STUDIO F - MAINTENANCE\"\nelse if (s.kind === 'meeting') calTitle = room.toUpperCase() + ' - ' + cap1(title);")
sub1(si, "Read Step 2", "if (!dept && s.kind === 'meeting' && s.purpose !== 'Event') dept =",
     "if (!dept && ((s.kind === 'meeting' && s.purpose !== 'Event') || s.kind === 'maint')) dept =")

# Change: no type dropdown, the Note only, every room, the title follows the rooms
sub_all(si, "if (det && det.data && parseTitle(b).kind !== 'booth') { const grp",
        "if (det && det.data && parseTitle(b).kind !== 'booth' && typeKind(String(b.st || '')) !== 'maint') { const grp", nodes=CH)
sub_all(si, "if (K === 'meeting') return [inp('det_title',",
        "if (K === 'maint') return [notes];   /* v89: Maintenance - the Note only */ if (K === 'meeting') return [inp('det_title',", nodes=CH)
sub_all(si, "const same = (known ? rooms.all.filter(n => ", "const same = (known ? rooms.all.filter(n => typeKind(T0) === 'maint' || ", nodes=CH)
sub_all(si, ".filter(n => only ? n === only : roomAllowed(n, T0));", ".filter(n => only ? n === only : (typeKind(T0) === 'maint' || roomAllowed(n, T0)));", nodes=CH)
sub_all(si, "const meetC = kind(br) === 'common' || typeKind(T0) === 'meeting';", "const meetC = kind(br) === 'common' || typeKind(T0) === 'meeting' || typeKind(T0) === 'maint';", nodes=CH)
sub_all(si, "  const K = typeKind(d.st || '') || O.kind;\n  if (K === 'booth' || O.kind === 'booth') {",
        "  const K = typeKind(d.st || '') || O.kind;\n"
        "  if (typeKind(d.st || b.st || '') === 'maint')   // v89: \"STUDIO F - MAINTENANCE\" - the rooms, as they are now\n"
        "    return String(room || b.r || '').split(',').map(x => x.trim()).filter(Boolean).map(x => x.toUpperCase()).join(' + ') + ' - MAINTENANCE';\n"
        "  if (K === 'booth' || O.kind === 'booth') {")
sub_all(si, "(O.kind === 'meeting' || O.kind === 'booth') && roomChanged ? n.r : null",
        "(O.kind === 'meeting' || O.kind === 'booth' || typeKind(String((d || {}).st || b.st || '')) === 'maint') && roomChanged ? n.r : null")

si["name"] = "Jessie — Slack Interactions — v89 (maintenance)"
json.dump(si, open(W("slack-interactions-v89.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v89.json", len(si["nodes"]))

# ================= Book Session v135 =================
bs = json.load(open(W("imported/book-session-v134-imported.json")))
CC = ["Check Conflicts"]
sub1(bs, "Check Conflicts", "  const _types = (_RT.types || []).map(t => String(t.type || '').trim()).filter(Boolean);",
     "  const _types = (_RT.types || []).map(t => String(t.type || '').trim()).filter(Boolean);\n"
     "  if (_types.length && !_types.some(t => /^maintenance$/i.test(t))) _types.push('Maintenance');   // v135 (Howard, 2 Dec): Maintenance (IT), not in Airtable yet")
sub1(bs, "Check Conflicts", "const _EXACT = new Set(['meeting', 'event']);", "const _EXACT = new Set(['meeting', 'event', 'maintenance']);")
sub_all(bs, "&& !/^(meeting|event)$/i.test(_st)", "&& !/^(meeting|event|maintenance)$/i.test(_st)", expect=2, nodes=CC)   # no client / engineer asked
sub_all(bs, "meeting: /^(meeting|event)$/i.test(String(REQ.session_type || '').trim())", "meeting: /^(meeting|event|maintenance)$/i.test(String(REQ.session_type || '').trim())", expect=2, nodes=CC)   # Internal
sub1(bs, "Check Conflicts", "  if (!/^van recording$/i.test(_st) && _lc.indexOf('studio m') !== -1)",
     "  if (!/^(?:van recording|maintenance)$/i.test(_st) && _lc.indexOf('studio m') !== -1)   // v135: Maintenance - any room")
sub1(bs, "Check Conflicts", "  if (!/^(?:post processing|multimedia post)$/i.test(_st) && _lc[0] === 'studio e')",
     "  if (!/^(?:post processing|multimedia post|maintenance)$/i.test(_st) && _lc[0] === 'studio e')")
sub1(bs, "Check Conflicts", "  if (/celeb/.test(t)) return '11';", "  if (t === 'maintenance') return '8';   // v135: Maintenance - Graphite\n  if (/celeb/.test(t)) return '11';")
sub1(bs, "Check Conflicts", "|qc|meeting|event)$/.test(_p);", "|qc|meeting|event|maintenance)$/.test(_p);")
sub1(bs, "Client Cache", "/^(localization|qc|post processing|multimedia post|meeting|event)\\b/i.test(_st)", "/^(localization|qc|post processing|multimedia post|meeting|event|maintenance)\\b/i.test(_st)")
bs["name"] = "Jessie — Book Session — v135 (maintenance)"
json.dump(bs, open(W("book-session-v135.json"), "w"), indent=2, ensure_ascii=False)
print("wrote book-session-v135.json", len(bs["nodes"]))
