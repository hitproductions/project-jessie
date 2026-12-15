#!/usr/bin/env node
// The booker on their own meeting (Howard, 14 Dec, PENDING 177): Book Session v142 adds a meeting's / an event's booker as a
// guest, Attending; Slack Interactions v111 sends the emails it needs and keeps the booker out of Guests on Change; Move v61
// and Cancel v43 never ask them to RSVP, take them off or tell them twice.
//   node scripts/sim-booker-guest.js [book-session v142] [slack-interactions v111] [move v61] [cancel v43]
// Every name, email and Slack id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const BS = L(process.argv[2], 'workflows/book-session-v142.json'), SI = L(process.argv[3], 'workflows/slack-interactions-v111.json');
const MV = L(process.argv[4], 'workflows/move-booking-v63.json'), CX = L(process.argv[5], 'workflows/cancel-booking-v43.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + node(w, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const j1 = async (...a) => ((await run(...a))[0] || {}).json;
const expr = (e, outs) => new Function('$', 'return ' + e.replace(/^=\{\{\s*/, '').replace(/\s*\}\}$/, ''))(n => wrap(outs[n] || []));
const FX = require('./sim-fixture-rooms.js');
const P = (id, name, dept, email, alt) => ({ id: 'r' + id, fields: Object.assign({ Name: name, Initials: name.split(' ').map(x => x[0]).join(''), 'Slack User ID': id, Department: [dept], Info: 'Account Manager' },
  email ? { Email: email } : {}, alt ? { 'Alt email': alt } : {}) });
const BOOKERS = [P('UBOOK01', 'Booker Person', 'Sales & Accounts', 'booker@example.com', 'booker.alt@example.com'), P('UANA01', 'Ana Guest', 'Marketing', 'ana@example.com'), P('UNOEM1', 'No Email', 'Marketing')];
const ST = t => ({ id: 'st-' + t, fields: { Type: t, 'Room Requirements': '', Priority: [], 'Last Resort': [], 'Engineer Role Required': [] } });
const DATA = { rooms: FX.rooms, sessionTypes: FX.sessionTypes.filter(x => !/^(Meeting|Event)$/.test(x.fields.Type)).concat([ST('Meeting'), ST('Event')]), bookers: BOOKERS };
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify(DATA) } }];
const LIKHA = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com', CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com';
const ALLB = BOOKERS.map(b => ({ json: { fields: b.fields } }));

