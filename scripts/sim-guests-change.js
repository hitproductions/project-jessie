#!/usr/bin/env node
// Guests on the Change form (Howard, 14 Dec, PENDING 177): "add editing guests during Change booking! retain the ones already
// selected when the form opens". Slack Interactions v109 (the fields, filled in; what the change sends) and Move v59 (the list
// set; new guests invited + RSVP, removed told, the rest told only when more than the guests changed).
//   node scripts/sim-guests-change.js [slack-interactions v109] [move-booking v59]
// Every name, email and Slack id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v112.json'), MV = L(process.argv[3], 'workflows/move-booking-v62.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + node(w, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const j1 = async (...a) => ((await run(...a))[0] || {}).json;
const FX = require('./sim-fixture-rooms.js');
const P = (id, name, dept, email, alt) => ({ id: 'r' + id, fields: Object.assign({ Name: name, Initials: name.split(' ').map(x => x[0]).join(''), 'Slack User ID': id, Department: [dept], Info: 'Account Manager' },
  email ? { Email: email } : {}, alt ? { 'Alt email': alt } : {}) });
const BOOKERS = [P('UBOOK01', 'Booker Person', 'Sales & Accounts', 'booker@example.com'), P('UANA01', 'Ana Guest', 'Marketing', 'ana@example.com'),
  P('UBEN01', 'Ben Guest', 'Business Development', 'ben@example.com', 'ben.alt@example.com'), P('UNOEM1', 'No Email', 'Marketing'), P('UCAT01', 'Cat Guest', 'Music', 'cat@example.com')];
