#!/usr/bin/env python3
"""Change a whole repeating booking - this date and every later date (PENDING 118, Howard 15 Dec).

On top of the Cancel series round (scripts/build-series-cancel.py; Slack Interactions v116 / Move v64 never imported - folded in):
  Slack Interactions v116 -> v117
    - the Change form of a series date with later dates: "Which dates?" - Just this date / This date and every later date
    - Read Change: the series keeps its dates (a new date -> "pick Just this date"); meta.scope; series on the output
    - To Move -> Series Change? -> Series Query C -> List Series C -> Later Moves -> Check Later (Move, check only: every date,
      the one tapped first) -> Later Plan -> Later OK? -> Move Later (every later date, quiet) -> Later Done -> Go Move? -> Move
      (the date tapped, with the notices: "Also changed: N later dates (...)")
      A later date that can't be changed (its room taken then) -> nothing is changed, the form says which dates. The date tapped
      itself taken -> the usual path (the free rooms). The series not read -> nothing changed, said on the form.
      Each later date: its own date; the new time only when the time was changed (else its own), the new room only when the
      room was changed, the same new title / details.
    - After Move: "Also changed: …" on the Changed card (window, DM, the list, new engineers' notice); the Changed row keeps the
      series (sr / sl); Fix Message takes the later dates' rows (old ids) out of the list; Timing Sample "change-series"
  Move Booking v64 -> v65
    - inputs quiet (no Slack notices, no #studio-m post, sendUpdates none, never a room request) and series_more ("Also changed:"
      on the notices)
Series booked before Book Series v15 carry no id: no "Which dates?" on their form. Builds on the v116 / v64 builds.
"""
import json, os, re, copy, uuid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com'
SR = r"/^[a-z0-9]{6,24}$/"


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


def save(d, dst, label):
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label
    names = [x['name'] for x in d['nodes']]; assert len(names) == len(set(names)), 'duplicate node names'
    json.dump(d, open(W(dst), 'w'), indent=2, ensure_ascii=False)
    print('wrote', dst)


# ---------------------------------------------------------------- Move Booking v65
mv = load('move-booking-v64.json')
tr = node(mv, 'When Executed by Another Workflow')['parameters']['workflowInputs']['values']
assert not any(v['name'] in ('quiet', 'series_more') for v in tr)
tr += [{'name': 'quiet', 'type': 'boolean'}, {'name': 'series_more'}]
Q = "($('When Executed by Another Workflow').first().json.quiet === true || String($('When Executed by Another Workflow').first().json.quiet).toLowerCase() === 'true')"
c0 = node(mv, 'Notify?')['parameters']['conditions']['conditions'][0]
assert c0['leftValue'] == "={{ $('Resolve Booking').first().json.notify }}"
c0['leftValue'] = "={{ $('Resolve Booking').first().json.notify === true && !" + Q + " }}"   # v65: a quiet date of a series tells no one
c1 = node(mv, 'Studio M?')['parameters']['conditions']['conditions'][0]
assert c1['leftValue'] == "={{ $('Resolve Booking').first().json.studio_m === true }}"
c1['leftValue'] = "={{ $('Resolve Booking').first().json.studio_m === true && !" + Q + " }}"
for nm in ('Create Replacement', 'Delete Original'):
    p = node(mv, nm)['parameters']
    assert p['url'].count('?sendUpdates=all') == 1, nm
    p['url'] = p['url'].replace('?sendUpdates=all', "?sendUpdates={{ " + Q + " ? 'none' : 'all' }}")   # v65: no Google email for a quiet date
rep(mv, 'Build Recipients', "(ROOM ? '\\n*Room:* ' + ROOM : '')",
    "(ROOM ? '\\n*Room:* ' + ROOM : '') + (() => { const _sm = String($('When Executed by Another Workflow').first().json.series_more || '').trim();"
    " return _sm ? '\\n*Also changed:* ' + _sm.slice(0, 600) : ''; })()   /* v65 (PENDING 118): the later dates of the series */")
rep(mv, 'Studio M Notice', "  + '\\nChanged by: ' + who",
    "  + (String(trig.series_more || '').trim() ? '\\nAlso changed: ' + String(trig.series_more).trim().slice(0, 600) : '')   /* v65 (PENDING 118) */\n  + '\\nChanged by: ' + who")
