#!/usr/bin/env python3
"""Cancel a whole repeating booking (PENDING 118, Howard 15 Dec - before the calendar goes read-only for staff).

Each date of a series is its own event, and nothing linked them. Now:
  Book Series v14 -> v15        every date booked gets the series' id and its last date (series_id, series_last)
  Book Session v142 -> v143     a series date is created through the HTTP create and carries them in the event's private
                                properties (jseries, jslast) - Google can filter on them, the description is untouched
  Move Booking v63 -> v64       a changed series date keeps its series id and last date, also when the change makes a new event
  Cancel Booking v43 -> v44     quiet (no Slack notices, no Google emails, no #studio-m post) and series_more (one line
                                "Also cancelled: ..." on the notices of the date that was tapped)
  Slack Interactions v115 -> v116   My bookings: "🔁 Repeats until Tue, Mar 31" on the date line and a "Cancel series" button
                                (Slack's confirm pop-up) on a series date with later dates; it reads the series by its id
                                (List Series) and cancels every later date quietly, then the tapped one with the notices
  main v312 -> v313             typed "my bookings": the same line and button
Series booked before Book Series v15 carry no id and stay date by date. Builds on the imported downloads.
"""
import json, os, re, copy, uuid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com'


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


SR = r"/^[a-z0-9]{6,24}$/"

# ---------------------------------------------------------------- Book Series v15
bs = load('imported/book-series-v14-imported.json')
rep(bs, 'Expand Dates', "return __occ.map(function(o){",
    "// v15 (PENDING 118): every date booked carries the series' id and its last date - Book Session v143 writes them on the event,\n"
    "// and Cancel series (Slack Interactions v116) finds the later dates by them. Prepare mode books nothing, so carries none.\n"
    "const __sid = __prep ? '' : ('s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/g, '').slice(0, 24);\n"
    "const __slast = __prep ? '' : __occ.map(o => o.all_day ? o.date : String(o.start_iso).slice(0, 10)).sort().pop() || '';\n"
    "return __occ.map(function(o){")
rep(bs, 'Expand Dates', "    meet: REQ.meet || '',   // v14 (PENDING 177): a Google Meet on each date\n",
    "    meet: REQ.meet || '',   // v14 (PENDING 177): a Google Meet on each date\n"
    "    series_id: __sid, series_last: __slast,   // v15 (PENDING 118)\n")
save(bs, 'book-series-v15.json', 'v15 (series tag)')

# ---------------------------------------------------------------- Book Session v143
bk = load('imported/book-session-v142-imported.json')
tr = node(bk, 'When Executed by Another Workflow')['parameters']['workflowInputs']['values']
assert not any(v['name'] in ('series_id', 'series_last') for v in tr)
tr += [{'name': 'series_id'}, {'name': 'series_last'}]
iff = node(bk, 'Studio M?')['parameters']['conditions']['conditions'][0]
old = " || /^(meeting|event)$/i.test(String($('When Executed by Another Workflow').first().json.session_type || '').trim()) }}"
assert iff['leftValue'].count(old) == 1
iff['leftValue'] = iff['leftValue'].replace(old, " || /^(meeting|event)$/i.test(String($('When Executed by Another Workflow').first().json.session_type || '').trim())"
    " || " + SR + ".test(String($('When Executed by Another Workflow').first().json.series_id || '').trim()) }}")
rep(bk, 'Studio M Event', "if (hide) body.extendedProperties = { private: { jline: full, jstype: st } };\n",
    "if (hide) body.extendedProperties = { private: { jline: full, jstype: st } };\n"
    "// v143 (PENDING 118): a date of a series (Book Series v15) carries the series' id and its last date in the private properties -\n"
    "// Cancel series finds the later dates by them (Google filters on privateExtendedProperty); nothing a person reads changes\n"
    "{ const _sid = String(T.series_id || '').trim(), _sl = String(T.series_last || '').trim();\n"
    "  if (" + SR + ".test(_sid)) { body.extendedProperties = body.extendedProperties || { private: {} };\n"
    "    body.extendedProperties.private.jseries = _sid; if (/^\\d{4}-\\d{2}-\\d{2}$/.test(_sl)) body.extendedProperties.private.jslast = _sl; } }\n")
