#!/usr/bin/env python3
"""RSVP + Google Meet round (14 Dec 2026, PENDING 177) - GCal access is closing, so meetings and events booked through
Jessie get what guests and bookers used GCal for:

  * "Create Google Meet" tick box above the Note on Meeting / Event forms (Book a room step 2, and the Change form's
    details - tick to add, untick to remove). The Meet link is on the Booked / Changed cards, the guests' messages and
    My bookings.
  * RSVP buttons (Attending / Not attending / Maybe) on the guests' Slack message; the answer is written to the guest's
    response on the event (Google's own RSVP), read back, and the message says what was saved. No DM to the booker.
  * Guests (in Bookers) are told when the meeting / event is changed or cancelled; a new date or time asks their RSVP
    again (their response goes back to "not answered", as Google does), anything else keeps it.

Builds on the imported downloads:
  Book Session v140 -> v141   meet input; a Meet booking goes through the HTTP create (Studio M's path) with
                              conferenceData; Verify returns hangout_link
  Book Series  v13  -> v14    meet passed per date and kept in the saved series; booked event ids + Meet links returned
  Move Booking v57  -> v58    the Meet kept / added / removed; guests' RSVP kept unless the date or time changed; guests
                              told (RSVP buttons on a new date or time); hangout_link returned
  Cancel       v41  -> v42    guests told
  Slack Interactions v107 -> v108   the tick boxes, Meet lines, RSVP buttons and the RSVP handler (route 19)
"""
import copy, json, os, re, uuid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
L = lambda p: json.load(open(W(p)))


def node(d, name):
    return next(x for x in d['nodes'] if x['name'] == name)


def sub(d, name, old, new, count=1, key='jsCode'):
    n = node(d, name); c = n['parameters'][key]
    k = c.count(old)
    if k != count: raise SystemExit('%s: anchor found %d times (want %d): %s' % (name, k, count, old[:120]))
    n['parameters'][key] = c.replace(old, new)


def retitle(d, label):
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label


def add_input(d, name):
    t = next(x for x in d['nodes'] if x['type'].endswith('executeWorkflowTrigger'))
    vals = t['parameters']['workflowInputs']['values']
    if any(v.get('name') == name for v in vals): raise SystemExit('input exists: ' + name)
    vals.append({'name': name})


def save(d, f):
    json.dump(d, open(W(f), 'w'), indent=2, ensure_ascii=False)
    print('wrote', f, len(d['nodes']), 'nodes')


MEET_ON = "/^(1|true|yes)$/i.test(String($('When Executed by Another Workflow').first().json.meet || ''))"
MEET_RE = r"/^https:\/\/meet\.google\.com\/[A-Za-z0-9_-]+(?:\?[^\s|<>]*)?$/"

# ---------------------------------------------------------------- Book Session v141
bs = L('imported/book-session-v140-imported.json')
add_input(bs, 'meet')
n = node(bs, 'Studio M?'); cond = n['parameters']['conditions']['conditions'][0]
old = "=== 'studio m') }}"
if cond['leftValue'].count(old) != 1: raise SystemExit('Studio M? anchor')
cond['leftValue'] = cond['leftValue'].replace(old, "=== 'studio m') || " + MEET_ON + " }}")
n['notes'] = 'v141: also a booking with a Google Meet - the HTTP create can ask Google for one (conferenceData).'
sub(bs, 'Studio M Event', "const hide = !!by && !/\\n/.test(full)",
    "// v141 (PENDING 177): a booking with a Google Meet comes here too (the Google Calendar node cannot add one) - only a\n"
    "// Studio M booking hides Jessie's line\n"
    "const isM = String(T.rooms || '').split(/,|\\band\\b|&|\\+/i).some(r => r.trim().toLowerCase() === 'studio m');\n"
    "const hide = isM && !!by && !/\\n/.test(full)")
sub(bs, 'Studio M Event', "return [{ json: { body, send:",
    "// v141: a Google Meet (conferenceDataVersion=1 on the create)\n"
    "if (/^(1|true|yes)$/i.test(String(T.meet || ''))) body.conferenceData = { createRequest: { requestId: 'jessie-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),\n"
    "  conferenceSolutionKey: { type: 'hangoutsMeet' } } };\n"
    "return [{ json: { body, send:")