(async () => {
  console.log('Book Session v142: the booker on their meeting, Attending');
  const cond = node(BS, 'Studio M?').parameters.conditions.conditions[0].leftValue;
  const T0 = { rooms: 'Likha', start_iso: '2026-12-16T10:00:00+08:00', end_iso: '2026-12-16T11:00:00+08:00', session_type: 'Meeting', guests: '' };
  for (const t of ['Meeting', 'Event']) ok(expr(cond, { 'When Executed by Another Workflow': [{ json: Object.assign({}, T0, { session_type: t }) }] }) === true, t + ' (no Meet): the HTTP create (the only one that can set an answer)');
  ok(expr(cond, { 'When Executed by Another Workflow': [{ json: Object.assign({}, T0, { session_type: 'VO Recording', rooms: 'Studio 7' }) }] }) === false, 'a studio session: the Google Calendar node, as before');
  const CC = { final_description: 'Booked by: Booker Person | ref: UBOOK01 | Dept: Sales & Accounts', final_summary: 'LIKHA - Weekly sync', final_color: '5', final_start: T0.start_iso, final_end: T0.end_iso };
  const sme = (T, all, cc) => j1(BS, 'Studio M Event', [], { 'When Executed by Another Workflow': [{ json: T }], 'Check Conflicts': [{ json: cc || CC }], 'All Bookers': all || ALLB });
  let e = await sme(T0);
  ok(JSON.stringify(e.body.attendees) === JSON.stringify([{ email: LIKHA }, { email: 'booker@example.com', responseStatus: 'accepted' }]), 'no guests: the room and the booker (Bookers Email), Attending', e.body.attendees);
  ok(e.send === 'none', '… and nobody emailed (sendUpdates none) - it is simply on their calendar');
  e = await sme(Object.assign({}, T0, { guests: 'ana@example.com' }));
  ok(e.body.attendees.map(a => a.email + (a.responseStatus ? ':' + a.responseStatus : '')).join() === LIKHA + ',ana@example.com,booker@example.com:accepted' && e.send === 'all', 'with a guest: the guest (not answered) and the booker (Attending); the invites sent', e.body.attendees);
  e = await sme(Object.assign({}, T0, { guests: 'ana@example.com,booker.alt@example.com' }));
  ok(e.body.attendees.filter(a => /booker/.test(a.email)).length === 1 && e.body.attendees.find(a => a.email === 'booker.alt@example.com').responseStatus === 'accepted', 'the booker typed themselves as a guest (Alt email): that one, Attending - not twice', e.body.attendees);
  e = await sme(Object.assign({}, T0, { session_type: 'Event' }));
  ok(e.body.attendees.some(a => a.email === 'booker@example.com' && a.responseStatus === 'accepted'), 'an event: the same');
  e = await sme(Object.assign({}, T0, { session_type: 'VO Recording', rooms: 'Studio 7' }), ALLB, Object.assign({}, CC, { final_summary: 'KUBA / X / BP' }));
  ok(!e.body.attendees.some(a => /@example\.com/.test(a.email)), 'a studio session sent this way (Studio M / a Meet): no booker added');
  e = await sme(T0, [{ json: { fields: { Name: 'Booker Person', 'Slack User ID': 'UBOOK01' } } }]);
  ok(e.body.attendees.length === 1, 'no email on file: nothing added, no error');
  e = await sme(T0, null, Object.assign({}, CC, { final_description: 'Booked by: Booker Person' }));
  ok(e.body.attendees.length === 1, 'no ref: on it: nothing added');
  ok(/'Slack User ID': f\['Slack User ID'\] \|\| '', Email: f\.Email \|\| '', 'Alt email': f\['Alt email'\] \|\| ''/.test(node(SI, 'Read Step 2').parameters.jsCode)
     && /'Slack User ID': f\['Slack User ID'\] \|\| '', Email: f\.Email \|\| ''/.test(node(SI, 'To Book Series').parameters.jsCode), 'Slack Interactions v111 sends each person\'s Slack id and emails in the staff list (Book a room and Book Series)');
  const ab = new Function('$', node(BS, 'All Bookers').parameters.jsCode)(n => wrap(n === 'When Executed by Another Workflow' ? [{ json: { staff_data: JSON.stringify([{ Name: 'Booker Person', 'Slack User ID': 'UBOOK01', Email: 'booker@example.com' }]) } }] : []));
  ok(ab[0].json.fields.Email === 'booker@example.com', '… which All Bookers hands on as is');

  console.log('Slack Interactions v111: the booker not in Guests on Change');
  const conv = new Function('$', node(SI, 'Render My Bookings').parameters.jsCode.replace(/\n(const|let) [A-Za-z_]+ = \$\([\s\S]*$/, '') + '\nreturn { bkValue, evBooking };')(() => wrap([]));
  const EV = { id: 'evm1', status: 'confirmed', summary: 'LIKHA - Weekly sync', description: 'Booked by: Booker Person | ref: UBOOK01\nSType: Meeting', start: { dateTime: '2026-12-16T10:00:00+08:00' }, end: { dateTime: '2026-12-16T11:00:00+08:00' },
    organizer: { email: CAL, self: true }, attendees: [{ email: LIKHA, resource: true }, { email: 'ana@example.com' }, { email: 'booker@example.com', responseStatus: 'accepted' }, { email: 'client@outside.example' }] };
  const bk = conv.evBooking(EV);
  ok(bk.o === 'UBOOK01' && bk.g === 'ana@example.com,booker@example.com,client@outside.example', 'every booking knows its owner (o) and who is on it (g)', bk);
  const bv = conv.bkValue(bk);
  ok(JSON.parse(bv).o === 'UBOOK01', 'the Change button carries the owner', bv);
  ok(SI.nodes.filter(n => /o: \(String\(__jd\(e\) \|\| ''\)\.match\(\/ref:/.test(n.parameters.jsCode || '')).length >= 14, 'in all 14 nodes that turn an event into a booking (15 since SI v117: Later Plan\'s copy)');
  const open = async (b, user) => (await j1(SI, 'Build Change', [], { 'Check Signature': [{ json: { triggerId: 'T1', user: user || 'UBOOK01' } }], 'Read Cache 6': cache,
    'Read Request': [{ json: { payload: { actions: [{ action_id: 'bk_change', value: conv.bkValue(b) }], container: { channel_id: 'D1', message_ts: '1.1' } } } }] })).view;
  const v = await open(bk);
  const gb = v.blocks.find(b => b.block_id === 'det_guests'), ge = v.blocks.find(b => b.block_id === 'det_guest_emails');
  ok(gb.element.initial_options.map(o => o.value).join() === 'UANA01' && ge.element.initial_value === 'client@outside.example', 'Guests: Ana and the outside guest - not the booker', [gb.element.initial_options, ge.element.initial_value]);
  ok(((await open(bk, 'UANA01')).blocks.find(b => b.block_id === 'det_guests').element.initial_options || []).map(o => o.value).join() === 'UANA01', 'opened by someone else (a coordinator): still not the booker');
  const stateOf = (view, change) => { const values = {}; for (const b of view.blocks || []) { if (b.type !== 'input' || !b.element) continue; const el = b.element, a = el.action_id, x = {};
      if (el.type === 'plain_text_input') x.value = el.initial_value != null ? el.initial_value : null; else if (el.type === 'datepicker') x.selected_date = el.initial_date || null;
      else if (el.type === 'static_select') x.selected_option = el.initial_option || null; else if (el.type === 'multi_static_select' || el.type === 'checkboxes') x.selected_options = el.initial_options || []; else continue;
      values[b.block_id] = { [a]: x }; }
    for (const k of Object.keys(change || {})) { const [bl, a, f] = k.split('.'); values[bl] = values[bl] || {}; values[bl][a] = Object.assign({}, values[bl][a] || {}, { [f]: change[k] }); } return values; };
  const submit = (vw, change) => j1(SI, 'Read Change', [], { 'Check Signature': [{ json: { user: 'UBOOK01' } }], 'Read Cache 10': cache, 'Timings 10': [],
    'Read Request': [{ json: { payload: { view: { id: 'V1', private_metadata: vw.private_metadata, state: { values: stateOf(vw, change) } } } } }] });
  let r = await submit(v, {});
  ok(r.valid === false && /Nothing changed/.test(JSON.stringify(r.answer)), 'nothing touched: "Nothing changed." (the booker on the event is not a change)');
  const opt = x => ({ text: { type: 'plain_text', text: x }, value: x });
  r = await submit(v, { 'det_guests.det_guests_pick.selected_options': [] });
  ok(r.valid && r.newDetails.Guests === 'client@outside.example', 'Ana taken off: Guests = the outside guest (the booker is kept by Move, never sent)', r.newDetails);
  r = await submit(v, { 'det_guests.det_guests_pick.selected_options': [opt('UANA01'), opt('UBOOK01')] });
  ok(r.valid === false || !(r.newDetails && /booker/.test(String(r.newDetails.Guests || ''))), 'the booker picked as a guest: not sent (they are already on it)', r.newDetails || r.answer);
  const RCsrc = node(SI, 'After Move').parameters.jsCode, ABsrc = node(SI, 'After Book').parameters.jsCode;
  ok(/st: String\(\(R\.d && R\.d\.st\) \|\| b\.st \|\| ''\), o: b\.o(?: \}|, sr: b\.sr)/.test(RCsrc) && /o: String\(\(R\.s && R\.s\.requester\) \|\| ''\),   \/\/ v111/.test(ABsrc), 'the Booked and Changed cards\' buttons carry the owner too');

  console.log('Move v61: the booker kept, Attending, told once');
  const REQ = { event_id: 'evm1', booking_date: '2026-12-16', title: 'LIKHA - Weekly sync', new_start_iso: '2026-12-16T14:00:00+08:00', new_end_iso: '2026-12-16T15:00:00+08:00',
    confirmed: true, requester: 'UBOOK01', authority: 'Standard', department: 'Sales & Accounts', requester_name: 'Booker Person', new_summary: '', new_rooms: '',
    people: JSON.stringify({ e: { 'booker@example.com': ['UBOOK01', 'Booker Person'], 'booker.alt@example.com': ['UBOOK01', 'Booker Person'], 'ana@example.com': ['UANA01', 'Ana Guest'] }, i: {} }) };
  const MEV = Object.assign({}, EV, { attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }, { email: 'ana@example.com', responseStatus: 'accepted' }, { email: 'booker@example.com', responseStatus: 'accepted' }] });
  const rv = o => new Function('$', '$input', node(MV, 'Resolve Booking').parameters.jsCode)(n => wrap(n === 'When Executed by Another Workflow' ? [{ json: Object.assign({}, REQ, o) }] : n === 'Find By Title' ? [{ json: { items: [] } }] : []), wrap([{ json: { items: [MEV] } }]))[0].json;
  let m = rv({});
  ok(m.verdict === 'CLEAR' && m.attendees.find(a => a.email === 'booker@example.com').responseStatus === 'accepted' && m.attendees.find(a => a.email === 'ana@example.com').responseStatus === 'needsAction',
     'a new time: Ana asked again, the booker stays Attending', m.attendees);
  ok(m.guests.map(g => g.id).join() === 'UANA01' && JSON.stringify(m.booker_emails.sort()) === '["booker.alt@example.com","booker@example.com"]', 'the guests told: Ana only (the booker gets their own notice)', [m.guests, m.booker_emails]);
  m = rv({ new_start_iso: '2026-12-16T10:00:00+08:00', new_end_iso: '2026-12-16T11:00:00+08:00', new_details: JSON.stringify({ Guests: 'client@outside.example' }) });
  ok(m.attendees.map(a => a.email).join() === [LIKHA, 'client@outside.example', 'booker@example.com'].join() && m.guests_removed.map(g => g.id).join() === 'UANA01', 'a guest edit without the booker: the booker kept, Ana taken off, the client added', m.attendees.map(a => a.email));
  const rmv = await j1(MV, 'Return Moved', [], { 'Resolve Booking': [{ json: m }], 'Create Replacement': [{ json: { id: 'evm1', attendees: m.attendees } }] });
  ok(JSON.stringify(rmv.guest_emails) === '["client@outside.example"]', 'Return Moved: guest_emails without the booker (the Changed card\'s Guests line)', rmv.guest_emails);

  console.log('Move v63: Google reset the booker on a new time (an in-place change) - set back to Attending, quietly');
  if (!node(MV, 'Booker Back')) ok(false, 'Move has no Booker Back (v62 and before: the booker comes back "awaiting" after a change of date or time)');
  else {
    m = rv({});
    const back = cr => new Function('$', node(MV, 'Booker Back').parameters.jsCode)(n => wrap(n === 'Resolve Booking' ? [{ json: m }] : n === 'Create Replacement' ? [{ json: cr }] : []))[0].json;
    const reset = { id: 'evm1', attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }, { email: 'ana@example.com', responseStatus: 'needsAction' }, { email: 'booker@example.com', responseStatus: 'needsAction' }] };
    let b = back(reset);
    ok(b.go === true && b.id === 'evm1' && b.body.attendees.map(a => a.email + ':' + a.responseStatus).join() === LIKHA + ':accepted,ana@example.com:needsAction,booker@example.com:accepted',
       'Google reset everyone: the booker back to Attending, Ana still asked again, the room as it was', b);
    ok(!back(Object.assign({}, reset, { attendees: reset.attendees.map(a => /booker/.test(a.email) ? Object.assign({}, a, { responseStatus: 'accepted' }) : a) })).go, 'the booker still Attending: no second save');
    ok(!back({ id: 'evs1', attendees: [{ email: 'c_x@resource.calendar.google.com', resource: true }] }).go, 'a studio session (the booker not on it): nothing');
    ok(!back({ error: { message: 'x' } }).go, 'the change failed: nothing');
    const sb = node(MV, 'Set Booker Attending').parameters;
    ok(sb.method === 'PATCH' && /sendUpdates=none/.test(sb.url) && node(MV, 'Set Booker Attending').onError === 'continueRegularOutput', 'Set Booker Attending: a PATCH, no emails, never fails the change');
    const nx = n => (((MV.connections[n] || {}).main) || []).map(o => (o || []).map(t => t.node).join('+'));
    ok(nx('Create Replacement').join('|') === 'Booker Back|Return Rejection' && nx('Booker Back').join() === 'Booker Back?' && nx('Booker Back?').join('|') === 'Set Booker Attending|Pass On'
       && nx('Set Booker Attending').join() === 'Pass On' && nx('Pass On').join() === 'In Place?', 'wired: Create Replacement -> Booker Back -> (Set Booker Attending) -> Pass On -> In Place? as before', ['Create Replacement', 'Booker Back', 'Booker Back?', 'Set Booker Attending', 'Pass On'].map(nx));
    const po = new Function('$', node(MV, 'Pass On').parameters.jsCode)(n => wrap(n === 'Create Replacement' ? [{ json: reset }] : []))[0].json;
    ok(po === reset, 'Pass On hands on exactly what Create Replacement answered');
  }

  console.log('Cancel v43: the booker told once');
  const CREQ = { event_id: 'evm1', requester: 'UBOOK01', confirmed: true, booking_date: '2026-12-16', title: 'LIKHA - Weekly sync', authority: 'Standard', department: 'Sales & Accounts', requester_name: 'Booker Person', people: REQ.people };
  const coOf = req => new Function('$', '$input', node(CX, 'Check Ownership').parameters.jsCode)(n => n === 'Find By Title' ? wrap([{ json: { items: [] } }]) : wrap([{ json: req }]), wrap([{ json: { items: [MEV] } }]))[0].json;
  let co = coOf(CREQ);
  ok(co.verdict === 'CLEAR' && co.guests.map(g => g.id).join() === 'UANA01', 'the guests told: Ana only', co.guests);
  co = coOf(Object.assign({}, CREQ, { requester: 'UHAIST1', authority: 'HAIST Dev' }));
  const cr = new Function('$', '$input', node(CX, 'Build Recipients').parameters.jsCode)(n => wrap(n === 'Check Ownership' ? [{ json: co }] : n === 'When Executed by Another Workflow' ? [{ json: { requester: 'UHAIST1', requester_name: 'Dev Person', booking_date: '2026-12-16' } }] : [{ json: {} }]), wrap([])).map(i => i.json);
  ok(cr.filter(x => x.to === 'UBOOK01').length === 1, 'cancelled by someone else: the booker gets one message', cr.map(x => x.to));

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