save(bk, 'book-session-v143.json', 'v143 (series tag)')

# ---------------------------------------------------------------- Cancel Booking v44
cn = load('imported/cancel-booking-v43-imported.json')
tr = node(cn, 'When Executed by Another Workflow')['parameters']['workflowInputs']['values']
assert not any(v['name'] in ('quiet', 'series_more') for v in tr)
tr += [{'name': 'quiet', 'type': 'boolean'}, {'name': 'series_more'}]
Q = "($('When Executed by Another Workflow').first().json.quiet === true || String($('When Executed by Another Workflow').first().json.quiet).toLowerCase() === 'true')"
c0 = node(cn, 'Notify?')['parameters']['conditions']['conditions'][0]
assert c0['leftValue'] == "={{ $('Check Ownership').first().json.notify }}"
c0['leftValue'] = "={{ $('Check Ownership').first().json.notify === true && !" + Q + " }}"   # v44: a quiet date of a series tells no one
c1 = node(cn, 'Studio M?')['parameters']['conditions']['conditions'][0]
assert c1['leftValue'] == "={{ $('Check Ownership').first().json.studio_m === true }}"
c1['leftValue'] = "={{ $('Check Ownership').first().json.studio_m === true && !" + Q + " }}"
de = node(cn, 'Delete Event')['parameters']['options']
assert de['sendUpdates'] == 'all'
de['sendUpdates'] = "={{ " + Q + " ? 'none' : 'all' }}"   # v44: one Google email for a series, with the date tapped
rep(cn, 'Build Recipients', "(ROOM ? '\\n*Room:* ' + ROOM : '')",
    "(ROOM ? '\\n*Room:* ' + ROOM : '') + (() => { const _sm = String($('When Executed by Another Workflow').first().json.series_more || '').trim();"
    " return _sm ? '\\n*Also cancelled:* ' + _sm.slice(0, 600) : ''; })()   /* v44 (PENDING 118): the later dates of the series */")
rep(cn, 'Studio M Notice', "_when(co.start, co.end) + '\\nCancelled by: ' + who",
    "_when(co.start, co.end) + (String(trig.series_more || '').trim() ? '\\nAlso cancelled: ' + String(trig.series_more).trim().slice(0, 600) : '')   /* v44 (PENDING 118) */ + '\\nCancelled by: ' + who")
save(cn, 'cancel-booking-v44.json', 'v44 (series cancel)')

# ---------------------------------------------------------------- Move Booking v64
mv = load('imported/move-booking-v63-imported.json')
rep(mv, 'Resolve Booking', "// PENDING 176 (Howard, 11 Dec): a Studio M booking's title starts \"STUDIO M - \", like the channel's own - once,",
    "// v64 (PENDING 118): a date of a series keeps its series id and last date when it is changed - a new event (Create Replacement)\n"
    "// is given them; an in-place change keeps them anyway (Google merges private properties on a PATCH). Cancel series still finds it.\n"
    "try { const _pp = (ev.extendedProperties && ev.extendedProperties.private) || {};\n"
    "  if (" + SR + ".test(String(_pp.jseries || ''))) { __g.gprops = __g.gprops || { private: {} };\n"
    "    __g.gprops.private = Object.assign({}, __g.gprops.private || {}, { jseries: _pp.jseries }, /^\\d{4}-\\d{2}-\\d{2}$/.test(String(_pp.jslast || '')) ? { jslast: _pp.jslast } : {}); } } catch (x) {}\n"
    "// PENDING 176 (Howard, 11 Dec): a Studio M booking's title starts \"STUDIO M - \", like the channel's own - once,")
save(mv, 'move-booking-v64.json', 'v64 (series kept)')