sub(bs, 'Create Event M', "/events?sendUpdates={{ $json.send }}", "/events?sendUpdates={{ $json.send }}&conferenceDataVersion=1", key='url')
sub(bs, 'Verify', "return [{ json: { status:'CREATED', event_id: ev.id, title: ev.summary, html_link,",
    "// v141 (PENDING 177): the Google Meet link, for the Booked card and the guests' message\n"
    "const hangout_link = (function () { const h = String(ev.hangoutLink || '') || String(((((ev.conferenceData || {}).entryPoints) || []).find(p => p && p.entryPointType === 'video') || {}).uri || '');\n"
    "  return " + MEET_RE + ".test(h) ? h : ''; })();\n"
    "return [{ json: { status:'CREATED', event_id: ev.id, title: ev.summary, html_link, hangout_link,")
retitle(bs, 'v141 (Google Meet)')
save(bs, 'book-session-v141.json')

# ---------------------------------------------------------------- Book Series v14
bser = L('imported/book-series-v13-imported.json')
add_input(bser, 'meet')
sub(bser, 'Expand Dates', "guests: REQ.guests || '',   // v13: meeting / event guests",
    "guests: REQ.guests || '',   // v13: meeting / event guests\n    meet: REQ.meet || '',   // v14 (PENDING 177): a Google Meet on each date")
sub(bser, 'Aggregate', "guests: String(REQ0.guests || ''),   // v13: guests",
    "guests: String(REQ0.guests || ''),   // v13: guests\n    meet: String(REQ0.meet || ''),   // v14: a Google Meet")
sub(bser, 'Aggregate', "const booked = [], skipped = [], notConf = [], failed = [];",
    "const booked = [], skipped = [], notConf = [], failed = [], bookedIds = [], meetLinks = [];   // v14: the events, for the guests' RSVP")
sub(bser, 'Aggregate', "  if (r.status === 'CREATED') booked.push(date);",
    "  if (r.status === 'CREATED') { booked.push(date); if (r.event_id) bookedIds.push(String(r.event_id)); meetLinks.push(String(r.hangout_link || '')); }")
sub(bser, 'Aggregate', "return [{ json: { status: status, booked: booked, skipped: skipped, failed: failed, human: human } }];",
    "return [{ json: { status: status, booked: booked, skipped: skipped, failed: failed, human: human, event_ids: bookedIds, meet_links: meetLinks } }];")
retitle(bser, 'v14 (Google Meet)')
save(bser, 'book-series-v14.json')

# ---------------------------------------------------------------- Move Booking v58
mv = L('imported/move-booking-v57-imported.json')
GUESTS_JS = r'''
// v58 / Cancel v42 (PENDING 177): the meeting's / event's guests who are in Bookers (people: email -> [Slack id, name]) - told
// when it is changed or cancelled (GCal access is closing)
const __isRoomA = a => !!a && (a.resource === true || /@resource\.calendar\.google\.com$/i.test(String(a.email || '')));
const __guests = (ev.attendees || []).filter(a => a && a.email && !__isRoomA(a) && !a.self && !a.organizer).map(a => {
  const k = String(a.email).trim().toLowerCase(), p = _Pe[k]; return p && p[0] ? { id: String(p[0]), name: String(p[1] || ''), email: k } : null; })
  .filter((g, i, a) => g && a.findIndex(x => x && x.id === g.id) === i);
const __stp = String((String(__jd(ev) || '').match(/\nSType:\s*([^\n]+)/) || [])[1] || '').trim();
const __what = /^event$/i.test(__stp) ? 'an event' : 'a meeting';
'''
TIME_JS = r'''// v58 (PENDING 177): a new date or time asks the guests' RSVP again (their response back to "not answered", as Google does);
// anything else (room, title, note) keeps what they answered
const __ms = v => { v = String(v || ''); return Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v + 'T00:00:00+08:00' : v); };
const __timeChanged = !(Math.abs(__ms((ev.start || {}).dateTime || (ev.start || {}).date) - __ms(REQ.new_start_iso)) <= 60000
  && Math.abs(__ms((ev.end || {}).dateTime || (ev.end || {}).date) - __ms(REQ.new_end_iso)) <= 60000);
outAttendees = outAttendees.concat((ev.attendees || []).filter(a => a && a.email && !isRoom(a) && !a.self)
  .map(a => Object.assign({ email: a.email }, a.optional ? { optional: true } : {}, __timeChanged ? { responseStatus: 'needsAction' } : (a.responseStatus ? { responseStatus: a.responseStatus } : {}))));'''
sub(mv, 'Resolve Booking', """outAttendees = outAttendees.concat((ev.attendees || []).filter(a => a && a.email && !isRoom(a) && !a.self)
  .map(a => Object.assign({ email: a.email }, a.optional ? { optional: true } : {})));""", TIME_JS)