rep(mv, 'Decide Preempt', "const REQ = $('When Executed by Another Workflow').first().json || {};\n",
    "const REQ = $('When Executed by Another Workflow').first().json || {};\n"
    "// v65 (PENDING 118): a quiet date of a series change never asks anyone for their room - a taken room stays taken (the form names the date)\n"
    "if (REQ.quiet === true || String(REQ.quiet).toLowerCase() === 'true') return [{ json: Object.assign({}, cnw, { offer:false, preemptReason:'QUIET' }) }];\n")
save(mv, 'move-booking-v65.json', 'v65 (series change)')

# ---------------------------------------------------------------- Slack Interactions v117
si = load('slack-interactions-v116.json')

# the Change form: "Which dates?" on a series date with later dates (changeView, in its six copies)
WARN = "if (warn) blocks.push({ type: 'section', block_id: 'problem', text: { type: 'mrkdwn', text: '⚠️ ' + warn } });"
rep_all(si, WARN, WARN + """
  // v117 (PENDING 118): a date of a series with later dates - the change is for this date, or this date and every later one
  if (""" + SR + """.test(String(b.sr || '')) && /^\\d{4}-\\d{2}-\\d{2}$/.test(String(b.sl || '')) && String(b.sl) > String(b.d || '')) {
    const _so = [{ text: pt('Just this date (' + dayShort(b.d) + ')'), value: 'one' }, { text: pt('This date and every later date (until ' + dayShort(b.sl) + ')'), value: 'later' }];
    blocks.push({ type: 'input', block_id: 'chg_scope', label: pt('Which dates?'), element: { type: 'radio_buttons', action_id: 'chg_scope_pick', options: _so, initial_option: _so[meta && meta.scope === 'later' ? 1 : 0] } },
      { type: 'context', block_id: 'chg_scope_note', elements: [{ type: 'mrkdwn', text: 'Every date keeps its own date – a new time, room or details go on all of them.' }] });
  }""", 6)

# Read Change: the scope; a series keeps its dates
rep(si, 'Read Change', "if (!allDay && n.s && n.e && n.e <= n.s) errors.end = 'The end has to be after the start.';",
    """if (!allDay && n.s && n.e && n.e <= n.s) errors.end = 'The end has to be after the start.';
// v117 (PENDING 118): "This date and every later date" - each date keeps its own date (Move changes every one on its day)
const _ser = """ + SR + """.test(String(b.sr || '')) && /^\\d{4}-\\d{2}-\\d{2}$/.test(String(b.sl || '')) && String(b.sl) > String(b.d || '');
const scope = _ser && sel('chg_scope', 'chg_scope_pick') === 'later' ? 'later' : 'one';
meta.scope = scope;
if (scope === 'later' && n.d && n.d !== b.d) errors.date = 'Every date of the series keeps its date. To move this date, pick Just this date.';""")
rep(si, 'Read Change', "'⏳ *Changing…*')", "scope === 'later' ? '⏳ *Changing this date and the later ones…*' : '⏳ *Changing…*')   /* v117 */")
rep(si, 'Read Change', "return [{ json: { valid, b, n, meta,", "return [{ json: { valid, series: scope === 'later', b, n, meta,")

# To Move: the series flag on the change
rep(si, 'To Move', "return [{ json: { go: true, title: R.b.t || '',", "return [{ json: { go: true, series: R.series === true, title: R.b.t || '',")
gm = node(si, 'Go Move?')['parameters']['conditions']['conditions'][0]
assert gm['leftValue'] == "={{ $('To Move').first().json.go === true }}"
gm['leftValue'] = "={{ $json.go === true }}"   # v117: To Move's item, or the series path's (Later Plan / Later Done)

# After Move: "Also changed: …" on the Changed card; the Changed row keeps the series
rep(si, 'After Move', "// After Move (v11)", """// v117 (PENDING 118): a series change - the later dates changed (and any not), under the Changed card
function __serLine() { try { const L = $('Later Done').first().json || {}; const dn = [].concat(L.series_done || []), lf = [].concat(L.series_left || []);
  const _DS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], _MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const ds = d => { const x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? d : _DS[x.getUTCDay()] + ', ' + _MS[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
  return (dn.length ? '\\n_Also changed: ' + dn.length + ' later date' + (dn.length === 1 ? '' : 's') + ' (' + ds(dn[0]) + (dn.length > 1 ? ' – ' + ds(dn[dn.length - 1]) : '') + ')._' : '')
    + (lf.length ? '\\n⚠️ Not changed: ' + lf.slice(0, 12).map(ds).join(', ') + (lf.length > 12 ? ' and ' + (lf.length - 12) + ' more' : '') + ' – change ' + (lf.length === 1 ? 'it' : 'them') + ' on its own in *My bookings*.' : '');
} catch (e) { return ''; } }
// After Move (v11)""")
rep(si, 'After Move', "o: b.o };", "o: b.o, sr: b.sr, sl: b.sl };   /* v117: still a date of its series (Move v64 keeps the id) */")
rep(si, 'After Move', "(r.status === 'PARTIAL' ? '\\n⚠️ The old booking could not be removed - delete it from the calendar.' : '');",
    "(r.status === 'PARTIAL' ? '\\n⚠️ The old booking could not be removed - delete it from the calendar.' : '') + __serLine();   // v117")