# ---------------------------------------------------------------- the row helpers (Slack Interactions + main)
EV_OLD = "ml: String(e.hangoutLink || '') }"
EV_NEW = ("ml: String(e.hangoutLink || ''), sr: String(((e.extendedProperties || {}).private || {}).jseries || '').slice(0, 24),"
          " sl: String(((e.extendedProperties || {}).private || {}).jslast || '').slice(0, 10) }")   # v116 / main v313: the series
BKV_OLD = "if (b.mt === 0 || b.mt === 1) v.mt = b.mt;"
BKV_NEW = BKV_OLD + " if (" + SR + ".test(String(b.sr || '')) && /^\\d{4}-\\d{2}-\\d{2}$/.test(String(b.sl || ''))) { v.sr = b.sr; v.sl = b.sl; }   /* v116: a series date */"
BTN_ANCHOR = "function bkButtons(b) {"
BTN_FN = ("// v116 / main v313 (PENDING 118): a date of a series (booked since Book Series v15) with later dates - Cancel series cancels it and\n"
          "// every later date (Slack's pop-up says which); earlier dates stay\n"
          "function __seriesBtn(b) { const pt = x => ({ type: 'plain_text', text: x });\n"
          "  if (!b || !" + SR + ".test(String(b.sr || '')) || !/^\\d{4}-\\d{2}-\\d{2}$/.test(String(b.sl || '')) || !(String(b.sl) > String(b.d || ''))) return [];\n"
          "  return [{ type: 'button', action_id: 'bk_cancel_s', value: bkValue(b), text: pt('Cancel series'),\n"
          "    confirm: { title: pt('Cancel the series?'), text: { type: 'mrkdwn', text: ('*' + b.t + '*\\nThis date (' + dayShort(b.d) + ') and every later date, until ' + dayShort(b.sl) + '. Earlier dates stay.').slice(0, 290) },\n"
          "      confirm: pt('Cancel all later dates'), deny: pt('Keep them'), style: 'danger' } }]; }\n"
          + BTN_ANCHOR)
BTN_OLD = "confirm: pt('Cancel booking'), deny: pt('Keep it'), style: 'danger' } } ] };"
BTN_NEW = "confirm: pt('Cancel booking'), deny: pt('Keep it'), style: 'danger' } } ].concat(__seriesBtn(b)) };"
GM_ANCHOR = "function __gm(b) {"
SX_FN = ("// v116 / main v313 (PENDING 118): a date of a series - \" • 🔁 Repeats until Tue, Mar 31\" on the date line (\"Last date of the series\" on it)\n"
         "function __sx(b) { if (!" + SR + ".test(String(b.sr || '')) || !/^\\d{4}-\\d{2}-\\d{2}$/.test(String(b.sl || ''))) return '';\n"
         "  return String(b.sl) > String(b.d || '') ? ' • 🔁 Repeats until ' + dayShort(b.sl) : String(b.sl) === String(b.d || '') ? ' • 🔁 Last date of the series' : ''; }\n"
         + GM_ANCHOR)


def helpers(d, n_ev, n_bkv, n_btn, anchor=BTN_ANCHOR):
    rep_all(d, EV_OLD, EV_NEW, n_ev)
    rep_all(d, BKV_OLD, BKV_NEW, n_bkv)
    rep_all(d, anchor, BTN_FN.replace(BTN_ANCHOR, anchor), n_btn)   # main's is bkButtons(b, n)
    rep_all(d, BTN_OLD, BTN_NEW, n_btn)
    rep_all(d, GM_ANCHOR, SX_FN, 1)


# ---------------------------------------------------------------- Slack Interactions v116
si = load('imported/slack-interactions-v115-imported.json')
helpers(si, 2, 14, 14)
rep(si, 'Render My Bookings', "whenLine(x.b) + __gm(x.b) + noteRow(x.b.nt)", "whenLine(x.b) + __gm(x.b) + __sx(x.b) + noteRow(x.b.nt)")
rep(si, 'Check Signature', "p.type === 'block_actions' && action === 'bk_cancel') route = ROUTES.bk_cancel;",
    "p.type === 'block_actions' && (action === 'bk_cancel' || action === 'bk_cancel_s')) route = ROUTES.bk_cancel;   // v116: Cancel series")