CONF_JS = r'''// v58 (PENDING 177): the Google Meet - kept (a new event copies the old one's Meet; one changed in place keeps it), added (the
// Change form ticked Create Google Meet) or taken off (unticked). conf: absent = leave it alone, null = take it off
let __nd58 = {}; try { __nd58 = JSON.parse(String(REQ.new_details || '') || '{}') || {}; } catch (e) { __nd58 = {}; }
const __hadMeet = !!(ev.hangoutLink || (ev.conferenceData && ev.conferenceData.conferenceId));
const __mt = __nd58.Meet == null ? '' : String(__nd58.Meet);
let __conf;
if (__mt === '1' && !__hadMeet) __conf = { createRequest: { requestId: 'jessie-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), conferenceSolutionKey: { type: 'hangoutsMeet' } } };
else if (__mt === '0' && __hadMeet) __conf = __inPlace ? null : undefined;
else if (__hadMeet && !__inPlace && ev.conferenceData) { const c = ev.conferenceData; __conf = { conferenceId: c.conferenceId, conferenceSolution: c.conferenceSolution, entryPoints: c.entryPoints }; }
'''
sub(mv, 'Resolve Booking', "return [{ json: { verdict:'CLEAR', matched_on: how, original_id: ev.id, in_place: __inPlace,",
    GUESTS_JS + CONF_JS + "return [{ json: { verdict:'CLEAR', matched_on: how, original_id: ev.id, in_place: __inPlace,")
sub(mv, 'Resolve Booking', "  notify, bookerRef, bookerName, engInitials, engFilter, roomNote,",
    "  notify: notify || __guests.some(g => g.id !== me), guests: __guests, what: __what, time_changed: __timeChanged, had_meet: __hadMeet,   // v58\n"
    "  ...(__conf === undefined ? {} : { conf: __conf }),\n"
    "  bookerRef, bookerName, engInitials, engFilter, roomNote,")
sub(mv, 'Create Replacement', "}}?sendUpdates=all", "}}?sendUpdates=all&conferenceDataVersion=1", key='url')
sub(mv, 'Create Replacement', "colorId: ($('Resolve Booking').first().json.color_id || undefined) }) }}",
    "colorId: ($('Resolve Booking').first().json.color_id || undefined), conferenceData: ('conf' in $('Resolve Booking').first().json ? $('Resolve Booking').first().json.conf : undefined) }) }}",
    key='jsonBody')
RECIP_G = r'''// v58 (PENDING 177): the guests (in Bookers) - the booking as it is now, its Google Meet, and on a new date or time the RSVP
// buttons again (Slack Interactions v108 saves the answer on the event)
let _nid = '', _ml = '';
try { const _cr = $('Create Replacement').first().json || {}; _nid = String(_cr.id || ''); const h = String(_cr.hangoutLink || ''); if (/^https:\/\/meet\.google\.com\/[A-Za-z0-9_-]+/.test(h)) _ml = h; } catch (e) {}
const _rsvp = (id, email) => { const v = JSON.stringify({ i: [_nid], e: email, u: id }); if (!_nid || !email || v.length > 1950) return [];
  const b = (aid, t) => ({ type: 'button', action_id: aid, value: v, text: { type: 'plain_text', text: t } });
  return [{ type: 'section', block_id: 'rsvp_q', text: { type: 'mrkdwn', text: '*RSVP:* _The date or time changed – please answer again._' } },
    { type: 'actions', block_id: 'rsvp', elements: [b('rsvp_yes', 'Attending'), b('rsvp_no', 'Not attending'), b('rsvp_maybe', 'Maybe')] }]; };
for (const g of [].concat(co.guests || [])) {
  if (!g || !g.id || g.id === actorId || told.has(g.id)) continue; told.add(g.id);
  const to = route(g.id, true), body = (co.what === 'an event' ? 'An event' : 'A meeting') + ' you’re invited to was ' + VERB + ' by ' + actor + ':';
  const blocks = [{ type: 'section', text: { type: 'mrkdwn', text: (card(body) + (_ml ? '\n*Google Meet:* <' + _ml + '|Join>' : '')).slice(0, 2900) } }]
    .concat(co.time_changed ? _rsvp(g.id, g.email) : []).concat([BUTTONS])
    .concat(to !== g.id ? [{ type: 'context', elements: [{ type: 'mrkdwn', text: '_Test: this is for ' + (g.name || g.id) + ' (' + g.id + ')._' }] }] : []);
  out.push({ to, text: body + ' ' + title, blocks });
}
if (!out.length) return [{ json: { to: '', text: '', skip: true } }];'''
sub(mv, 'Build Recipients', "if (!out.length) return [{ json: { to: '', text: '', skip: true } }];", RECIP_G)
sub(mv, 'Return Moved', "  from: R.old_start, to: R.new_start,",
    "  from: R.old_start, to: R.new_start, hangout_link: (h => /^https:\\/\\/meet\\.google\\.com\\/[A-Za-z0-9_-]+/.test(h) ? h : '')(String(created.hangoutLink || '')),   // v58")