# Fix Message: the later dates' rows (old ids - a change can make new events) leave the list; My bookings shows them again
rep(si, 'Fix Message', "const blocks = JSON.parse(JSON.stringify(m.blocks || [])).filter(x => x.block_id !== 'bkw_' + old);",
    """const blocks = JSON.parse(JSON.stringify(m.blocks || [])).filter(x => x.block_id !== 'bkw_' + old);
// v117 (PENDING 118): a series change - the later dates' rows go (their ids may be old); the Changed card says how many changed
try { const _L = $('Later Done').first().json || {}; for (const id of [].concat(_L.series_ids || [])) for (const k of ['bk_', 'bka_', 'bkn_', 'bkw_', 'rsvp_q~', 'rsvp~']) {
  const q = blocks.findIndex(x => x.block_id === k + id); if (q !== -1) blocks.splice(q, 1); } } catch (e) {}""")
rep(si, 'Timing Sample', "else if (c.route === 11) scenario = 'change';",
    "else if (c.route === 11) { scenario = 'change';\n  try { const _L = $('Later Done').first().json; if (_L && Array.isArray(_L.series_done)) { scenario = 'change-series'; n = 1 + _L.series_done.length; } } catch (e) {} }   // v117")

# the series path - new nodes
TMcode = node(si, 'To Move')['parameters']['jsCode']
PRE = TMcode[:TMcode.index('// To Move (v11')]   # every helper To Move has (changeView, roomLists, readCache, …)
LATER_MOVES = r"""// v117 (PENDING 118): Later Moves - every date of the series from the one tapped, each as Move Booking's inputs, CHECK ONLY
// (confirmed: false - Move answers NOT_CONFIRMED when the new time is free, ROOM_OCCUPIED when not; nothing is changed). The date
// tapped first. Each later date keeps its own date; the new time only when the time was changed (else its own times), the new
// room only when the room was changed, the same new title / details.
const TM = $('To Move').first().json, R = $('Read Change').first().json, b = R.b || {}, n = R.n || {};
const tap = Object.assign({}, TM, { confirmed: false, request_ok: false, quiet: true, _tap: true, _d: b.d });
let L = null; try { L = $('List Series C').first().json; } catch (e) { L = null; }
if (!L || !Array.isArray(L.items) || L.nextPageToken || L.error) return [{ json: Object.assign(tap, { _fail: true }) }];
const _mn = e => { const sd = e.start && e.start.dateTime; if (!sd) return { d: String((e.start && e.start.date) || ''), hm: '', ad: true };
  const x = new Date(Date.parse(sd) + 8 * 3600000); return { d: x.toISOString().slice(0, 10), hm: x.toISOString().slice(11, 16), ad: false }; };
const add = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') + k * 86400000).toISOString().slice(0, 10);
const oAd = !b.s || (b.s === '00:00' && b.e === '00:00'), nAd = !!n.allDay || (n.s === '00:00' && n.e === '00:00');
const timeChanged = oAd !== nAd || (!nAd && (n.s !== b.s || n.e !== b.e));
const later = L.items.filter(e => e && e.id && e.id !== b.id && e.status !== 'cancelled' && ((e.extendedProperties || {}).private || {}).jseries === b.sr && _mn(e).d >= String(b.d || ''))
  .sort((x, y) => String((x.start || {}).dateTime || (x.start || {}).date).localeCompare(String((y.start || {}).dateTime || (y.start || {}).date)));
const items = later.map(e => { const m = _mn(e);
  let s, en;
  if (timeChanged) { if (nAd) { s = m.d + 'T00:00:00+08:00'; en = add(m.d, 1) + 'T00:00:00+08:00'; } else { s = m.d + 'T' + n.s + ':00+08:00'; en = m.d + 'T' + n.e + ':00+08:00'; } }
  else if (m.ad) { s = m.d + 'T00:00:00+08:00'; en = String((e.end && e.end.date) || add(m.d, 1)) + 'T00:00:00+08:00'; }
  else { s = e.start.dateTime; en = e.end.dateTime; }
  return Object.assign({}, TM, { event_id: e.id, booking_date: m.d, title: e.summary || TM.title, booking_time: m.hm, new_start_iso: s, new_end_iso: en,
    confirmed: false, request_ok: false, quiet: true, _d: m.d }); });
return [tap].concat(items).map(j => ({ json: j }));"""
LATER_PLAN = PRE + r"""// v117 (PENDING 118): Later Plan - Move's check of every date (Check Later), in Later Moves' order (the date tapped first).
//  - the series not read: nothing changed, the form says so
//  - the date tapped can't be changed: the usual path for it alone (a taken room: the free rooms then) - no later date touched
//  - a later date can't be changed (its room taken then, …): nothing changed, the form names the dates
//  - else: every later date, confirmed and quiet (Move Later), then the date tapped (Later Done -> Move) with the notices
const LM = $('Later Moves').all().map(i => i.json || {}), CK = $('Check Later').all().map(i => i.json || {});
const TM = $('To Move').first().json, R = $('Read Change').first().json;
const data = readCache($('Read Cache 7').all().map(i => i.json || {})) || { bookers: [], rooms: [] };
const __DS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], __MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const __ds = d => { const x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? d : __DS[x.getUTCDay()] + ', ' + __MS[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
const back = warn => [{ json: { go: false, view_id: R.viewId, warn,
  view: changeView(R.b, Object.assign({}, R.n, R.newRooms ? { r: R.newRooms } : {}), warn, R.meta, roomLists(data), { data, vals: R.d, open: true }) } }];
if (!LM.length || LM[0]._fail) return back('The series couldn’t be read, so nothing was changed. Try again in a moment, or pick *Just this date*.');
const fine = x => !!x && x.reason === 'NOT_CONFIRMED';
if (!fine(CK[0])) return [{ json: Object.assign({}, TM, { quiet: false, series_more: '' }) }];
const WHY = { NOT_YOURS: 'not yours to change', NOT_ON_CALENDAR: 'not on the calendar any more', LOOKUP_FAILED: 'the calendar couldn’t be read', UNKNOWN_ROOM: 'that room couldn’t be found',
  DURATION_INVALID: 'check the start and end', MISSING_TIMES: 'check the start and end', NO_REFERENCE: 'no booker on it' };
const bad = LM.slice(1).map((t, k) => ({ t, r: CK[k + 1] })).filter(x => !fine(x.r));
if (bad.length) {
  const taken = bad.filter(x => x.r && x.r.reason === 'ROOM_OCCUPIED'), other = bad.filter(x => !(x.r && x.r.reason === 'ROOM_OCCUPIED'));
  const tl = taken.slice(0, 8).map(x => __ds(x.t._d) + (x.r.conflicts && x.r.conflicts[0] && x.r.conflicts[0].summary ? ' (' + x.r.conflicts[0].summary + ')' : '')).join(', ') + (taken.length > 8 ? ' and ' + (taken.length - 8) + ' more' : '');
  const ol = other.slice(0, 8).map(x => __ds(x.t._d) + ' – ' + (WHY[(x.r || {}).reason] || 'it couldn’t be checked')).join(', ');
  return back('Nothing was changed. ' + (taken.length ? 'Taken then: ' + tl + '. ' : '') + (other.length ? 'Can’t change: ' + ol + '. ' : '')
    + 'Pick another time or room, or pick *Just this date*.');
}
const later = LM.slice(1);
if (!later.length) return [{ json: Object.assign({}, TM, { quiet: false, series_more: '' }) }];
return later.map(t => ({ json: Object.assign({}, t, { confirmed: true, later: true }) }));"""
LATER_DONE = r"""// v117 (PENDING 118): Later Done - the later dates' results; the date tapped goes to Move next, with the notices and
// "Also changed: N later dates (…)" (only the ones that changed)
const PL = $('Later Plan').all().map(i => i.json || {}), RS = $('Move Later').all().map(i => i.json || {});
const TM = $('To Move').first().json;
const done = [], left = [];
PL.forEach((t, k) => { const r = RS[k] || {}; (r.status === 'MOVED' || r.status === 'PARTIAL' ? done : left).push(t._d); });
const _DS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], _MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ds = d => { const x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? d : _DS[x.getUTCDay()] + ', ' + _MS[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
const more = done.length ? done.length + ' later date' + (done.length === 1 ? '' : 's') + ' (' + ds(done[0]) + (done.length > 1 ? ' – ' + ds(done[done.length - 1]) : '') + ')' : '';
return [{ json: Object.assign({}, TM, { quiet: false, series_more: more, series_done: done, series_left: left, series_ids: PL.map(t => t.event_id) }) }];"""
SERIES_QUERY_C = r"""// v117 (PENDING 118): the series' events from the date being changed to its last date, by the series id on them
const b = ($('Read Change').first().json || {}).b || {};
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const last = /^\d{4}-\d{2}-\d{2}$/.test(String(b.sl || '')) && b.sl >= b.d ? b.sl : add(b.d, 200);
const q = 'privateExtendedProperty=' + encodeURIComponent('jseries=' + b.sr) + '&singleEvents=true&orderBy=startTime&maxResults=250'
  + '&timeMin=' + encodeURIComponent(b.d + 'T00:00:00+08:00') + '&timeMax=' + encodeURIComponent(add(last, 2) + 'T00:00:00+08:00');
return [{ json: { url: 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent('""" + CAL + r"""') + '/events?' + q } }];"""