rep(si, 'Mark Cancelling', "b.id, 'Cancelling…');",
    "b.id, (((p.actions || [])[0] || {}).action_id === 'bk_cancel_s') ? 'Cancelling this date and the later ones…' : 'Cancelling…');   // v116")

# To Cancel: a Cancel series tap -> every later date of the series (quiet), then the tapped one (the notices, "Also cancelled")
rep(si, 'To Cancel', """return [{ json: { event_id: b.id || '', booking_date: b.d || '', title: b.t || '', confirmed: true, requester: c.user,
  requester_name: me.name, authority: me.authority, department: me.department, mode: '', check_code: '', card_time: '', card_room: '',
  booking_time: b.s || '', my_emails: me.emails || '', people: peopleMap(_data) } }];   // v88: people""",
"""const base = { event_id: b.id || '', booking_date: b.d || '', title: b.t || '', confirmed: true, requester: c.user,
  requester_name: me.name, authority: me.authority, department: me.department, mode: '', check_code: '', card_time: '', card_room: '',
  booking_time: b.s || '', my_emails: me.emails || '', people: peopleMap(_data) };   // v88: people
// v116 (PENDING 118): Cancel series - the series' later dates, read by its id (List Series), each cancelled quietly (no Slack
// notice, no Google email, no #studio-m post), then the date tapped, whose notices say "Also cancelled: …". Earlier dates stay.
// The series could not be read (or more than one page): nothing is cancelled - a call that refuses (confirmed: false) says so.
const _sr = ((p.actions || [])[0] || {}).action_id === 'bk_cancel_s' && """ + SR + """.test(String(b.sr || ''));
if (!_sr) return [{ json: base }];
let L = null; try { L = $('List Series').first().json; } catch (e) { L = null; }
if (!L || !Array.isArray(L.items) || L.nextPageToken || L.error) return [{ json: Object.assign({}, base, { event_id: '', title: '', booking_date: '', confirmed: false, series: true, series_fail: true }) }];
const _mn = e => { const sd = e.start && e.start.dateTime; if (!sd) return { d: String((e.start && e.start.date) || ''), hm: '' };
  const x = new Date(Date.parse(sd) + 8 * 3600000); return { d: x.toISOString().slice(0, 10), hm: x.toISOString().slice(11, 16) }; };
const _DS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], _MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const _dsh = d => { const x = new Date(d + 'T12:00:00Z'); return _DS[x.getUTCDay()] + ', ' + _MS[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
const later = L.items.filter(e => e && e.id && e.id !== b.id && e.status !== 'cancelled' && ((e.extendedProperties || {}).private || {}).jseries === b.sr && _mn(e).d >= String(b.d || ''))
  .sort((x, y) => String((x.start || {}).dateTime || (x.start || {}).date).localeCompare(String((y.start || {}).dateTime || (y.start || {}).date)));
const _ds = later.map(e => _mn(e).d);
const more = later.length ? later.length + ' later date' + (later.length === 1 ? '' : 's') + ' (' + _dsh(_ds[0]) + (later.length > 1 ? ' – ' + _dsh(_ds[_ds.length - 1]) : '') + ')' : '';
return later.map(e => ({ json: Object.assign({}, base, { event_id: e.id, booking_date: _mn(e).d, title: e.summary || '', booking_time: _mn(e).hm, quiet: true, series: true }) }))
  .concat([{ json: Object.assign({}, base, { quiet: false, series: true, series_more: more }) }]);""")