retitle(mv, 'v58 (Google Meet, guests told)')
save(mv, 'move-booking-v58.json')

# ---------------------------------------------------------------- Cancel v42
cx = L('imported/cancel-booking-v41-imported.json')
sub(cx, 'Check Ownership', "return [{ json: { verdict:'CLEAR', event_id: ev.id, title, matched_on: how,",
    GUESTS_JS + "return [{ json: { verdict:'CLEAR', event_id: ev.id, title, matched_on: how,")
sub(cx, 'Check Ownership', "  notify, bookerRef, bookerName, engInitials, engFilter,",
    "  notify: notify || __guests.some(g => g.id !== me), guests: __guests, what: __what,   // v42 (PENDING 177): the guests told\n"
    "  bookerRef, bookerName, engInitials, engFilter,")
sub(cx, 'Build Recipients', "if (!out.length) return [{ json: { to: '', text: '', skip: true } }];",
    "// v42 (PENDING 177): the guests (in Bookers) - GCal access is closing, so Jessie tells them too (Google's email still goes)\n"
    "for (const g of [].concat(co.guests || [])) if (g && g.id) push(g.id, g.name || 'a guest', (co.what === 'an event' ? 'An event' : 'A meeting') + ' you were invited to was cancelled by ' + actor + ':');\n"
    "if (!out.length) return [{ json: { to: '', text: '', skip: true } }];")
retitle(cx, 'v42 (guests told)')
save(cx, 'cancel-booking-v42.json')

# ---------------------------------------------------------------- Slack Interactions v108
si = L('imported/slack-interactions-v107-imported.json')
HELPER = "return { id: e.id, d: a.d, s: a.hm, e: b.hm, r: evRoom(e), t: e.summary || '(no title)', st: evType(e), nt: evNote(e) };"
HELPER_AD = "return { id: e.id, d: String((e.start && e.start.date) || ''), s: '', e: '', r: evRoom(e), t: e.summary || '(no title)', st: evType(e), nt: evNote(e) };"
BKV = "function bkValue(b) { const v = { id: b.id, d: b.d, s: b.s || '', e: b.e || '', r: b.r || '', t: String(b.t || '').slice(0, 150), st: b.st || '' };"
for nm in ['After Book', 'Booked Notices', 'Series Notices', 'My Window', 'Render My Bookings', 'After Cancel', 'Build Change', 'Read Change',
           'To Move', 'After Move', 'Fix Message', 'Change Notices', 'Note Toggle', 'Build Change C']:
    # v108: has a Google Meet (mt) - for the Change form's tick box; My bookings also keeps the link (ml) for its cards
    _mt = "nt: evNote(e), mt: (e.hangoutLink || (e.conferenceData && e.conferenceData.conferenceId)) ? 1 : 0" + (", ml: String(e.hangoutLink || '')" if nm == 'Render My Bookings' else '') + " };"
    sub(si, nm, HELPER, HELPER.replace("nt: evNote(e) };", _mt))   # timed
    sub(si, nm, HELPER_AD, HELPER_AD.replace("nt: evNote(e) };", _mt))   # all day
    sub(si, nm, BKV, BKV + " if (b.mt === 0 || b.mt === 1) v.mt = b.mt;   // v108: has a Google Meet")
# My bookings: the Meet link on each booking's card
sub(si, 'Render My Bookings', "(roomHold(b.r) ? '\\n*Holding room:* ' + roomHold(b.r) : '') + noteLine(b.nt); }",
    "(roomHold(b.r) ? '\\n*Holding room:* ' + roomHold(b.r) : '') + noteLine(b.nt)\n"
    "  + (" + MEET_RE + ".test(String(b.ml || '')) ? '\\n*Google Meet:* <' + b.ml + '|Join>' : ''); }   // v108 (PENDING 177): the Meet link")

