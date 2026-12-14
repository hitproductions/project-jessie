#!/usr/bin/env python3
"""The booker on their own meeting (Howard, 14 Dec, PENDING 177): "build it for meetings and events".

A meeting's / an event's booker is added to the event as a guest, already Attending - so it is on their own Google Calendar
and phone (with the Meet link) once GCal access to KDC Bookings closes, and guests see who is running it. Not for studio
sessions, M booths or Maintenance. With no other guests nobody is emailed (sendUpdates=none); the booker is never asked to
RSVP, never shown in the Guests field, never taken off by a guest edit, and never told twice.

  Book Session v141 -> v142     every meeting / event made by the HTTP create (the Google Calendar node cannot set an
                                answer); the booker (ref: -> Bookers Email) added Attending, or marked Attending when typed
  Slack Interactions v110 -> v111   the staff list sent to Book Session / Book Series carries Slack ids and emails; every
                                booking knows its owner (o) and the Change form leaves the owner out of Guests
  Move Booking v60 -> v61       the booker kept on a guest edit, stays Attending on a new time, not in the guests told or
                                in guest_emails
  Cancel Booking v42 -> v43     the booker not told twice (their own notice only)
Builds on the imported downloads.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)


def node(d, name):
    return next(x for x in d['nodes'] if x['name'] == name)


def sub(d, name, old, new, count=1, key='jsCode'):
    n = node(d, name); c = n['parameters'][key]
    k = c.count(old)
    if k != count: raise SystemExit('%s: anchor found %d times (want %d): %s' % (name, k, count, old[:140]))
    n['parameters'][key] = c.replace(old, new)


def retitle(d, label):
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label


def save(d, f):
    names = [x['name'] for x in d['nodes']]
    if len(names) != len(set(names)): raise SystemExit('duplicate node names in ' + f)
    json.dump(d, open(W(f), 'w'), indent=2, ensure_ascii=False)
    print('wrote', f, len(d['nodes']), 'nodes')


# ---------------------------------------------------------------- Book Session v142
bs = json.load(open(W('imported/book-session-v141-imported.json')))
ifn = node(bs, 'Studio M?')
cond = ifn['parameters']['conditions']['conditions'][0]
old = " || /^(1|true|yes)$/i.test(String($('When Executed by Another Workflow').first().json.meet || '')) }}"
if cond['leftValue'].count(old) != 1: raise SystemExit('Studio M? condition')
cond['leftValue'] = cond['leftValue'].replace(old, " || /^(1|true|yes)$/i.test(String($('When Executed by Another Workflow').first().json.meet || '')) || /^(meeting|event)$/i.test(String($('When Executed by Another Workflow').first().json.session_type || '').trim()) }}")
sub(bs, 'Studio M Event', "// v141: a Google Meet (conferenceDataVersion=1 on the create)",
    "// v142 (Howard, 14 Dec): a meeting's / an event's booker on it as a guest, Attending - on their own calendar with the Meet link,\n"
    "// and named to the guests; their Bookers Email from the ref: (a booker who typed themselves as a guest: that one, marked Attending)\n"
    "if (/^(meeting|event)$/i.test(String(T.session_type || '').trim())) { try {\n"
    "  const _ref = (full.match(/ref:\\s*([A-Za-z0-9]+)/) || [])[1] || '';\n"
    "  const _B = $('All Bookers').all().map(i => (i.json && (i.json.fields || i.json)) || {});\n"
    "  const _f = _ref ? _B.find(f => String(f['Slack User ID'] || '').split(/[\\s,]+/).indexOf(_ref) !== -1) : null;\n"
    "  const _em = _f ? [_f.Email, _f['Alt email']].map(x => String(x || '').trim().toLowerCase()).filter(x => /^[^\\s@,;<>()\"']+@[^\\s@,;<>()\"']+\\.[a-z]{2,}$/.test(x)) : [];\n"
    "  if (_em.length) { const _hit = body.attendees.find(a => _em.indexOf(String(a.email || '').toLowerCase()) !== -1);\n"
    "    if (_hit) _hit.responseStatus = 'accepted'; else body.attendees.push({ email: _em[0], responseStatus: 'accepted' }); }\n"
    "} catch (e) {} }\n"
    "// v141: a Google Meet (conferenceDataVersion=1 on the create)")
retitle(bs, 'v142 (booker on their meeting)')
save(bs, 'book-session-v142.json')

# ---------------------------------------------------------------- Slack Interactions v111
si = json.load(open(W('imported/slack-interactions-v110-imported.json')))
for nm in ['Read Step 2', 'To Book Series']:
    sub(si, nm, "Department: f.Department || [], 'Default Type': f['Default Type'] || [] }));",
        "Department: f.Department || [], 'Default Type': f['Default Type'] || [],\n"
        "  'Slack User ID': f['Slack User ID'] || '', Email: f.Email || '', 'Alt email': f['Alt email'] || '' }));   // v111: Book Session adds a meeting's booker by email")
NODES14 = ['After Book', 'Booked Notices', 'Series Notices', 'My Window', 'Render My Bookings', 'After Cancel', 'Build Change', 'Read Change',
           'To Move', 'After Move', 'Fix Message', 'Change Notices', 'Note Toggle', 'Build Change C']
for nm in NODES14:
    sub(si, nm, "conferenceData.conferenceId)) ? 1 : 0, g: ", "conferenceData.conferenceId)) ? 1 : 0, o: (String(__jd(e) || '').match(/ref:\\s*([A-Za-z0-9]+)/) || [])[1] || '', g: ", count=2)
    sub(si, nm, "if (b.mt === 0 || b.mt === 1) v.mt = b.mt;   // v108: has a Google Meet",
        "if (b.mt === 0 || b.mt === 1) v.mt = b.mt;   // v108: has a Google Meet\n  if (b.o && /^[A-Za-z0-9]{1,20}$/.test(String(b.o))) v.o = String(b.o);   // v111: whose booking (left out of Guests on Change)")
sub(si, 'After Book', "g: (R.s && R.s.kind === 'meeting') ? String(R.guests || '') : undefined,   // v109: who is invited",
    "g: (R.s && R.s.kind === 'meeting') ? String(R.guests || '') : undefined,   // v109: who is invited\n  o: String((R.s && R.s.requester) || ''),   // v111")
sub(si, 'After Move', "st: String((R.d && R.d.st) || b.st || '') };", "st: String((R.d && R.d.st) || b.st || ''), o: b.o };   // v111: o")
OWN = ("    // v111: the booking's owner is on it as a guest (Book Session v142) - not shown here, never taken off (Move v61)\n"
       "    const _ownE = b.o ? _bk.filter(f => String(f['Slack User ID'] || '').split(/[\\s,]+/).indexOf(String(b.o)) !== -1).reduce((a, f) => a.concat(_emOf(f)), []) : [];\n")
for nm in ['Build Change', 'Read Change', 'To Move', 'After Move', 'Note Toggle', 'Build Change C']:
    sub(si, nm, "    let _gu = [], _ge = '';\n", OWN + "    let _gu = [], _ge = '';\n")
    sub(si, nm, "    else if (_known) { const _ty = [];\n      for (const e of String(b.g || '').split(',').map(x => x.trim()).filter(Boolean)) { const f = _bk.find(",
        "    else if (_known) { const _ty = [];\n      for (const e of String(b.g || '').split(',').map(x => x.trim()).filter(Boolean).filter(x => _ownE.indexOf(x.toLowerCase()) === -1)) { const f = _bk.find(")
sub(si, 'Read Change', "const _known = typeof b.g === 'string', _was = _known ? String(b.g || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean) : [];",
    "const _ownE = b.o ? _bk.filter(f => String(f['Slack User ID'] || '').split(/[\\s,]+/).indexOf(String(b.o)) !== -1).reduce((a, f) => a.concat(_emOf(f)), []) : [];   // v111: the owner\n"
    "  const _known = typeof b.g === 'string', _was = _known ? String(b.g || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean).filter(x => _ownE.indexOf(x) === -1) : [];")
sub(si, 'Read Change', "  if (noEm.length) errors.det_guests = 'No",
    "  for (let k = out.length - 1; k >= 0; k--) if (_ownE.indexOf(out[k]) !== -1) out.splice(k, 1);   // v111: the owner stays on it whatever the form says\n"
    "  if (noEm.length) errors.det_guests = 'No")
retitle(si, 'v111 (booker on their meeting)')
save(si, 'slack-interactions-v111.json')

# ---------------------------------------------------------------- Move Booking v61
mv = json.load(open(W('imported/move-booking-v60-imported.json')))
sub(mv, 'Resolve Booking', "const _Pe = (_P && _P.e) || {}, _Pi = (_P && _P.i) || {};",
    "const _Pe = (_P && _P.e) || {}, _Pi = (_P && _P.i) || {};\n"
    "// v61 (Howard, 14 Dec): the booker is on their meeting as a guest (Book Session v142) - their emails, from the ref:\n"
    "const __bkE = ref && ref[1] ? Object.keys(_Pe).filter(k => _Pe[k] && String(_Pe[k][0]) === ref[1]).map(k => k.toLowerCase()) : [];")
sub(mv, 'Resolve Booking', "__timeChanged ? { responseStatus: 'needsAction' } : (a.responseStatus ? { responseStatus: a.responseStatus } : {}))));",
    "(__timeChanged && __bkE.indexOf(String(a.email).toLowerCase()) === -1) ? { responseStatus: 'needsAction' } : (a.responseStatus ? { responseStatus: a.responseStatus } : {}))));   // v61: the booker stays Attending")
sub(mv, 'Resolve Booking', "  __want = __want.concat(__ce.filter(e => __org.indexOf(e) !== -1)).filter((e, i, a) => a.indexOf(e) === i);",
    "  __want = __want.concat(__ce.filter(e => __org.indexOf(e) !== -1 || __bkE.indexOf(e) !== -1)).filter((e, i, a) => a.indexOf(e) === i);   // v61: nor the booker")
sub(mv, 'Resolve Booking', "const __guests = (ev.attendees || []).filter(a => a && a.email && !__isRoomA(a) && !a.self && !a.organizer).map(a => {",
    "const __guests = (ev.attendees || []).filter(a => a && a.email && !__isRoomA(a) && !a.self && !a.organizer && __bkE.indexOf(String(a.email).trim().toLowerCase()) === -1).map(a => {   // v61: not the booker")
sub(mv, 'Resolve Booking', "guests_added: __gNew, guests_removed: __gOff,", "guests_added: __gNew, guests_removed: __gOff, booker_emails: __bkE,   // v61")
sub(mv, 'Return Moved', "!/@resource\\.calendar\\.google\\.com$/i.test(String(a.email))).map(a => String(a.email).toLowerCase()),   // v59",
    "!/@resource\\.calendar\\.google\\.com$/i.test(String(a.email))).map(a => String(a.email).toLowerCase()).filter(e => [].concat(R.booker_emails || []).indexOf(e) === -1),   // v59; v61: not the booker")
retitle(mv, 'v61 (booker on their meeting)')
save(mv, 'move-booking-v61.json')

# ---------------------------------------------------------------- Cancel Booking v43
cx = json.load(open(W('imported/cancel-booking-v42-imported.json')))
sub(cx, 'Check Ownership', "const __guests = (ev.attendees || []).filter(a => a && a.email && !__isRoomA(a) && !a.self && !a.organizer).map(a => {",
    "const __bkE = ref && ref[1] ? Object.keys(_Pe).filter(k => _Pe[k] && String(_Pe[k][0]) === ref[1]).map(k => k.toLowerCase()) : [];   // v43: the booker, on their meeting as a guest (Book Session v142)\n"
    "const __guests = (ev.attendees || []).filter(a => a && a.email && !__isRoomA(a) && !a.self && !a.organizer && __bkE.indexOf(String(a.email).trim().toLowerCase()) === -1).map(a => {   // v43: told once, as the booker")
retitle(cx, 'v43 (booker on their meeting)')
save(cx, 'cancel-booking-v43.json')