# After Cancel: the series' result in the message - the tapped row says Cancelled + how many later dates, the later dates' rows go
rep(si, 'After Cancel', "if (ok) {\n  blocks = blocks.filter(x => x.block_id !== 'bka_' + b.id && x.block_id !== 'bkn_' + b.id);",
"""// v116 (PENDING 118): Cancel series - every result, paired with To Cancel's items (the later dates, then the date tapped)
let _TC = []; try { _TC = $('To Cancel').all().map(i => i.json || {}); } catch (e) { _TC = []; }
if (_TC.length && _TC[_TC.length - 1].series === true) {
  const _R = (function () { try { return $('Cancel').all().map(i => i.json || {}); } catch (e) { return []; } })();
  const _DS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], _MS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const _dsh = d => { const x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? d : _DS[x.getUTCDay()] + ', ' + _MS[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
  const _rm = id => { blocks = blocks.filter(x => ['bk_', 'bka_', 'bkn_', 'bkw_', 'rsvp_q~', 'rsvp~'].every(k => x.block_id !== k + id)); };
  const _w = t => { const i = blocks.findIndex(x => x.block_id === 'bk_' + b.id); blocks.splice(i === -1 ? blocks.length : i + 1, 0, { type: 'context', block_id: 'bkw_' + b.id, elements: [{ type: 'mrkdwn', text: '⚠️ ' + t }] }); };
  const _last = _R[_TC.length - 1] || {};
  let _ok = false;
  if (_TC[_TC.length - 1].series_fail) _w('The series couldn’t be read, so nothing was cancelled. Try again in a moment.');
  else {
    const done = [], left = [];
    _TC.slice(0, -1).forEach((t, k) => { const rr = _R[k] || {}; if (rr.status === 'CANCELLED') { done.push(t.booking_date); _rm(t.event_id); } else left.push(t.booking_date); });
    _ok = _last.status === 'CANCELLED';
    if (_ok) {
      blocks = blocks.filter(x => x.block_id !== 'bka_' + b.id && x.block_id !== 'bkn_' + b.id && x.block_id !== 'bkw_' + b.id);
      const more = done.length ? '\\n_Also cancelled: ' + done.length + ' later date' + (done.length === 1 ? '' : 's') + ' (' + _dsh(done[0]) + (done.length > 1 ? ' – ' + _dsh(done[done.length - 1]) : '') + ')._' : '';
      const row = { type: 'section', block_id: 'bk_' + b.id, text: { type: 'mrkdwn', text: (bkCard(b, '❌ *Cancelled.*') + more).slice(0, 2900) } };
      const i = blocks.findIndex(x => x.block_id === 'bk_' + b.id);
      if (i !== -1) blocks[i] = row; else blocks.push(row);
      blocks = dropLead(blocks);
      if (!blocks.some(x => x.block_id === 'my_nav' || x.block_id === 'nav' || (x.elements || []).some(e => e.action_id === 'open_book' || e.action_id === 'my_bookings'))) blocks.push(NAV('Book a room'));
    } else _w('This date wasn’t cancelled: ' + ({ NOT_YOURS: 'only the booker, engineer or arranger can cancel it.', NOT_ON_CALENDAR: 'it isn’t on the calendar any more.' }[_last.reason] || 'try again in a moment.')
      + (done.length ? ' ' + done.length + ' later date' + (done.length === 1 ? ' was' : 's were') + ' cancelled.' : ''));
    if (left.length) _w('Not cancelled: ' + left.slice(0, 12).map(_dsh).join(', ') + (left.length > 12 ? ' and ' + (left.length - 12) + ' more' : '') + '. Check *My bookings*.');
  }
  return [{ json: { ok: _ok, channel: (p.container && p.container.channel_id) || (p.channel && p.channel.id) || '', ts: (p.container && p.container.message_ts) || '',
    blocks: blocks.slice(0, 50), text: msg.text || (_ok ? 'Cancelled' : 'Not cancelled') } }];
}
if (ok) {
  blocks = blocks.filter(x => x.block_id !== 'bka_' + b.id && x.block_id !== 'bkn_' + b.id);""")

# Timing Sample: a Cancel series run is timed per date under its own scenario ("cancel-series"), not as one cancel
rep(si, 'Timing Sample', "if (!k) return []; scenario = 'cancel'; }",
    "if (!k) return []; scenario = 'cancel';\n"
    "  try { const _tc = $('To Cancel').all().map(i => i.json || {}); if (_tc.length && _tc[_tc.length - 1].series === true) { scenario = 'cancel-series'; n = _tc.length; } } catch (e) {} }   // v116")