# Book a room step 2 (Meeting / Event): Create Google Meet, above the Note
sub(si, 'Build Step 2', """'For guests outside Hit. They get the GCal invite. Separate emails with commas.'   /* v84 (Howard) */ } }));
    blocks.push(notes);""",
    """'For guests outside Hit. They get the GCal invite. Separate emails with commas.'   /* v84 (Howard) */ } }));
    // v108 (Howard, 14 Dec, PENDING 177): a Google Meet link on the booking - a tick box above the Note
    const _mtO = [{ text: { type: 'plain_text', text: 'Create Google Meet' }, value: 'meet' }];
    blocks.push(input('meet', 'Video call', Object.assign({ type: 'checkboxes', action_id: 'meet_pick', options: _mtO }, String(pre.mt || '') === '1' ? { initial_options: _mtO } : {}), { optional: true }));
    blocks.push(notes);""")
sub(si, 'Read Step 2', "request_ok: !!askK, guests: guestEmails.join(',')",
    "request_ok: !!askK, guests: guestEmails.join(','),\n"
    "  meet: (((v.meet || {}).meet_pick || {}).selected_options || []).length ? '1' : ''   // v108 (PENDING 177): Create Google Meet")
sub(si, 'Read Step 2', "ge: guestTyped.slice(0, 500) }",
    "ge: guestTyped.slice(0, 500), mt: (((v.meet || {}).meet_pick || {}).selected_options || []).length ? '1' : '' }")
sub(si, 'To Prepare Series', "guests: T.guests || '',   // v83", "guests: T.guests || '', meet: T.meet || '',   // v83; v108: a Google Meet")

# The Booked card: the Meet line; the bk carries mt
sub(si, 'After Book', "  + (R.guestNames ? '\\n*Guests:* ' + R.guestNames : '')   // v83",
    "  + (R.guestNames ? '\\n*Guests:* ' + R.guestNames : '')   // v83\n"
    "  + (" + MEET_RE + ".test(String(r.hangout_link || '')) ? '\\n*Google Meet:* <' + r.hangout_link + '|Join>'\n"
    "     : /^(1|true)$/i.test(String((A.book || {}).meet || '')) ? '\\n*Google Meet:* the link will be in My bookings' : '')   // v108 (PENDING 177)")
sub(si, 'After Book', "  nt: evNote({ description: (A.book || {}).description }) };   // v107",
    "  nt: evNote({ description: (A.book || {}).description }),\n"
    "  mt: (String(r.hangout_link || '') || /^(1|true)$/i.test(String((A.book || {}).meet || ''))) ? 1 : 0 };   // v108: has a Google Meet   // v107")

# RSVP buttons on the guests' messages (Booked Notices: this booking; Series Notices: every date booked)
RSVP_FN = r'''
// v108 (Howard, 14 Dec, PENDING 177): RSVP buttons under a guest's message - Slack Interactions saves the answer on the event(s)
function __rsvp(ids, email, uid, said) { ids = [].concat(ids || []).filter(Boolean); const v = JSON.stringify({ i: ids, e: email, u: uid });
  if (!ids.length || !email || v.length > 1950) return [];
  const b = (aid, t) => ({ type: 'button', action_id: aid, value: v, text: { type: 'plain_text', text: t } });
  return [{ type: 'section', block_id: 'rsvp_q', text: { type: 'mrkdwn', text: '*RSVP:*' + (said || '') } },
    { type: 'actions', block_id: 'rsvp', elements: [b('rsvp_yes', 'Attending'), b('rsvp_no', 'Not attending'), b('rsvp_maybe', 'Maybe')] }]; }
function __emailOf(data, id, list) { const L = String(list || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  const f = ((data && data.bookers) || []).map(x => x.fields || {}).find(f => String(f['Slack User ID'] || '').split(/[\s,]+/).indexOf(id) !== -1) || {};
  return [f.Email, f['Alt email']].map(x => String(x || '').trim().toLowerCase()).find(x => x && L.indexOf(x) !== -1) || ''; }
'''
NOT_ELSE = ": [{ type: 'section', text: { type: 'mrkdwn', text: text.slice(0, 2900) } }, nav];"
for nm in ['Booked Notices', 'Series Notices']:
    sub(si, nm, NOT_ELSE, ": [{ type: 'section', text: { type: 'mrkdwn', text: text.slice(0, 2900) } }].concat(x.after || []).concat([nav]);   // v108: x.after (RSVP)")
    sub(si, nm, "function notices(list, actorId, actorName, body, bk) {", RSVP_FN + "function notices(list, actorId, actorName, body, bk) {")