const ST = t => ({ id: 'st-' + t, fields: { Type: t, 'Room Requirements': '', Priority: [], 'Last Resort': [], 'Engineer Role Required': [] } });
const types = FX.sessionTypes.filter(x => !/^(Meeting|Event)$/.test(x.fields.Type)).concat([ST('Meeting'), ST('Event')]);
const DATA = { rooms: FX.rooms, sessionTypes: types, bookers: BOOKERS };
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify(DATA) } }];
const LIKHA = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com', KATHA = 'c_1881169pcpn12gsnm6i7sc0gjk7gk@resource.calendar.google.com';
const blk = (v, id) => v.blocks.find(b => b.block_id === id);
const ids = v => v.blocks.map(b => b.block_id).filter(Boolean);
const fns = new Function('$', node(SI, 'Render My Bookings').parameters.jsCode.replace(/\n(const|let) [A-Za-z_]+ = \$\([\s\S]*$/, '') + '\nreturn { bkValue, toBk: typeof evToBk === "function" ? evToBk : null };')(() => wrap([]));
const bkValue = fns.bkValue;
const stateOf = (view, change) => { const values = {}; for (const b of view.blocks || []) { if (b.type !== 'input' || !b.element) continue; const el = b.element, a = el.action_id, x = {};
    if (el.type === 'plain_text_input') x.value = el.initial_value != null ? el.initial_value : null; else if (el.type === 'datepicker') x.selected_date = el.initial_date || null;
    else if (el.type === 'static_select') x.selected_option = el.initial_option || null; else if (el.type === 'multi_static_select' || el.type === 'checkboxes') x.selected_options = el.initial_options || []; else continue;
    values[b.block_id] = { [a]: x }; }
  for (const k of Object.keys(change || {})) { const [bl, a, f] = k.split('.'); values[bl] = values[bl] || {}; values[bl][a] = Object.assign({}, values[bl][a] || {}, { [f]: change[k] }); } return values; };
const open = async bv => (await j1(SI, 'Build Change', [], { 'Check Signature': [{ json: { triggerId: 'T1', user: 'UBOOK01' } }], 'Read Cache 6': cache,
  'Read Request': [{ json: { payload: { actions: [{ action_id: 'bk_change', value: bv }], container: { channel_id: 'D1', message_ts: '1.1' } } } }] })).view;
const submit = async (vw, change) => j1(SI, 'Read Change', [], { 'Check Signature': [{ json: { user: 'UBOOK01' } }], 'Read Cache 10': cache, 'Timings 10': [],
  'Read Request': [{ json: { payload: { view: { id: 'V1', private_metadata: vw.private_metadata, state: { values: stateOf(vw, change) } } } } }] });
const opt = v => ({ text: { type: 'plain_text', text: v }, value: v });
const BK = { id: 'evm1', d: '2026-12-16', s: '10:00', e: '11:00', r: 'Likha', t: 'LIKHA - Weekly sync', st: 'Meeting', mt: 0 };

(async () => {
  console.log('Who is invited - on every booking, on the Change button');
  const EV = { id: 'evm1', summary: 'LIKHA - Weekly sync', description: 'Booked by: Booker Person | ref: UBOOK01\nSType: Meeting', start: { dateTime: '2026-12-16T10:00:00+08:00' }, end: { dateTime: '2026-12-16T11:00:00+08:00' },
    attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }, { email: 'Ana@Example.com', responseStatus: 'accepted' }, { email: 'kdc@example.com', self: true },
      { email: 'maker@example.com', organizer: true }, { email: 'client@outside.example' }] };
  const H = SI.nodes.filter(n => /g: \(e\.attendees \|\| \[\]\)\.filter\(a => a && a\.email && !a\.self && !a\.organizer/.test(n.parameters.jsCode || ''));
  ok((H.length === 14 || H.length === 15) && H.every(n => (n.parameters.jsCode.match(/g: \(e\.attendees \|\| \[\]\)/g) || []).length === 2), 'every node that turns an event into a booking (14, timed and all day) reads who is invited', H.length);
  const gOf = new Function('e', 'return ' + node(SI, 'Render My Bookings').parameters.jsCode.match(/g: (\(e\.attendees \|\| \[\]\)[^\n]*?\.join\(','\))/)[1]);
  ok(gOf(EV) === 'ana@example.com,client@outside.example', 'the guests: not the room, not the calendar itself, not the organizer; lower case', gOf(EV));
  ok(JSON.parse(bkValue(Object.assign({}, BK, { g: 'ana@example.com' }))).g === 'ana@example.com', 'a meeting: g on the Change button');
  ok(JSON.parse(bkValue(Object.assign({}, BK, { g: '' }))).g === '', 'a meeting with no guests: g "" (known: nobody)');
  ok(!('g' in JSON.parse(bkValue(Object.assign({}, BK, { st: 'VO Recording', r: 'Studio 7', t: 'KUBA / X / HL', g: '' })))), 'a studio booking with no guests: no g (the value as before)');
  const big = Object.assign({}, BK, { g: Array.from({ length: 120 }, (_, i) => 'person' + i + '@example.com').join(','), nt: 'Agenda: things' });
  const vb = JSON.parse(bkValue(big));
  ok(!('g' in vb) && vb.nt === 'Agenda: things' && bkValue(big).length <= 2000, 'too many to fit: g left off, the note kept (the form then only adds)', bkValue(big).length);
  ok(SI.nodes.filter(n => /if \(s\.length > 2900 && meta && meta\.b && 'g' in meta\.b\)/.test(n.parameters.jsCode || '')).length >= 6,   /* 7 since SI v117 (Later Plan) */ 'the Change form\'s metadata drops g after the note when too long (6 nodes)');

  console.log('The Change form opens with who is invited');
  let v = await open(bkValue(Object.assign({}, BK, { g: 'ana@example.com,ben.alt@example.com,client@outside.example' })));
  const gb = blk(v, 'det_guests'), ge = blk(v, 'det_guest_emails');
  ok(gb && gb.optional && gb.element.type === 'multi_static_select' && gb.element.action_id === 'det_guests_pick' && gb.element.initial_options.map(o => o.value).join() === 'UANA01,UBEN01',
     'Guests: the people in Bookers already picked (Ben invited by his Alt email too)', gb && gb.element.initial_options);
  ok(ge && ge.optional && ge.element.initial_value === 'client@outside.example', 'Other guests (emails): the outside guest typed in', ge && ge.element);
  ok(/New guests get the invite/.test(gb.hint.text) && /take off is told/.test(gb.hint.text), 'hint: new guests invited, anyone taken off told', gb.hint);
  ok(ids(v).join().includes('det_title,det_guests,det_guest_emails,det_meet,det_notes'), 'order: title, Guests, Other guests, Video call, Note (as on Book a room)', ids(v));
  ok(gb.element.options.map(o => o.text.text).join() === 'Ana Guest,Ben Guest,Booker Person,Cat Guest,No Email', 'everyone in Bookers, by name');
  v = await open(bkValue(Object.assign({}, BK, { g: '' })));
  ok(!blk(v, 'det_guests').element.initial_options && !('initial_value' in blk(v, 'det_guest_emails').element), 'nobody invited: both empty');
  const vOld = await open(JSON.stringify({ id: 'evm1', d: BK.d, s: BK.s, e: BK.e, r: BK.r, t: BK.t, st: 'Meeting' }));
  ok(!blk(vOld, 'det_guests').element.initial_options && /Anyone already invited stays/.test(blk(vOld, 'det_guests').hint.text), 'an older button (does not say): empty, "Anyone already invited stays – add people here."');
  ok(!blk(await open(bkValue(Object.assign({}, BK, { st: 'VO Recording', r: 'Studio 7', t: 'KUBA / X / HL' }))), 'det_guests'), 'a studio booking: no guest fields');

  console.log('What the change sends');
  const vK = await open(bkValue(Object.assign({}, BK, { g: 'ana@example.com,ben.alt@example.com,client@outside.example' })));
  let r = await submit(vK, {});
  ok(r.valid === false && /Nothing changed/.test(JSON.stringify(r.answer)), 'nothing touched: "Nothing changed." (Ben\'s Alt email is not a change)');
  r = await submit(vK, { 'det_guests.det_guests_pick.selected_options': [opt('UBEN01')] });
  ok(r.valid && r.newDetails && r.newDetails.Guests === 'ben.alt@example.com,client@outside.example', 'Ana taken off: Guests = the rest (Ben with the email he was invited with)', r.newDetails);
  r = await submit(vK, { 'det_guests.det_guests_pick.selected_options': [opt('UANA01'), opt('UBEN01'), opt('UCAT01')] });
  ok(r.valid && r.newDetails.Guests === 'ana@example.com,ben.alt@example.com,cat@example.com,client@outside.example', 'Cat added (her Bookers email)', r.newDetails);
  r = await submit(vK, { 'det_guest_emails.det_guest_emails_in.value': 'client@outside.example, new.person@outside.example' });
  ok(r.valid && /new\.person@outside\.example/.test(r.newDetails.Guests), 'an outside guest typed: added', r.newDetails);
  r = await submit(vK, { 'det_guest_emails.det_guest_emails_in.value': null });
  ok(r.valid && r.newDetails.Guests === 'ana@example.com,ben.alt@example.com', 'the outside guest cleared: taken off', r.newDetails);
  r = await submit(vK, { 'det_guests.det_guests_pick.selected_options': [opt('UANA01'), opt('UNOEM1')] });
  ok(r.valid === false && /No email on file for No Email/.test(JSON.stringify(r.answer)), 'someone with no email: "No email on file … type it under Other guests"', r.answer);
  r = await submit(vK, { 'det_guest_emails.det_guest_emails_in.value': 'client@outside.example, broken@x' });
  ok(r.valid === false && /Check this email: broken@x/.test(JSON.stringify(r.answer)), 'a broken email: "Check this email"', r.answer);
  r = await submit(vK, { 'start.start_pick.selected_option': { text: { type: 'plain_text', text: '1:00 PM' }, value: '13:00' }, 'end.end_pick.selected_option': { text: { type: 'plain_text', text: '2:00 PM' }, value: '14:00' } });
  ok(r.valid && !(r.newDetails && ('Guests' in r.newDetails || 'GuestsAdd' in r.newDetails)), 'a new time only: no guest change sent');
  r = await submit(vOld, { 'det_guests.det_guests_pick.selected_options': [opt('UCAT01')] });
  ok(r.valid && r.newDetails && r.newDetails.GuestsAdd === 'cat@example.com' && !('Guests' in r.newDetails), 'an older button: only additions (GuestsAdd) - nobody taken off', r.newDetails);
  r = await submit(vOld, { 'start.start_pick.selected_option': { text: { type: 'plain_text', text: '1:00 PM' }, value: '13:00' }, 'end.end_pick.selected_option': { text: { type: 'plain_text', text: '2:00 PM' }, value: '14:00' } });
  ok(r.valid && !(r.newDetails && 'GuestsAdd' in r.newDetails), 'an older button, nothing added: nothing sent');
  // the form back after a problem keeps what was picked / typed
  r = await submit(vK, { 'det_guests.det_guests_pick.selected_options': [opt('UCAT01')], 'det_guest_emails.det_guest_emails_in.value': 'broken@x' });
  const cv = new Function('$', node(SI, 'To Move').parameters.jsCode.replace(/\n(const|let) R = \$\('Read Change'\)[\s\S]*$/, '') + '\nreturn { changeView, roomLists };')(() => wrap([]));
  const back = cv.changeView(r.b, r.n, 'x', r.meta || { b: r.b }, cv.roomLists(DATA), { data: DATA, vals: r.d, open: true });
  ok(blk(back, 'det_guests').element.initial_options.map(o => o.value).join() === 'UCAT01' && blk(back, 'det_guest_emails').element.initial_value === 'broken@x', 'the form back after a problem: what was picked and typed, not the old list');

  console.log('Move v59: the guest list set');
  const REQ = { event_id: 'evm1', booking_date: '2026-12-16', title: 'LIKHA - Weekly sync', new_start_iso: '2026-12-16T10:00:00+08:00', new_end_iso: '2026-12-16T11:00:00+08:00',
    confirmed: true, requester: 'UBOOK01', authority: 'Standard', department: 'Marketing', requester_name: 'Booker Person', new_summary: '', new_rooms: '',
    people: JSON.stringify({ e: { 'ana@example.com': ['UANA01', 'Ana Guest'], 'ben.alt@example.com': ['UBEN01', 'Ben Guest'], 'ben@example.com': ['UBEN01', 'Ben Guest'], 'cat@example.com': ['UCAT01', 'Cat Guest'], 'booker@example.com': ['UBOOK01', 'Booker Person'] }, i: {} }) };
  const MEV = { id: 'evm1', status: 'confirmed', summary: 'LIKHA - Weekly sync', description: 'Booked by: Booker Person | ref: UBOOK01 | Dept: Marketing\nSType: Meeting',
    start: { dateTime: '2026-12-16T10:00:00+08:00' }, end: { dateTime: '2026-12-16T11:00:00+08:00' }, location: 'Likha', creator: { email: 'kdc@example.com' },
    attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }, { email: 'ana@example.com', responseStatus: 'accepted' }, { email: 'ben.alt@example.com', responseStatus: 'declined' },
      { email: 'maker@example.com', organizer: true, responseStatus: 'accepted' }, { email: 'client@outside.example', responseStatus: 'tentative' }, { email: 'kdc@example.com', self: true }] };
  const rv = (o, e2) => new Function('$', '$input', node(MV, 'Resolve Booking').parameters.jsCode)(n => wrap(n === 'When Executed by Another Workflow' ? [{ json: Object.assign({}, REQ, o) }] : n === 'Find By Title' ? [{ json: { items: [] } }] : []), wrap([{ json: { items: [e2 || MEV] } }]))[0].json;
  const ND = x => ({ new_details: JSON.stringify(x) });
  let m = rv(ND({ Guests: 'ben.alt@example.com,cat@example.com,client@outside.example' }));
  ok(m.verdict === 'CLEAR', 'a guests-only change goes through', m.reason || m.verdict);
  ok(JSON.stringify(m.attendees.map(a => [a.email, a.responseStatus || ''])) === JSON.stringify([[LIKHA, ''], ['ben.alt@example.com', 'declined'], ['cat@example.com', ''], ['client@outside.example', 'tentative'], ['maker@example.com', 'accepted']]),
     'the room; Ana off; Cat on (not answered); Ben and the client keep their answers; the organizer never taken off', m.attendees);
  ok(m.only_guests === true && m.guests.length === 0 && m.guests_added.map(g => g.id).join() === 'UCAT01' && m.guests_removed.map(g => g.id).join() === 'UANA01' && m.notify === true,
     'only the guests changed: Cat invited, Ana told, the rest not bothered', [m.only_guests, m.guests, m.guests_added, m.guests_removed]);
  m = rv(ND({ GuestsAdd: 'cat@example.com,ana@example.com' }));
  ok(m.attendees.map(a => a.email).join() === [LIKHA, 'ana@example.com', 'ben.alt@example.com', 'maker@example.com', 'client@outside.example', 'cat@example.com'].join() && m.guests_added.map(g => g.id).join() === 'UCAT01' && !m.guests_removed.length,
     'GuestsAdd: Cat added, everyone kept (Ana already there)', m.attendees.map(a => a.email));
  m = rv(Object.assign(ND({ Guests: 'ana@example.com,cat@example.com' }), { new_start_iso: '2026-12-16T14:00:00+08:00', new_end_iso: '2026-12-16T15:00:00+08:00' }));
  ok(m.only_guests === false && m.guests.map(g => g.id).join() === 'UANA01' && m.guests_removed.map(g => g.id).join() === 'UBEN01' && m.guests_added.map(g => g.id).join() === 'UCAT01',
     'a new time and new guests: Ana (stays) told of the change, Ben told he was taken off, Cat invited', [m.guests, m.guests_removed, m.guests_added]);
  ok(m.attendees.filter(a => !/resource/.test(a.email) && a.email !== 'maker@example.com').every(a => !a.responseStatus || a.responseStatus === 'needsAction'), '… and every answer back to not answered (a new time)');
  m = rv({});
  ok(m.attendees.length === 5 && !m.guests_added.length && !m.guests_removed.length && m.only_guests === false, 'no guest change: the list as before');

  console.log('Move v59: who is told');
  const brec = (co, cr) => new Function('$', node(MV, 'Build Recipients').parameters.jsCode)(n => wrap(n === 'Resolve Booking' ? [{ json: co }] : n === 'When Executed by Another Workflow' ? [{ json: { requester: 'UBOOK01', requester_name: 'Booker Person', booking_date: '2026-12-16' } }]
    : n === 'Create Replacement' ? [{ json: cr }] : [{ json: {} }])).map(i => i.json);
  let rec = brec(rv(ND({ Guests: 'ben.alt@example.com,cat@example.com,client@outside.example' })), { id: 'evm1', hangoutLink: 'https://meet.google.com/abc-defg-hij' });
  const cat = rec.find(x => x.to === 'UCAT01'), ana = rec.find(x => x.to === 'UANA01');
  ok(cat && /^Booker Person invited you to a meeting:/.test(cat.blocks[0].text.text) && cat.blocks[0].text.text.includes('meet.google.com/abc-defg-hij'), 'Cat: "Booker Person invited you to a meeting:" with the booking and the Meet link', cat && cat.blocks[0].text.text);
  const rq = cat.blocks.find(b => b.block_id === 'rsvp_q'), rb = cat.blocks.find(b => b.block_id === 'rsvp');
  ok(rq && rq.text.text === '*RSVP:*' && JSON.stringify(JSON.parse(rb.elements[0].value)) === JSON.stringify({ i: ['evm1'], e: 'cat@example.com', u: 'UCAT01' }), 'and the RSVP buttons (no "please answer again")', cat.blocks);
  ok(ana && /^You were taken off a meeting by Booker Person:/.test(ana.blocks[0].text.text) && !ana.blocks.some(b => b.block_id === 'rsvp'), 'Ana: "You were taken off a meeting by Booker Person:", no RSVP', ana && ana.blocks[0].text.text);
  const _eid = (id, em) => 'https://www.google.com/calendar/event?eid=' + Buffer.from(id + ' ' + em).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  ok(cat.blocks[0].text.text.includes('🗓️ View booking in <' + _eid('evm1', 'cat@example.com') + '|GCal>\n📞 Go to <https://meet.google.com/abc-defg-hij|Google Meet>'), 'Move v62: Cat\'s invite: "View booking in GCal" (her copy) above the Meet line', cat.blocks[0].text.text);
  ok(!/GCal/.test(ana.blocks[0].text.text), 'Move v62: taken off: no link');
  ok(!rec.find(x => x.to === 'UBEN01'), 'Ben (stays, only the guests changed): not messaged');
  rec = brec(rv(Object.assign(ND({ Guests: 'ana@example.com,cat@example.com' }), { new_start_iso: '2026-12-16T14:00:00+08:00', new_end_iso: '2026-12-16T15:00:00+08:00' })), { id: 'evm2' });
  ok(/was moved by/.test(rec.find(x => x.to === 'UANA01').blocks[0].text.text) && /please answer again/.test(JSON.stringify(rec.find(x => x.to === 'UANA01').blocks))
     && /taken off/.test(rec.find(x => x.to === 'UBEN01').blocks[0].text.text) && /invited you/.test(rec.find(x => x.to === 'UCAT01').blocks[0].text.text), 'with a new time: moved + RSVP again / taken off / invited');
  const rm = await j1(MV, 'Return Moved', [], { 'Resolve Booking': [{ json: m }], 'Create Replacement': [{ json: { id: 'evm2', attendees: [{ email: LIKHA, resource: true }, { email: 'Ana@example.com' }, { email: 'maker@example.com', organizer: true }, { email: 'x@y.example', self: true }] } }] });
  ok(JSON.stringify(rm.guest_emails) === '["ana@example.com"]', 'Return Moved: the guests now on it (guest_emails)', rm.guest_emails);

  console.log('Slack Interactions: the cards');
  const am = node(SI, 'After Move').parameters.jsCode;
  ok(/g: Array\.isArray\(r\.guest_emails\) \? r\.guest_emails\.join\(','\) : b\.g[ ,}]/.test(am) && /const card = bkCard\(nb, '✅ \*Changed\.\*'\) \+ _gN \+/.test(am) && /readCache\(\$\('Read Cache 7'\)/.test(am.slice(am.indexOf('const _gN'), am.indexOf('const _gN') + 400)),
     'the Changed card: "Guests: …" (names from Bookers), its Change button knows the new list');
  const ab = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'evm1', title: 'LIKHA - Weekly sync' } }], { 'Read Step 2': [{ json: { s: { kind: 'meeting', purpose: 'Meeting', date: '2026-12-16', t0: '10:00', t1: '11:00', when: 'x · y' }, guests: 'ana@example.com,client@outside.example', guestNames: 'Ana Guest, client@outside.example', room: 'Likha', viewId: 'V1', channel: 'D1' } }],
    'After Prepare': [{ json: { F: { Room: 'Likha' }, book: { description: '', start_iso: '2026-12-16T10:00:00+08:00', end_iso: '2026-12-16T11:00:00+08:00' } } }] });
  const bc = [].concat(ab.blocks || []).reduce((a, b) => a.concat(b.elements || []), []).find(e => e.action_id === 'bk_change');
  ok(JSON.parse(bc.value).g === 'ana@example.com,client@outside.example', 'the Booked card\'s Change button knows who was invited', bc.value);

  console.log('📞 Go to Google Meet (Howard, 14 Dec)');
  const LINK = 'https://meet.google.com/abc-defg-hij', L2 = 'https://meet.google.com/xyz-uvwx-rst', GL = 'https://www.google.com/calendar/event?eid=ZXZtMQ';
  const abM = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'evm1', title: 'LIKHA - Weekly sync', hangout_link: LINK, html_link: GL } }], { 'Read Step 2': [{ json: { s: { kind: 'meeting', purpose: 'Meeting', date: '2026-12-16', t0: '10:00', t1: '11:00', when: 'x · y' }, guests: 'ana@example.com', guestNames: 'Ana Guest', room: 'Likha', viewId: 'V1', channel: 'D1' } }],
    'After Prepare': [{ json: { F: { Room: 'Likha' }, book: { description: 'Booked by: Booker Person | ref: UBOOK01\nAgenda: things', meet: '1', start_iso: '2026-12-16T10:00:00+08:00', end_iso: '2026-12-16T11:00:00+08:00' } } }] });
  ok(abM.text.endsWith('\n\n📞 Go to <' + LINK + '|Google Meet>') && !/Join>|\*Google Meet:\*/.test(abM.text), 'the card\'s text (the guests\' invite): "📞 Go to Google Meet" at the end - only "Google Meet" the link', abM.text);
  ok(abM.blocks[0].text.text.endsWith('\n\n🗓️ View booking in <' + GL + '|GCal>\n📞 Go to <' + LINK + '|Google Meet>') && (abM.blocks[0].text.text.match(/📞/g) || []).length === 1, 'the Booked card: the Meet line UNDER the GCal line', abM.blocks[0].text.text);
  const nbM = (await run(SI, 'Booked Notices', [{ json: {} }], { 'Read Step 2': [{ json: { s: { requester: 'UBOOK01', kind: 'meeting', purpose: 'Meeting' }, guestIds: 'UANA01', guests: 'ana@example.com' } }], 'Read Cache 3': cache, 'After Book': [{ json: abM }] })).map(x => x.json);
  const nAna = nbM.find(x => /would notify Ana|^👋/.test(x.text) && JSON.stringify(x.blocks).includes('UANA01')) || nbM[0];
  ok(nAna && nAna.blocks[0].text.text.includes('📞 Go to <' + LINK + '|Google Meet>') && /🗓️ View booking in <https:\/\/www\.google\.com\/calendar\/event\?eid=[A-Za-z0-9_-]+\|GCal>\n📞 Go to/.test(nAna.blocks[0].text.text), 'the guest\'s invite has the Meet link, under their own "View booking in GCal" (v112)', nAna && nAna.blocks[0].text.text);
  const abN = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'evm1', title: 'LIKHA - Weekly sync', html_link: GL } }], { 'Read Step 2': [{ json: { s: { kind: 'meeting', purpose: 'Meeting', date: '2026-12-16', t0: '10:00', t1: '11:00' }, room: 'Likha', viewId: 'V1', channel: 'D1' } }],
    'After Prepare': [{ json: { F: { Room: 'Likha' }, book: { description: '', start_iso: '2026-12-16T10:00:00+08:00', end_iso: '2026-12-16T11:00:00+08:00' } } }] });
  ok(!/📞/.test(abN.blocks[0].text.text) && /\n\n🗓️ View booking in/.test(abN.blocks[0].text.text), 'no Meet: no line, the GCal line as before');
  const conv = new Function('$', node(SI, 'Render My Bookings').parameters.jsCode.replace(/\n(const|let) [A-Za-z_]+ = \$\([\s\S]*$/, '') + '\nreturn { bkCard };')(() => wrap([]));
  ok(conv.bkCard(Object.assign({}, BK, { ml: LINK }), 'x').endsWith('\n📞 Go to <' + LINK + '|Google Meet>'), 'My bookings: "📞 Go to Google Meet"');
  const amS = node(SI, 'After Move').parameters.jsCode;
  ok(amS.includes("(_links ? _links + '\\n' : '\\n\\n') + '📞 Go to <' + r.hangout_link + '|Google Meet>'"), 'the Changed card: the Meet line UNDER the GCal line');
  const brM = brec(rv(ND({ Guests: 'ana@example.com,cat@example.com' })), { id: 'evm1', hangoutLink: LINK });
  ok(brM.filter(x => /^U(ANA|CAT)01$/.test(x.to)).every(x => /\|GCal>\n📞 Go to </.test(x.blocks[0].text.text) && x.blocks[0].text.text.includes('📞 Go to <' + LINK + '|Google Meet>')) && !JSON.stringify(brM).includes('|Join>'), 'Move\'s guest messages: "📞 Go to Google Meet" under "View booking in GCal" (v62)');
  const sbs = (links, dates) => j1(SI, 'After Book Series', [{ json: { status: 'BOOKED_SERIES', booked: dates, skipped: [], failed: [] } }],
    { 'Read Series Confirm': [{ json: { key: 'k', meta: { channel: 'D1', time: '10:00-11:00' }, user: 'UBOOK01', viewId: 'V3' } }], 'To Book Series': [{ json: { go: true, title: 'LIKHA - Weekly sync', rooms: 'Likha', description: '' } }],
      'Book Series': [{ json: { event_ids: dates.map((d, i) => 'e' + i), meet_links: links } }], 'Read Cache 8': cache });
  let X = await sbs([LINK, L2], ['2026-12-16', '2026-12-23']);
  ok(X.text.includes('📞 Go to Google Meet: <' + LINK + '|Wed, Dec 16> · <' + L2 + '|Wed, Dec 23>'), 'a series: each date\'s own link', X.text);
  X = await sbs([LINK, LINK], ['2026-12-16', '2026-12-23']);
  ok(X.text.includes('\n\n📞 Go to <' + LINK + '|Google Meet>'), 'a series with one link: one line');
  X = await sbs(Array.from({ length: 14 }, (_, i) => 'https://meet.google.com/aaa-bbbb-c' + String.fromCharCode(97 + i)), Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2027, 0, 4 + i)).toISOString().slice(0, 10)));
  ok(/ · \+2 more in My bookings/.test(X.text) && (X.text.match(/meet\.google\.com/g) || []).length === 12, 'a long series: 12 dates, then "+2 more in My bookings"');
  X = await sbs(['', ''], ['2026-12-16', '2026-12-23']);
  ok(!/📞/.test(X.text), 'a series with no Meet: no line');

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