mvn = node(si, 'Move'); x0, y0 = node(si, 'To Move')['position']
gcal = copy.deepcopy(node(si, 'List My Events')['credentials'])
def code(name, js, dx): return {'parameters': {'jsCode': js}, 'id': str(uuid.uuid4()), 'name': name, 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': [x0 + dx, y0 + 260]}
def iff(name, expr, dx): return {'parameters': {'conditions': {'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 2},
    'conditions': [{'id': str(uuid.uuid4()), 'leftValue': expr, 'rightValue': True, 'operator': {'type': 'boolean', 'operation': 'true', 'singleValue': True}}], 'combinator': 'and'}, 'options': {}},
    'id': str(uuid.uuid4()), 'name': name, 'type': 'n8n-nodes-base.if', 'typeVersion': 2, 'position': [x0 + dx, y0 + 260]}
def exe(name, dx):
    e = copy.deepcopy(mvn); e['id'] = str(uuid.uuid4()); e['name'] = name; e['position'] = [x0 + dx, y0 + 260]; e['onError'] = 'continueRegularOutput'; return e
si['nodes'] += [
    iff('Series Change?', "={{ $json.go === true && $json.series === true }}", 0),
    code('Series Query C', SERIES_QUERY_C, 200),
    {'parameters': {'url': '={{ $json.url }}', 'authentication': 'predefinedCredentialType', 'nodeCredentialType': 'googleCalendarOAuth2Api', 'options': {}},
     'id': str(uuid.uuid4()), 'name': 'List Series C', 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [x0 + 400, y0 + 260],
     'credentials': gcal, 'onError': 'continueRegularOutput', 'alwaysOutputData': True},
    code('Later Moves', LATER_MOVES, 600),
    exe('Check Later', 800),
    code('Later Plan', LATER_PLAN, 1000),
    iff('Later OK?', "={{ $json.later === true }}", 1200),
    exe('Move Later', 1400),
    code('Later Done', LATER_DONE, 1600),
]
con = si['connections']; L = lambda nm: [{'node': nm, 'type': 'main', 'index': 0}]
assert [[x['node'] for x in o] for o in con['To Move']['main']] == [['Go Move?']]
con['To Move']['main'] = [L('Series Change?')]
con['Series Change?'] = {'main': [L('Series Query C'), L('Go Move?')]}
con['Series Query C'] = {'main': [L('List Series C')]}
con['List Series C'] = {'main': [L('Later Moves')]}
con['Later Moves'] = {'main': [L('Check Later')]}
con['Check Later'] = {'main': [L('Later Plan')]}
con['Later Plan'] = {'main': [L('Later OK?')]}
con['Later OK?'] = {'main': [L('Move Later'), L('Go Move?')]}
con['Move Later'] = {'main': [L('Later Done')]}
con['Later Done'] = {'main': [L('Go Move?')]}
rep(si, 'Ask DM', "w: String(T.warn || '').slice(0, 400) };",
    "w: String((function () { try { const P = $('Later Plan').first().json; if (P && P.go === false && P.warn) return P.warn; } catch (e) {} return T.warn || ''; })()).slice(0, 400) };   // v117: the series' problem")
save(si, 'slack-interactions-v117.json', 'v117 (change series)')