sub(si, 'Booked Notices', ".map(id => ({ id, line: 'invited you to ' + __what, name: whoIs(data, id) })),",
    ".map(id => ({ id, line: 'invited you to ' + __what, name: whoIs(data, id), after: __rsvp(bk && bk.id ? [bk.id] : [], __emailOf(data, id, R.guests), id) })),")
sub(si, 'Series Notices', "line: 'invited you to ' + __what + (n ? ' on ' + n + ' dates' : ''), name: whoIs(data, id) })),",
    "line: 'invited you to ' + __what + (n ? ' on ' + n + ' dates' : ''), name: whoIs(data, id),\n"
    "    after: __rsvp(__sIds, __emailOf(data, id, T.guests), id, __sIds.length > 1 ? ' _(all ' + __sIds.length + ' dates)_' : '') })),")
sub(si, 'Series Notices', "const __what = /^event$/i.test(String(T.session_type || '')) ? 'an event' : 'a meeting';",
    "const __what = /^event$/i.test(String(T.session_type || '')) ? 'an event' : 'a meeting';\n"
    "let __sIds = []; try { __sIds = [].concat($('Book Series').first().json.event_ids || []).map(String).filter(Boolean); } catch (e) { __sIds = []; }   // v108 (Book Series v14)")

# The Change form: the tick box (meetings / events), read into the details (Meet: '1' add, '0' take off - Move v58)
DET_OLD = "if (K === 'meeting') return [inp('det_title', T === 'Event' ? 'Event title' : 'Meeting title', txt('det_title_in', V.title)), notes];"
DET_NEW = ("if (K === 'meeting') {   // v108 (Howard, 14 Dec, PENDING 177): Google Meet, above the Note - ticked when the booking has one; an old\n"
           "    // button does not say (no mt), so unticked then means keep\n"
           "    const _mOn = (vals && 'meet' in vals) ? !!vals.meet : b.mt === 1, _mo = [{ text: pt(b.mt === 1 ? 'Google Meet' : 'Create Google Meet'), value: 'meet' }];\n"
           "    const _mIn = inp('det_meet', 'Video call', Object.assign({ type: 'checkboxes', action_id: 'det_meet_pick', options: _mo }, _mOn ? { initial_options: _mo } : {}), true);\n"
           "    const _mH = b.mt === 1 ? 'Untick to remove the Meet link.' : (b.mt === 0 ? '' : 'Already has one? Leave it unticked to keep it.'); if (_mH) _mIn.hint = pt(_mH);\n"
           "    return [inp('det_title', T === 'Event' ? 'Event title' : 'Meeting title', txt('det_title_in', V.title)), _mIn, notes]; }")
for nm in ['Build Change', 'Read Change', 'To Move', 'After Move', 'Note Toggle', 'Build Change C']:
    sub(si, nm, DET_OLD, DET_NEW)
sub(si, 'Read Change', "/^det_(?:project|client|code|title|engineer|arranger|notes|forname)$/", "/^det_(?:project|client|code|title|engineer|arranger|notes|forname|meet)$/")
sub(si, 'Read Change', "d.st = sel('purpose_c', 'purpose_c') || ''; d.notes = txt('det_notes', 'det_notes_in');",
    "/* v108: the Google Meet tick box */ if (v.det_meet) d.meet = !!(((v.det_meet || {}).det_meet_pick || {}).selected_options || []).length;\n"
    "  d.st = sel('purpose_c', 'purpose_c') || ''; d.notes = txt('det_notes', 'det_notes_in');")
sub(si, 'Read Change', "const extra = Object.assign({}, stChanged ? { SType: d.st } : {}, _ntEx);",
    "// v108 (PENDING 177): the Meet - ticked and the booking has none (or an old button did not say): add; unticked and it has one: off\n"
    "const _mtEx = !d || !('meet' in d) ? {} : (d.meet && b.mt !== 1) ? { Meet: '1' } : (!d.meet && b.mt === 1) ? { Meet: '0' } : {};\n"
    "const extra = Object.assign({}, stChanged ? { SType: d.st } : {}, _ntEx, _mtEx);")
# The Changed card: the Meet line; nb carries mt
sub(si, 'After Move', "nt: evNote({ description: r.description }) };   // v44: the note",
    "nt: evNote({ description: r.description }), mt: String(r.hangout_link || '') ? 1 : 0 };   // v108: mt   // v44: the note")
sub(si, 'After Move', "const card = bkCard(nb, '✅ *Changed.*') + _links",
    "const card = bkCard(nb, '✅ *Changed.*') + /* v108: the Meet */ (" + MEET_RE + ".test(String(r.hangout_link || '')) ? '\\n*Google Meet:* <' + r.hangout_link + '|Join>' : '') + _links")