# Get Message C2 reads the message once (Cancel answers once per date of a series)
node(si, 'Get Message C2')['executeOnce'] = True

# New nodes: Read Cache 5 -> Series Cancel? -> (true) Series Query -> List Series -> To Cancel ; (false) To Cancel
tc = node(si, 'To Cancel'); x0, y0 = tc['position']
gcal = copy.deepcopy(node(si, 'List My Events')['credentials'])
B = "(function(){ try { const p = $('Read Request').first().json.payload || {}; const a = (p.actions || [])[0] || {}; return { a: a.action_id || '', b: JSON.parse(a.value || '{}') }; } catch (e) { return { a: '', b: {} }; } })()"
si['nodes'] += [
    {'parameters': {'conditions': {'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 2},
        'conditions': [{'id': str(uuid.uuid4()), 'leftValue': "={{ (function(){ const r = " + B + "; return r.a === 'bk_cancel_s' && " + SR + ".test(String(r.b.sr || '')) && /^\\d{4}-\\d{2}-\\d{2}$/.test(String(r.b.d || '')); })() }}",
                        'rightValue': True, 'operator': {'type': 'boolean', 'operation': 'true', 'singleValue': True}}], 'combinator': 'and'}, 'options': {}},
     'id': str(uuid.uuid4()), 'name': 'Series Cancel?', 'type': 'n8n-nodes-base.if', 'typeVersion': 2, 'position': [x0 - 220, y0 + 200]},
    {'parameters': {'jsCode': "// v116 (PENDING 118): the series' events from the date tapped to its last date, by the series id on them (Book Session v143)\n"
        "const r = " + B + ";\n"
        "const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);\n"
        "const last = /^\\d{4}-\\d{2}-\\d{2}$/.test(String(r.b.sl || '')) && r.b.sl >= r.b.d ? r.b.sl : add(r.b.d, 200);\n"
        "const q = 'privateExtendedProperty=' + encodeURIComponent('jseries=' + r.b.sr) + '&singleEvents=true&orderBy=startTime&maxResults=250'\n"
        "  + '&timeMin=' + encodeURIComponent(r.b.d + 'T00:00:00+08:00') + '&timeMax=' + encodeURIComponent(add(last, 2) + 'T00:00:00+08:00');\n"
        "return [{ json: { url: 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent('" + CAL + "') + '/events?' + q } }];"},
     'id': str(uuid.uuid4()), 'name': 'Series Query', 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': [x0 - 20, y0 + 200]},
    {'parameters': {'url': '={{ $json.url }}', 'authentication': 'predefinedCredentialType', 'nodeCredentialType': 'googleCalendarOAuth2Api', 'options': {}},
     'id': str(uuid.uuid4()), 'name': 'List Series', 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [x0 + 180, y0 + 200],
     'credentials': gcal, 'onError': 'continueRegularOutput', 'alwaysOutputData': True},
]
con = si['connections']
assert [x['node'] for x in con['Read Cache 5']['main'][0]] == ['To Cancel']
con['Read Cache 5']['main'][0] = [{'node': 'Series Cancel?', 'type': 'main', 'index': 0}]
con['Series Cancel?'] = {'main': [[{'node': 'Series Query', 'type': 'main', 'index': 0}], [{'node': 'To Cancel', 'type': 'main', 'index': 0}]]}
con['Series Query'] = {'main': [[{'node': 'List Series', 'type': 'main', 'index': 0}]]}
con['List Series'] = {'main': [[{'node': 'To Cancel', 'type': 'main', 'index': 0}]]}
save(si, 'slack-interactions-v116.json', 'v116 (cancel series)')

# ---------------------------------------------------------------- main v313
mn = load('imported/project-jessie-v312-imported.json')
helpers(mn, 2, 1, 2, 'function bkButtons(b, n) {')
rep(mn, 'Mine Reply', "whenLine(b) + __gm(b) + noteRow(b.nt)", "whenLine(b) + __gm(b) + __sx(b) + noteRow(b.nt)")
save(mn, 'project-jessie-v313.json', 'v313 (cancel series)')