# Route 19: the RSVP buttons
sub(si, 'Check Signature', "cr_cleared: 17, cr_cleared_submit: 18 };", "cr_cleared: 17, cr_cleared_submit: 18, rsvp: 19 };   // v108: RSVP")
sub(si, 'Check Signature', "else if (p.type === 'block_actions' && action === 'rm_keep') route = ROUTES.rm_keep;",
    "else if (p.type === 'block_actions' && /^rsvp_(?:yes|no|maybe)$/.test(action)) route = ROUTES.rsvp;   // v108 (PENDING 177)\n"
    "else if (p.type === 'block_actions' && action === 'rm_keep') route = ROUTES.rm_keep;")
rt = node(si, 'Route')
if rt['parameters']['numberOutputs'] != 19: raise SystemExit('Route outputs')
rt['parameters']['numberOutputs'] = 20
CAL = "https://www.googleapis.com/calendar/v3/calendars/{{ encodeURIComponent('c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com') }}/events/{{ encodeURIComponent($json.id) }}"
GCRED = {'googleCalendarOAuth2Api': {'id': '6D1r3kaq6KaFdL0a', 'name': 'Google Calendar account'}}
SCRED = {'slackApi': {'id': 'EcX8szEJrOLYLUfl', 'name': 'Jessie Slack (signed)'}}
X0, Y0 = node(si, 'Ack Keep')['position']; Y0 += 400
mk = lambda name, typ, ver, params, i, **kw: dict({'parameters': params, 'type': typ, 'typeVersion': ver, 'position': [X0 + 224 * i, Y0], 'id': str(uuid.uuid4()), 'name': name}, **kw)
PLAN = r'''// RSVP Plan (v108, PENDING 177): a guest's Attending / Not attending / Maybe - only the guest the buttons were made for; one item
// per event (a series: every date)
const c = $('Check Signature').first().json;
const p = $('Read Request').first().json.payload || {};
const a = (p.actions || [])[0] || {};
let v = {}; try { v = JSON.parse(a.value || '{}') || {}; } catch (e) { v = {}; }
const ans = { rsvp_yes: 'accepted', rsvp_no: 'declined', rsvp_maybe: 'tentative' }[a.action_id] || '';
const ids = [].concat(v.i || []).map(String).filter(x => /^[A-Za-z0-9_]+$/.test(x)).slice(0, 100);
const email = String(v.e || '').trim().toLowerCase();
const go = !!ans && ids.length > 0 && /@/.test(email) && !!c.user && c.user === String(v.u || '');
if (!go) return [{ json: { go: false } }];
return ids.map(id => ({ json: { go: true, id, email, ans } }));'''
SET = r'''// RSVP Set (v108): the event's guest list with this guest's answer - the whole list goes back (Google replaces it); a
// guest no longer on the event, or an event that could not be read, is left alone (an empty change)
const P = $('RSVP Plan').all().map(i => i.json || {});
return $input.all().map((it, k) => { const ev = it.json || {}, q = P[k] || {};
  const at = Array.isArray(ev.attendees) ? ev.attendees : [];
  const hit = !ev.error && ev.id === q.id && at.some(x => String((x && x.email) || '').trim().toLowerCase() === q.email);
  if (!hit) return { json: { id: q.id, body: {}, skip: true } };
  return { json: { id: q.id, skip: false, body: { attendees: at.map(x => String((x && x.email) || '').trim().toLowerCase() === q.email ? Object.assign({}, x, { responseStatus: q.ans }) : x) } } }; });'''
DONE = r'''// RSVP Done (v108): read back what Google kept and say it on the message - the chosen button highlighted, the buttons kept (the
// answer can be changed, as in Google Calendar). Nothing saved: say so, and where else to answer (the invite email)
const P = $('RSVP Plan').all().map(i => i.json || {});
const R = $('RSVP Patch').all().map(i => i.json || {});
const q = P[0] || {};
const saved = R.filter((ev, k) => !ev.error && Array.isArray(ev.attendees) && ev.attendees.some(x => String((x && x.email) || '').trim().toLowerCase() === (P[k] || {}).email && x.responseStatus === (P[k] || {}).ans)).length;
const LBL = { accepted: '✅ Attending', declined: '❌ Not attending', tentative: '❔ Maybe' }, AID = { accepted: 'rsvp_yes', declined: 'rsvp_no', tentative: 'rsvp_maybe' };
const p = $('Read Request').first().json.payload || {};
let m = null; try { m = (($('Get Message RSVP').first().json || {}).messages || [])[0] || null; } catch (e) { m = null; }
if (!m || !Array.isArray(m.blocks)) m = p.message || null;
const ch = (p.container || {}).channel_id || (p.channel || {}).id || '', ts = (p.container || {}).message_ts || (m && m.ts) || '';
if (!m || !Array.isArray(m.blocks) || !ch || !ts) return [];
const n = P.length, line = saved === 0 ? '⚠️ Couldn’t save that – try again in a moment, or answer from the Google invite in your email.'
  : LBL[q.ans] + (n > 1 ? (saved === n ? ' _(all ' + n + ' dates)_' : ' _(' + saved + ' of ' + n + ' dates saved – try again for the rest)_') : '');
const blocks = m.blocks.map(b => {
  if (b && b.block_id === 'rsvp_q') return Object.assign({}, b, { text: { type: 'mrkdwn', text: '*RSVP:* ' + line } });
  if (b && b.block_id === 'rsvp' && Array.isArray(b.elements)) return Object.assign({}, b, { elements: b.elements.map(e => { const o = Object.assign({}, e); delete o.style;
    if (saved > 0 && o.action_id === AID[q.ans]) o.style = 'primary'; return o; }) });
  return b; });
return [{ json: { channel: ch, ts, text: String(m.text || 'RSVP'), blocks } }];'''
iff = copy.deepcopy(node(si, 'Series Go?')); iff.update({'name': 'RSVP Go?', 'id': str(uuid.uuid4()), 'position': [X0 + 448, Y0]})
iff['parameters']['conditions']['conditions'][0].update({'id': str(uuid.uuid4()), 'leftValue': '={{ $json.go === true }}'})
hist = copy.deepcopy(node(si, 'Get Message K')); hist.update({'name': 'Get Message RSVP', 'id': str(uuid.uuid4()), 'position': [X0 + 1344, Y0], 'executeOnce': True})
NEW = [
    mk('Ack RSVP', 'n8n-nodes-base.respondToWebhook', 1.1, {'respondWith': 'noData', 'options': {'responseCode': 200}}, 0),
    mk('RSVP Plan', 'n8n-nodes-base.code', 2, {'jsCode': PLAN}, 1),
    iff,
    mk('RSVP Get', 'n8n-nodes-base.httpRequest', 4.2, {'url': '=' + CAL, 'authentication': 'predefinedCredentialType', 'nodeCredentialType': 'googleCalendarOAuth2Api', 'options': {}}, 3,
       credentials=GCRED, onError='continueRegularOutput'),
    mk('RSVP Set', 'n8n-nodes-base.code', 2, {'jsCode': SET}, 4),
    mk('RSVP Patch', 'n8n-nodes-base.httpRequest', 4.2, {'method': 'PATCH', 'url': '=' + CAL + '?sendUpdates=none', 'authentication': 'predefinedCredentialType',
       'nodeCredentialType': 'googleCalendarOAuth2Api', 'sendBody': True, 'specifyBody': 'json', 'jsonBody': '={{ JSON.stringify($json.body) }}', 'options': {}}, 5,
       credentials=GCRED, onError='continueRegularOutput'),
    hist,
    mk('RSVP Done', 'n8n-nodes-base.code', 2, {'jsCode': DONE}, 7),
    mk('Update RSVP', 'n8n-nodes-base.httpRequest', 4.2, copy.deepcopy(node(si, 'Update Kept')['parameters']), 8, credentials=SCRED, onError='continueRegularOutput'),
]
cv = node(si, 'Keep Row')['typeVersion']
for x in NEW:
    if x['type'].endswith('.code'): x['typeVersion'] = cv
_have = {x['name'] for x in si['nodes']}
for x in NEW:
    if x['name'] in _have: raise SystemExit('node name taken: ' + x['name'])
si['nodes'].extend(NEW)
C = si['connections']
C['Route']['main'].append([{'node': 'Ack RSVP', 'type': 'main', 'index': 0}])
chain = ['Ack RSVP', 'RSVP Plan', 'RSVP Go?', 'RSVP Get', 'RSVP Set', 'RSVP Patch', 'Get Message RSVP', 'RSVP Done', 'Update RSVP']
for a_, b_ in zip(chain, chain[1:]):
    C[a_] = {'main': [[{'node': b_, 'type': 'main', 'index': 0}]]}
retitle(si, 'v108 (RSVP + Google Meet)')
save(si, 'slack-interactions-v108.json')
