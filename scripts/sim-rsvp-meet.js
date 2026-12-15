#!/usr/bin/env node
// RSVP + Google Meet (Howard, 14 Dec, PENDING 177 - GCal access is closing), through the real nodes:
//   Book Session v141 - a Meet booking goes through the HTTP create with conferenceData; Verify's hangout_link;
//   Book Series v14 - meet per date, event ids + Meet links back; Move v58 - the Meet kept / added / removed, the guests' RSVP kept
//   unless the date or time changed, guests told (RSVP again on a new date or time); Cancel v42 - guests told;
//   Slack Interactions v108 - the tick boxes (Book a room, Change), Meet lines, RSVP buttons, the RSVP handler (route 19).
//   node scripts/sim-rsvp-meet.js [si v108] [book-session v141] [book-series v14] [move v58] [cancel v42] [book-session v140]
// Every name, email, Slack id and event id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v112.json'), BS = L(process.argv[3], 'workflows/book-session-v142.json');
const BSER = L(process.argv[4], 'workflows/book-series-v14.json'), MV = L(process.argv[5], 'workflows/move-booking-v62.json');
const CX = L(process.argv[6], 'workflows/cancel-booking-v43.json'), BS0 = L(process.argv[7], 'workflows/imported/book-session-v140-imported.json');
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
  P('UBEN01', 'Ben Guest', 'Business Development', 'ben@example.com', 'ben.alt@example.com')];
const ST = t => ({ id: 'st-' + t, fields: { Type: t, 'Room Requirements': '', Priority: [], 'Last Resort': [], 'Engineer Role Required': [] } });
const types = FX.sessionTypes.filter(x => !/^(Meeting|Event)$/.test(x.fields.Type)).concat([ST('Meeting'), ST('Event')]);
const DATA = { rooms: FX.rooms, sessionTypes: types, bookers: BOOKERS };
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify(DATA) } }];
const S = (purpose, kind, extra) => Object.assign({ date: '2026-12-16', t0: '10:00', t1: '11:00', purpose, kind, requester: 'UBOOK01', channel: 'D1', ext: 'x', when: 'Wednesday, December 16, 2026 · 10:00 AM – 11:00 AM' }, extra || {});
const FREE = ['Likha', 'Katha', 'Salin', 'Lobby', 'Studio 7', 'Studio 8', 'Studio F', 'M1', 'M2'];
const step2 = async s => (await j1(SI, 'Build Step 2', [{ json: { status: 'OK', busy: [], free_priority: ['Likha', 'Katha'], free_rooms: FREE } }],
  { 'Read Step 1': [{ json: { s } }], 'Read Cache 2': cache, 'Loc Projects 2': [] })).view;
const blk = (v, id) => v.blocks.find(b => b.block_id === id);
const ids = v => v.blocks.map(b => b.block_id).filter(Boolean);
const tv = v => ({ selected_option: { value: v } }), ms = a => ({ selected_options: a.map(value => ({ value })) });
const read2 = async (vv, s) => j1(SI, 'Read Step 2', [], { 'Check Signature': [{ json: { user: 'UBOOK01', channel: 'D1' } }], 'Read Cache 3': cache, 'Timings 2': [],
  'Read Request': [{ json: { payload: { type: 'view_submission', view: { id: 'V1', blocks: [], private_metadata: JSON.stringify(Object.assign({ label: s.purpose }, s)), state: { values: vv } } } } }] });
const MEETF = extra => Object.assign({ room: { room_radio: tv('Likha') }, title: { title_in: { value: 'weekly sync' } }, department: { department_pick: tv('Marketing') } }, extra || {});
const TICK = { meet: { meet_pick: { selected_options: [{ value: 'meet' }] } } };
const LINK = 'https://meet.google.com/abc-defg-hij', LIKHA = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com';
const EID = (id, em) => 'https://www.google.com/calendar/event?eid=' + Buffer.from(id + ' ' + em).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const expr = (e, outs) => new Function('$', 'return ' + e.replace(/^=\{\{/, '').replace(/\}\}$/, ''))(n => wrap(outs[n] || [{ json: {} }]));

(async () => {
  console.log('Book a room step 2: the Create Google Meet tick box (meetings and events)');
  let v = await step2(S('Meeting', 'meeting'));
  const mb = blk(v, 'meet');
  const _e = b => (b && (b.element || (b.elements || [])[0])) || {};   // v110: the tick box is an actions block (no heading)
  ok(mb && mb.type === 'actions' && !mb.label && _e(mb).type === 'checkboxes' && _e(mb).action_id === 'meet_pick' && _e(mb).options[0].text.text === 'Add Google Meet' && !_e(mb).initial_options,
     'Meeting: a tick box "Add Google Meet", no heading, not ticked', mb);
  ok(ids(v).indexOf('meet') === ids(v).indexOf('notes') - 1 && ids(v).indexOf('meet') > ids(v).indexOf('guest_emails'), 'right above the Note (after the guests)', ids(v));
  ok(!!blk(await step2(S('Event', 'meeting')), 'meet'), 'Event: the same tick box');
  for (const [p, k] of [['VO Recording', 'studio'], ['M booth', 'booth'], ['Localization Dubbing', 'loc']]) ok(!blk(await step2(S(p, k)), 'meet'), p + ': no tick box');
  ok(_e(blk(await step2(S('Meeting', 'meeting', { pre: { mt: '1' } })), 'meet')).initial_options.length === 1, 'the form opened again (Continue booking) keeps the tick');

  console.log('Read Step 2 -> Book Session / Book Series');
  let r = await read2(MEETF(TICK), S('Meeting', 'meeting'));
  ok(r.valid && r.prep.meet === '1' && r.again.mt === '1', 'ticked: meet "1" to Book Session, kept for Continue booking', [r.prep.meet, r.again.mt]);
  r = await read2(MEETF(), S('Meeting', 'meeting'));
  ok(r.valid && r.prep.meet === '' && !('mt' in r.again), 'not ticked: meet "" (no Meet)', [r.prep.meet, r.again]);
  r = await read2(MEETF(TICK), S('Meeting', 'meeting'));
  const tp = await j1(SI, 'To Prepare', [], { 'Read Step 2': [{ json: r }], 'Read Cache 3': cache });
  ok(tp.meet === '1', 'To Prepare passes it on (the book call gets the prepare inputs)', tp.meet);
  const tps = await j1(SI, 'To Prepare Series', [], { 'To Prepare': [{ json: tp }], 'Read Step 2': [{ json: Object.assign({}, r, { s: Object.assign({}, r.s, { series: { dates: ['2026-12-16', '2026-12-23'] } }) }) }] });
  ok(tps.meet === '1', 'To Prepare Series passes it to Book Series', tps.meet);
  const trig = w => w.nodes.find(n => n.type.endsWith('executeWorkflowTrigger')).parameters.workflowInputs.values.map(x => x.name);
  ok(trig(BS).includes('meet') && trig(BSER).includes('meet'), 'Book Session and Book Series take a meet input');

  console.log('Book Session v141: the event gets a Google Meet');
  const cond = node(BS, 'Studio M?').parameters.conditions.conditions[0].leftValue;
  const T0 = { rooms: 'Likha', start_iso: '2026-12-16T10:00:00+08:00', end_iso: '2026-12-16T11:00:00+08:00', session_type: 'Meeting', guests: 'ana@example.com' };
  ok(expr(cond, { 'When Executed by Another Workflow': [{ json: Object.assign({}, T0, { meet: '1' }) }] }) === true, 'meet "1": the HTTP create (it can ask Google for a Meet)');
  // Book Session v142: every meeting / event is made by the HTTP create (the booker added Attending) - a studio session without a Meet is not
  const T0s = Object.assign({}, T0, { session_type: 'VO Recording', rooms: 'Studio 7' });
  ok(expr(cond, { 'When Executed by Another Workflow': [{ json: T0s }] }) === false && expr(cond, { 'When Executed by Another Workflow': [{ json: Object.assign({}, T0s, { meet: '' }) }] }) === false,
     'no meet, a studio session: the Google Calendar node, as before');
  ok(expr(cond, { 'When Executed by Another Workflow': [{ json: { rooms: 'Studio M' } }] }) === true, 'Studio M: the HTTP create, as before');
  const CC = { final_description: 'Booked by: Booker Person | ref: UBOOK01 | Dept: Marketing', final_summary: 'LIKHA - Weekly sync', final_notes: 'Agenda in the doc', final_color: '5',
    final_start: T0.start_iso, final_end: T0.end_iso };
  const sme = async (w, T) => j1(w, 'Studio M Event', [], { 'When Executed by Another Workflow': [{ json: T }], 'Check Conflicts': [{ json: CC }] });
  let e = await sme(BS, Object.assign({}, T0, { meet: '1' }));
  ok(e.body.conferenceData && e.body.conferenceData.createRequest.conferenceSolutionKey.type === 'hangoutsMeet' && /^jessie-/.test(e.body.conferenceData.createRequest.requestId),
     'conferenceData.createRequest: hangoutsMeet, a fresh request id', e.body.conferenceData);
  const ceDesc = expr(node(BS, 'Create Event').parameters.additionalFields.description, { 'Check Conflicts': [{ json: CC }], 'When Executed by Another Workflow': [{ json: T0 }] });
  ok(e.body.description === ceDesc && !e.body.extendedProperties, 'not Studio M: the description exactly as the Google Calendar node writes it, nothing hidden', [e.body.description, ceDesc]);
  ok(JSON.stringify(e.body.attendees) === JSON.stringify([{ email: LIKHA }, { email: 'ana@example.com' }]) && e.send === 'all' && e.body.colorId === '5' && e.body.summary === 'LIKHA - Weekly sync',
     'the room, the guests, sendUpdates all, colour and title as before', e.body);
  const SM = { rooms: 'Studio M', start_iso: T0.start_iso, end_iso: T0.end_iso, session_type: 'Van Recording' };
  const CCM = Object.assign({}, CC, { final_summary: 'STUDIO M - VAN / Client / HL' });
  const smeM = async w => j1(w, 'Studio M Event', [], { 'When Executed by Another Workflow': [{ json: SM }], 'Check Conflicts': [{ json: CCM }] });
  ok(JSON.stringify(await smeM(BS)) === JSON.stringify(await smeM(BS0)), 'a Studio M booking: exactly v140\'s body (hidden line, no Meet)');
  ok(/&conferenceDataVersion=1$/.test(node(BS, 'Create Event M').parameters.url), 'the create asks with conferenceDataVersion=1');
  const ev = { id: 'evm1', summary: 'LIKHA - Weekly sync', start: { dateTime: T0.start_iso }, end: { dateTime: T0.end_iso }, attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }],
    htmlLink: 'https://www.google.com/calendar/event?eid=ZXZtMSBj', hangoutLink: LINK };
  const vf = async x => j1(BS, 'Verify', [{ json: x }], { 'When Executed by Another Workflow': [{ json: T0 }], 'Check Conflicts': [{ json: CC }], 'Create Event M': [{ json: x }] });
  let vr = await vf(ev);
  ok(vr.status === 'CREATED' && vr.hangout_link === LINK, 'Verify: hangout_link from Google', vr);
  const ev2 = Object.assign({}, ev, { hangoutLink: undefined, conferenceData: { entryPoints: [{ entryPointType: 'phone', uri: 'tel:+1' }, { entryPointType: 'video', uri: LINK }] } });
  ok((await vf(ev2)).hangout_link === LINK, '… else the video entry point');
  ok((await vf(Object.assign({}, ev, { hangoutLink: 'https://evil.example/x' }))).hangout_link === '' && (await vf(Object.assign({}, ev, { hangoutLink: undefined }))).hangout_link === '', 'not a meet.google.com link, or none: empty');

  console.log('Book Series v14');
  const occ = (await run(BSER, 'Expand Dates', [], { 'When Executed by Another Workflow': [{ json: Object.assign({}, tps, { mode: '', confirmed: true }) }] })).map(x => x.json);
  ok(occ.length === 2 && occ.every(o => o.meet === '1'), 'every date\'s Book Session call gets meet', occ.map(o => o.meet));
  ok(/meet: String\(REQ0\.meet \|\| ''\)/.test(node(BSER, 'Aggregate').parameters.jsCode), 'kept in the saved series (the confirm screen books what it showed)');
  const agg = (await run(BSER, 'Aggregate', [{ json: { status: 'CREATED', event_id: 'es1', hangout_link: LINK } }, { json: { status: 'REJECTED', reason: 'ROOM_OCCUPIED' } }],
    { 'Expand Dates': occ.map(j => ({ json: j })), 'When Executed by Another Workflow': [{ json: Object.assign({}, tps, { mode: '', confirmed: true }) }] }))[0].json;
  ok(agg.status === 'BOOKED_SERIES' && JSON.stringify(agg.event_ids) === '["es1"]' && JSON.stringify(agg.meet_links) === JSON.stringify([LINK]) && agg.booked.length === 1,
     'the booked dates\' event ids and Meet links come back (for the guests\' RSVP)', agg);

  console.log('Slack Interactions v108: the Booked card and the guests\' message');
  r = await read2(MEETF(Object.assign({ guests: { guests_pick: ms(['UANA01']) }, guest_emails: { guest_emails_in: { value: 'ben.alt@example.com, client@outside.example' } } }, TICK)), S('Meeting', 'meeting'));
  const ctx = { 'Read Step 2': [{ json: Object.assign({}, r, { viewId: 'V1', channel: 'D1' }) }], 'After Prepare': [{ json: { F: { Room: 'Likha' }, book: { description: '', meet: '1', start_iso: T0.start_iso, end_iso: T0.end_iso } } }] };
  let ab = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'evm1', title: 'LIKHA - Weekly sync', hangout_link: LINK } }], ctx);
  ok(ab.text.endsWith('\n\n📞 Go to <' + LINK + '|Google Meet>'), 'the card: "📞 Go to Google Meet" (only "Google Meet" the link)', ab.text);
  const btn = (x, aid) => [].concat(x.blocks || []).reduce((a, b) => a.concat(b.elements || []), []).find(el => el.action_id === aid);
  ok(JSON.parse(btn(ab, 'bk_change').value).mt === 1, 'its Change button knows it has a Meet (mt 1)');
  let ab2 = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'evm1', title: 'LIKHA - Weekly sync' } }], ctx);
  ok(/\*Google Meet:\* the link will be in My bookings|📞 The Google Meet link will be in My bookings\./.test(ab2.text), 'asked for but no link back yet: "the link will be in My bookings"', ab2.text);
  const ctx0 = { 'Read Step 2': ctx['Read Step 2'], 'After Prepare': [{ json: { F: { Room: 'Likha' }, book: { description: '', start_iso: T0.start_iso, end_iso: T0.end_iso } } }] };
  ab2 = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'evm1', title: 'LIKHA - Weekly sync' } }], ctx0);
  ok(!/Google Meet/.test(ab2.text) && JSON.parse(btn(ab2, 'bk_change').value).mt === 0, 'no Meet: no line, mt 0', ab2.text);
  const nb = async (R2, A) => (await run(SI, 'Booked Notices', [{ json: {} }], { 'Read Step 2': [{ json: R2 }], 'Read Cache 3': cache, 'After Book': [{ json: A }] })).map(x => x.json);
  let out = await nb(r, ab);
  ok(out.map(x => x.channel).sort().join() === 'UANA01,UBEN01', 'each guest in Bookers gets a message (as before)', out.map(x => x.channel));
  const ana = out.find(x => x.channel === 'UANA01'), ben = out.find(x => x.channel === 'UBEN01');
  const rs = x => x.blocks.find(b => b.block_id === 'rsvp');
  ok(ana && x_ok(ana), 'the message: the booking with the Meet link, "RSVP:", then Attending / Not attending / Maybe, then My bookings / Book a room', ana && ana.blocks);
  function x_ok(x) { const i = x.blocks.findIndex(b => b.block_id === 'rsvp_q'); return i === 1 && x.blocks[i].text.text === '*RSVP:*' && x.blocks[0].text.text.includes(LINK)
    && rs(x).elements.map(e => e.text.text).join() === 'Attending,Not attending,Maybe' && rs(x).elements.map(e => e.action_id).join() === 'rsvp_yes,rsvp_no,rsvp_maybe'
    && x.blocks[3].elements.map(e => e.action_id).join() === 'my_bookings,open_book'; }
  ok(JSON.stringify(JSON.parse(rs(ana).elements[0].value)) === JSON.stringify({ i: ['evm1'], e: 'ana@example.com', u: 'UANA01' }), 'the buttons carry the event, the guest\'s email on it, the guest', rs(ana).elements[0].value);
  ok(JSON.parse(rs(ben).elements[0].value).e === 'ben.alt@example.com', 'a guest invited by their Alt email: that email (the one on the event)', rs(ben).elements[0].value);
  // Slack Interactions v112 (Howard, 14 Dec): "View booking in GCal" above the Meet line - the guest's own copy of the event
  ok(ana.blocks[0].text.text.includes('\n\n🗓️ View booking in <' + EID('evm1', 'ana@example.com') + '|GCal>\n📞 Go to <' + LINK + '|Google Meet>'),
     'v112: the guest\'s message has "View booking in GCal" (their own copy: event id + their email) right above "Go to Google Meet"', ana.blocks[0].text.text);
  ok(ben.blocks[0].text.text.includes(EID('evm1', 'ben.alt@example.com')), 'v112: a guest invited by their Alt email: the link to that calendar\'s copy');
  ok(/unfurl_links: false, unfurl_media: false/.test(node(SI, 'Send Booked Notices').parameters.jsonBody) && /unfurl_links: false/.test(node(SI, 'Send Series Notices').parameters.jsonBody)
     && /unfurl_links: false/.test(node(SI, 'Post List').parameters.jsonBody) && /unfurl_links: false/.test(node(SI, 'Send Change Notices').parameters.jsonBody) && /unfurl_links: false/.test(node(SI, 'DM Series').parameters.jsonBody),
     'v112: no meet.google.com preview box under the guests\' messages, My bookings or the series messages');
  const abN = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'evm1', title: 'LIKHA - Weekly sync' } }], ctx0);
  const anaN = (await nb(r, abN)).find(x => x.channel === 'UANA01');
  ok(anaN && /\n\n🗓️ View booking in <[^|]+\|GCal>$/.test(anaN.blocks[0].text.text), 'v112: no Meet: the GCal line last', anaN && anaN.blocks[0].text.text);
  const R2 = Object.assign({}, r, { engineerId: 'UBEN01', guestIds: 'UANA01' });
  out = await nb(R2, ab);
  ok(!out.find(x => x.channel === 'UBEN01').blocks.some(b => b.block_id === 'rsvp'), 'someone told as the engineer: no RSVP (not a guest message)');

  console.log('A series: RSVP for every date at once');
  const sn = async (T, ids2) => (await run(SI, 'Series Notices', [{ json: {} }], { 'Read Series Confirm': [{ json: { user: 'UBOOK01' } }], 'To Book Series': [{ json: T }],
    'After Book Series': [{ json: { text: '✅ *Booked 2 dates*\n\n*LIKHA - Weekly sync*' } }], 'Read Cache 8': cache, 'Book Series': [{ json: { event_ids: ids2 } }] })).map(x => x.json);
  const TS = { go: true, description: 'Booked by: Booker Person | ref: UBOOK01', guests: 'ana@example.com,client@outside.example', session_type: 'Meeting' };
  out = await sn(TS, ['es1', 'es2']);
  ok(out.length === 1 && JSON.parse(rs(out[0]).elements[1].value).i.join() === 'es1,es2' && /all 2 dates/.test(out[0].blocks.find(b => b.block_id === 'rsvp_q').text.text), 'one RSVP for every date booked ("all 2 dates")', out[0] && out[0].blocks);
  const many = []; for (let i = 0; i < 90; i++) many.push('evseriesid' + String(i).padStart(16, '0'));
  out = await sn(TS, many);
  ok(out.length === 1 && !out[0].blocks.some(b => b.block_id === 'rsvp'), 'too many dates for one button (Slack\'s 2,000): no RSVP buttons, the message as before');

  console.log('The RSVP buttons -> route 19');
  const cs = node(SI, 'Check Signature').parameters.jsCode;
  ok(/rsvp: 19 \}/.test(cs) && /\/\^rsvp_\(\?:yes\|no\|maybe\)\$\/\.test\(action\)\) route = ROUTES\.rsvp;/.test(cs), 'Check Signature: rsvp_yes / rsvp_no / rsvp_maybe -> 19');
  ok(node(SI, 'Route').parameters.numberOutputs === 20 && SI.connections.Route.main[19][0].node === 'Ack RSVP', 'Route: output 19 -> Ack RSVP');
  const chain = ['Ack RSVP', 'RSVP Plan', 'RSVP Go?', 'RSVP Get', 'RSVP Set', 'RSVP Patch', 'Get Message RSVP', 'RSVP Done', 'Update RSVP'];
  ok(chain.slice(0, -1).every((a, i) => SI.connections[a].main[0][0].node === chain[i + 1]) && !SI.connections['RSVP Go?'].main[1], 'the chain is wired in order; RSVP Go? false goes nowhere');
  const BV = n => String(node(SI, n).parameters.url);
  ok(/\/events\/\{\{ encodeURIComponent\(\$json\.id\) \}\}$/.test(BV('RSVP Get')) && /\?sendUpdates=none$/.test(BV('RSVP Patch')) && node(SI, 'RSVP Patch').parameters.method === 'PATCH'
     && node(SI, 'RSVP Get').credentials.googleCalendarOAuth2Api && node(SI, 'Get Message RSVP').executeOnce === true && node(SI, 'Update RSVP').parameters.url === 'https://slack.com/api/chat.update',
     'GET then PATCH the event (no emails to anyone), the message read once, chat.update');
  const pay = (aid, val, user) => ({ 'Check Signature': [{ json: { user } }], 'Read Request': [{ json: { payload: { actions: [{ action_id: aid, value: JSON.stringify(val) }], container: { channel_id: 'D9', message_ts: '1.2' } } } }] });
  const VAL = { i: ['evm1'], e: 'ana@example.com', u: 'UANA01' };
  let pl = (await run(SI, 'RSVP Plan', [], pay('rsvp_yes', VAL, 'UANA01'))).map(x => x.json);
  ok(pl.length === 1 && pl[0].go && pl[0].id === 'evm1' && pl[0].ans === 'accepted' && pl[0].email === 'ana@example.com', 'Attending -> accepted, for that event and email', pl);
  ok((await j1(SI, 'RSVP Plan', [], pay('rsvp_no', VAL, 'UANA01'))).ans === 'declined' && (await j1(SI, 'RSVP Plan', [], pay('rsvp_maybe', VAL, 'UANA01'))).ans === 'tentative', 'Not attending -> declined, Maybe -> tentative');
  ok((await j1(SI, 'RSVP Plan', [], pay('rsvp_yes', VAL, 'UOTHER1'))).go === false, 'someone else pressing it (a forwarded message): nothing saved');
  ok((await j1(SI, 'RSVP Plan', [], pay('rsvp_yes', { i: ['bad id!'], e: 'ana@example.com', u: 'UANA01' }, 'UANA01'))).go === false, 'a strange event id: nothing');
  pl = (await run(SI, 'RSVP Plan', [], pay('rsvp_yes', { i: ['es1', 'es2'], e: 'ana@example.com', u: 'UANA01' }, 'UANA01'))).map(x => x.json);
  ok(pl.length === 2 && pl.map(x => x.id).join() === 'es1,es2', 'a series: one item per date');
  const EVG = id => ({ id, attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }, { email: 'Ana@Example.com', responseStatus: 'needsAction' }, { email: 'ben@example.com', responseStatus: 'accepted' }] });
  let st = (await run(SI, 'RSVP Set', [{ json: EVG('es1') }, { json: { error: { code: 404 } } }], { 'RSVP Plan': pl.map(j => ({ json: j })) })).map(x => x.json);
  ok(!st[0].skip && JSON.stringify(st[0].body.attendees.map(a => a.responseStatus)) === '["accepted","accepted","accepted"]' && st[0].body.attendees[1].email === 'Ana@Example.com' && st[0].body.attendees[2].responseStatus === 'accepted',
     'the whole guest list goes back, only this guest\'s answer changed (rooms and others untouched)', st[0]);
  ok(st[1].skip === true && JSON.stringify(st[1].body) === '{}', 'an event that could not be read: an empty change (nothing touched)', st[1]);
  st = (await run(SI, 'RSVP Set', [{ json: { id: 'es1', attendees: [{ email: 'ben@example.com' }] } }], { 'RSVP Plan': [{ json: pl[0] }] })).map(x => x.json);
  ok(st[0].skip === true, 'no longer a guest on the event: nothing touched');
  const MSG = { ts: '1.2', text: 'Booker Person invited you to a meeting.', blocks: ana.blocks };
  const done = async (plan, patched) => j1(SI, 'RSVP Done', [], { 'RSVP Plan': plan.map(j => ({ json: j })), 'RSVP Patch': patched.map(j => ({ json: j })),
    'Get Message RSVP': [{ json: { ok: true, messages: [MSG] } }], 'Read Request': [{ json: { payload: { container: { channel_id: 'D9', message_ts: '1.2' } } } }] });
  const one = (await run(SI, 'RSVP Plan', [], pay('rsvp_yes', VAL, 'UANA01'))).map(x => x.json);
  const ACC = id => ({ id, attendees: [{ email: 'ana@example.com', responseStatus: 'accepted' }] });
  let dn = await done(one, [ACC('evm1')]);
  const q = x => x.blocks.find(b => b.block_id === 'rsvp_q').text.text, sty = x => x.blocks.find(b => b.block_id === 'rsvp').elements.map(e => e.style || '').join();
  ok(dn.channel === 'D9' && dn.ts === '1.2' && q(dn) === '*RSVP:* ✅ Attending' && sty(dn) === 'primary,,', 'saved and read back: "RSVP: ✅ Attending", that button highlighted, the buttons kept', [q(dn), sty(dn)]);
  ok(dn.blocks[0].text.text === MSG.blocks[0].text.text && dn.blocks.length === MSG.blocks.length, 'the rest of the message as it was');
  const no = (await run(SI, 'RSVP Plan', [], pay('rsvp_no', VAL, 'UANA01'))).map(x => x.json);
  dn = await done(no, [{ id: 'evm1', attendees: [{ email: 'ana@example.com', responseStatus: 'declined' }] }]);
  ok(q(dn) === '*RSVP:* ❌ Not attending' && sty(dn) === ',primary,', 'changed to Not attending: the line and the highlight follow', [q(dn), sty(dn)]);
  dn = await done(one, [{ id: 'evm1', attendees: [{ email: 'ana@example.com', responseStatus: 'needsAction' }] }]);
  ok(/^\*RSVP:\* ⚠️ Couldn’t save that/.test(q(dn)) && /Google invite in your email/.test(q(dn)) && sty(dn) === ',,', 'Google did not keep it (read back): said, and where else to answer; nothing highlighted', q(dn));
  dn = await done(one, [{ error: { message: 'Forbidden' } }]);
  ok(/Couldn’t save that/.test(q(dn)), 'the save failed: the same');
  dn = await done(pl.map(x => Object.assign({}, x, { email: 'ana@example.com' })), [ACC('es1'), { error: {} }]);
  ok(/✅ Attending _\(1 of 2 dates saved – try again for the rest\)_/.test(q(dn)), 'a series, one date failed: "1 of 2 dates saved"', q(dn));
  dn = await done(pl, [ACC('es1'), ACC('es2')]);
  ok(/✅ Attending _\(all 2 dates\)_/.test(q(dn)), 'a series, all saved: "(all 2 dates)"', q(dn));

  console.log('My bookings: the Meet link and the Change form\'s tick box');
  const conv = new Function('$', node(SI, 'Render My Bookings').parameters.jsCode.replace(/\n(const|let) [A-Za-z_]+ = \$\([\s\S]*$/, '') + '\nreturn { bkCard, bkValue };')(() => wrap([]));
  const BKM = { id: 'evm1', d: '2026-12-16', s: '10:00', e: '11:00', r: 'Likha', t: 'LIKHA - Weekly sync', st: 'Meeting', nt: '', mt: 1, ml: LINK };
  ok(conv.bkCard(BKM, 'x').endsWith('\n📞 Go to <' + LINK + '|Google Meet>') && !/Google Meet/.test(conv.bkCard(Object.assign({}, BKM, { ml: '' }), 'x')), 'My bookings: the card has the Meet link when there is one');
  ok(JSON.parse(conv.bkValue(BKM)).mt === 1 && !('ml' in JSON.parse(conv.bkValue(BKM))) && !('mt' in JSON.parse(conv.bkValue(Object.assign({}, BKM, { mt: undefined })))), 'the Change button carries mt (not the link); unknown -> left out');
  const HELP = SI.nodes.filter(n => /mt: \(e\.hangoutLink \|\| \(e\.conferenceData && e\.conferenceData\.conferenceId\)\) \? 1 : 0/.test(n.parameters.jsCode || ''));
  ok((HELP.length === 14 || HELP.length === 15) && HELP.every(n => (n.parameters.jsCode.match(/mt: \(e\.hangoutLink/g) || []).length === 2), 'every node that turns an event into a booking (14, timed and all day) sets mt', HELP.length);
  const open = async b => (await j1(SI, 'Build Change', [], { 'Check Signature': [{ json: { triggerId: 'T1', user: 'UBOOK01' } }], 'Read Cache 6': cache,
    'Read Request': [{ json: { payload: { actions: [{ action_id: 'bk_change', value: conv.bkValue(b) }], container: { channel_id: 'D1', message_ts: '1.1' } } } }] })).view;
  const BK = { id: 'evm1', d: '2026-12-16', s: '10:00', e: '11:00', r: 'Likha', t: 'LIKHA - Weekly sync', st: 'Meeting' };
  let cvw = await open(Object.assign({}, BK, { mt: 1 })), dm = blk(cvw, 'det_meet');
  ok(dm && dm.type === 'actions' && _e(dm).type === 'checkboxes' && _e(dm).initial_options && _e(dm).options[0].text.text === 'Add Google Meet' && _e(dm).options[0].description.text === 'Untick to remove the Meet link.'
     && ids(cvw).indexOf('det_meet') === ids(cvw).indexOf('det_notes') - 1 && ids(cvw).indexOf('det_meet') > ids(cvw).indexOf('det_title'),   /* v109: the guests in between */
     'has a Meet: "Add Google Meet" ticked, "Untick to remove" under it, between the title and the Note', [dm, ids(cvw)]);
  cvw = await open(Object.assign({}, BK, { mt: 0 })); dm = blk(cvw, 'det_meet');
  ok(dm && !_e(dm).initial_options && _e(dm).options[0].text.text === 'Add Google Meet' && !_e(dm).options[0].description, 'no Meet: "Add Google Meet", unticked');
  const cvOld = await open(BK); dm = blk(cvOld, 'det_meet');
  ok(dm && !_e(dm).initial_options && /keep it/.test(_e(dm).options[0].description.text), 'an older button (not known): unticked, "Already has one? Leave it unticked to keep it."', dm);
  ok(!blk(await open(Object.assign({}, BK, { st: 'VO Recording', t: 'KUBA / Client / HL', r: 'Studio 7' })), 'det_meet'), 'a studio booking: no tick box');
  const stateOf = (view, change) => { const values = {}; for (const b of view.blocks || []) { if (b.type !== 'input' || !b.element) continue; const el = b.element, a = el.action_id, x = {};
      if (el.type === 'plain_text_input') x.value = el.initial_value != null ? el.initial_value : null; else if (el.type === 'datepicker') x.selected_date = el.initial_date || null;
      else if (el.type === 'static_select') x.selected_option = el.initial_option || null; else if (el.type === 'multi_static_select' || el.type === 'checkboxes') x.selected_options = el.initial_options || []; else continue;
      values[b.block_id] = { [a]: x }; }
    for (const k of Object.keys(change || {})) { const [bl, a, f] = k.split('.'); values[bl] = values[bl] || {}; values[bl][a] = Object.assign({}, values[bl][a] || {}, { [f]: change[k] }); } return values; };
  const submit = async (vw, change) => j1(SI, 'Read Change', [], { 'Check Signature': [{ json: { user: 'UBOOK01' } }], 'Read Cache 10': cache, 'Timings 10': [],
    'Read Request': [{ json: { payload: { view: { id: 'V1', private_metadata: vw.private_metadata, state: { values: stateOf(vw, change) } } } } }] });
  const on = [{ text: { type: 'plain_text', text: 'x' }, value: 'meet' }];
  const vHas = await open(Object.assign({}, BK, { mt: 1 })), vNone = await open(Object.assign({}, BK, { mt: 0 }));
  let rc = await submit(vHas, {});
  ok(rc.valid === false && /Nothing changed/.test(JSON.stringify(rc.answer)), 'has a Meet, left ticked, nothing else: "Nothing changed."');
  rc = await submit(vHas, { 'det_meet.det_meet_pick.selected_options': [] });
  ok(rc.valid === true && rc.newDetails && rc.newDetails.Meet === '0', 'unticked: Meet "0" (Move takes it off)', rc.newDetails);
  rc = await submit(vNone, { 'det_meet.det_meet_pick.selected_options': on });
  ok(rc.valid === true && rc.newDetails && rc.newDetails.Meet === '1', 'no Meet, ticked: Meet "1" (Move adds one)', rc.newDetails);
  rc = await submit(vNone, { 'start.start_pick.selected_option': { text: { type: 'plain_text', text: '1:00 PM' }, value: '13:00' }, 'end.end_pick.selected_option': { text: { type: 'plain_text', text: '2:00 PM' }, value: '14:00' } });
  ok(rc.valid === true && !(rc.newDetails && 'Meet' in rc.newDetails), 'a new time only: no Meet sent (kept as it is)', rc.newDetails);
  rc = await submit(cvOld, { 'start.start_pick.selected_option': { text: { type: 'plain_text', text: '1:00 PM' }, value: '13:00' }, 'end.end_pick.selected_option': { text: { type: 'plain_text', text: '2:00 PM' }, value: '14:00' } });
  ok(rc.valid === true && !(rc.newDetails && 'Meet' in rc.newDetails), 'an older button, unticked: nothing sent (any Meet kept)', rc.newDetails);
  rc = await submit(cvOld, { 'det_meet.det_meet_pick.selected_options': on });
  ok(rc.valid === true && rc.newDetails && rc.newDetails.Meet === '1', 'an older button, ticked: Meet "1" (Move adds one only if it has none)', rc.newDetails);

  console.log('Move v58: the Meet, the RSVP, the guests told');
  const REQ = { event_id: 'evm1', booking_date: '2026-12-16', title: 'LIKHA - Weekly sync', new_start_iso: '2026-12-16T14:00:00+08:00', new_end_iso: '2026-12-16T15:00:00+08:00',
    confirmed: true, requester: 'UBOOK01', authority: 'Standard', department: 'Marketing', requester_name: 'Booker Person', new_summary: '', new_details: '',
    people: JSON.stringify({ e: { 'ana@example.com': ['UANA01', 'Ana Guest'], 'ben.alt@example.com': ['UBEN01', 'Ben Guest'], 'booker@example.com': ['UBOOK01', 'Booker Person'] }, i: {} }) };
  const CONF = { conferenceId: 'abc-defg-hij', conferenceSolution: { key: { type: 'hangoutsMeet' }, name: 'Google Meet' }, entryPoints: [{ entryPointType: 'video', uri: LINK }], createRequest: { requestId: 'old' } };
  const MEV = { id: 'evm1', status: 'confirmed', summary: 'LIKHA - Weekly sync', description: 'Booked by: Booker Person | ref: UBOOK01 | Dept: Marketing\nSType: Meeting',
    start: { dateTime: '2026-12-16T10:00:00+08:00' }, end: { dateTime: '2026-12-16T11:00:00+08:00' }, location: 'Likha', creator: { email: 'kdc@example.com' }, organizer: { email: 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', self: true },
    attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }, { email: 'ana@example.com', responseStatus: 'accepted' }, { email: 'ben.alt@example.com', responseStatus: 'declined' },
      { email: 'client@outside.example', responseStatus: 'tentative', optional: true }, { email: 'kdc@example.com', self: true, organizer: true, responseStatus: 'accepted' }] };
  const rv = (o, e2) => new Function('$', '$input', node(MV, 'Resolve Booking').parameters.jsCode)(n => wrap(n === 'When Executed by Another Workflow' ? [{ json: Object.assign({}, REQ, o) }] : n === 'Find By Title' ? [{ json: { items: [] } }] : []), wrap([{ json: { items: [e2 || MEV] } }]))[0].json;
  let m = rv({});
  ok(m.verdict === 'CLEAR' && m.time_changed === true && m.attendees.filter(a => !/resource/.test(a.email)).every(a => a.responseStatus === 'needsAction'),
     'a new time: every guest back to "not answered" (asked again)', m.attendees);
  ok(JSON.stringify(m.guests) === JSON.stringify([{ id: 'UANA01', name: 'Ana Guest', email: 'ana@example.com' }, { id: 'UBEN01', name: 'Ben Guest', email: 'ben.alt@example.com' }]) && m.what === 'a meeting' && m.notify === true,
     'the guests in Bookers (by the email on the event), a meeting, notify on', [m.guests, m.what, m.notify]);
  m = rv({ new_start_iso: '2026-12-16T10:00:00+08:00', new_end_iso: '2026-12-16T11:00:00+08:00', new_rooms: 'Katha' });
  ok(m.time_changed === false && JSON.stringify(m.attendees.slice(1).map(a => a.responseStatus)) === '["accepted","declined","tentative"]' && m.attendees[3].optional === true,
     'same date and time (a new room): every answer kept', m.attendees);
  ok(!('conf' in rv({})), 'no Meet, nothing asked: conferenceData left alone');
  const MEVM = Object.assign({}, MEV, { hangoutLink: LINK, conferenceData: CONF });
  m = rv({}, MEVM);
  ok(m.had_meet && m.in_place === true && !('conf' in m), 'has a Meet, a new time that does not overlap: the same event changed in place, its Meet left as is (Move v60)', [m.in_place, m.conf]);
  const MEVX = Object.assign({}, MEVM, { organizer: { email: 'someone@example.com' } });
  m = rv({}, MEVX);
  ok(m.in_place === false && m.conf && m.conf.createRequest && m.conf.createRequest.conferenceSolutionKey.type === 'hangoutsMeet', 'has a Meet, a new event is needed (not organized here): a new Meet, not a copy (Google drops a copy)', m.conf);
  m = rv({ new_details: JSON.stringify({ Meet: '0' }) }, MEVM);
  ok(m.in_place ? m.conf === null : !('conf' in m), 'unticked: taken off (null on the same event; a new event simply has none)', [m.in_place, m.conf]);
  m = rv({ new_details: JSON.stringify({ Meet: '1' }) });
  ok(m.conf && m.conf.createRequest && m.conf.createRequest.conferenceSolutionKey.type === 'hangoutsMeet', 'ticked, none yet: a Meet asked for', m.conf);
  m = rv({ new_details: JSON.stringify({ Meet: '1' }) }, MEVM);
  ok(m.in_place && !('conf' in m), 'ticked, already has one: kept (not a second Meet)', m.conf);
  ok(/[?&]sendUpdates=(?:all|\{\{[^}]*'all' \}\})&conferenceDataVersion=1$/.test(node(MV, 'Create Replacement').parameters.url),   /* Move v65: quiet -> none */ 'Create Replacement: conferenceDataVersion=1');
  const cr = (j) => JSON.parse(new Function('$', '$json', 'return ' + node(MV, 'Create Replacement').parameters.jsonBody.replace(/^=\{\{/, '').replace(/\}\}$/, ''))(n => wrap([{ json: j }]), j));
  const MR = rv({}, MEVX);
  ok(cr(MR).conferenceData.createRequest.conferenceSolutionKey.type === 'hangoutsMeet', 'the body asks for the new Meet');
  ok(!('conferenceData' in cr(rv({}, MEVM))), 'in place: no conferenceData in the PATCH (the Meet untouched)');
  const MR0 = rv({}); ok(!('conferenceData' in cr(MR0)), 'no Meet: no conferenceData in the body (as before)');
  const MRn = Object.assign({}, MR, { conf: null }); ok(cr(MRn).conferenceData === null, 'taken off: conferenceData null');
  const brec = (co, cr2) => new Function('$', node(MV, 'Build Recipients').parameters.jsCode)(n => wrap(n === 'Resolve Booking' ? [{ json: co }] : n === 'When Executed by Another Workflow' ? [{ json: { requester: 'UBOOK01', requester_name: 'Booker Person', booking_date: '2026-12-16' } }]
    : n === 'Create Replacement' ? [{ json: cr2 }] : [{ json: {} }])).map(i => i.json);
  let rec = brec(rv({}, MEVM), { id: 'evm2', hangoutLink: LINK });
  const ga = rec.find(x => x.to === 'UANA01');
  ok(ga && /^A meeting you’re invited to was moved by Booker Person:/.test(ga.blocks[0].text.text) && ga.blocks[0].text.text.includes('📞 Go to <' + LINK + '|Google Meet>'), 'a guest: "A meeting you’re invited to was moved by …" with the booking and the Meet link', ga && ga.blocks[0].text.text);
  ok(ga.blocks[0].text.text.includes('\n\n🗓️ View booking in <' + EID('evm2', 'ana@example.com') + '|GCal>\n📞 Go to <' + LINK + '|Google Meet>'), 'Move v62: the guest\'s change message: "View booking in GCal" (the event as it is now, their copy) above the Meet line', ga.blocks[0].text.text);
  ok(/unfurl_links: false, unfurl_media: false/.test(node(MV, 'Send DMs').parameters.jsonBody), 'Move v62: no link preview');
  const grs = ga.blocks.find(b => b.block_id === 'rsvp');
  ok(grs && JSON.stringify(JSON.parse(grs.elements[0].value)) === JSON.stringify({ i: ['evm2'], e: 'ana@example.com', u: 'UANA01' }) && /please answer again/.test(ga.blocks.find(b => b.block_id === 'rsvp_q').text.text),
     'a new time: RSVP again ("please answer again") for the new event', ga.blocks);
  ok(rec.find(x => x.to === 'UBEN01') && !rec.find(x => x.to === 'UBOOK01'), 'each guest in Bookers, not the one who changed it');
  rec = brec(rv({ new_start_iso: '2026-12-16T10:00:00+08:00', new_end_iso: '2026-12-16T11:00:00+08:00', new_rooms: 'Katha' }, MEV), { id: 'evm1' });
  const gb = rec.find(x => x.to === 'UANA01');
  ok(gb && /was (?:changed|moved) by/.test(gb.blocks[0].text.text) && !gb.blocks.some(b => b.block_id === 'rsvp') && gb.blocks.some(b => b.type === 'actions' && b.elements[0].action_id === 'my_bookings'),
     'a new room, same time: told, no RSVP (their answer stands), My bookings', gb && gb.blocks);
  ok(gb.blocks[0].text.text.endsWith('\n\n🗓️ View booking in <' + EID('evm1', 'ana@example.com') + '|GCal>'), 'Move v62: no Meet: the GCal line only', gb.blocks[0].text.text);
  const MRT = Object.assign({}, MR, { guests: [] }); rec = brec(MRT, { id: 'evm2' });
  ok(!rec.some(x => /invited/.test(JSON.stringify(x.blocks))), 'no guests in Bookers: no guest messages');
  const rmv = await j1(MV, 'Return Moved', [], { 'Resolve Booking': [{ json: MR }], 'Create Replacement': [{ json: { id: 'evm2', hangoutLink: LINK, description: 'x' } }] });
  ok(rmv.status === 'MOVED' && rmv.hangout_link === LINK, 'Return Moved: hangout_link', rmv);

  console.log('Slack Interactions: the Changed card');
  const amSrc = node(SI, 'After Move').parameters.jsCode;
  ok(/mt: String\(r\.hangout_link \|\| ''\) \? 1 : 0[ ,}]/.test(amSrc) && /'📞 Go to <' \+ r\.hangout_link \+ '\|Google Meet>'/.test(amSrc), 'the Changed card: the Meet line; its Change button knows (mt)');

  console.log('Cancel v42: the guests are told');
  const CREQ = { event_id: 'evm1', requester: 'UBOOK01', confirmed: true, booking_date: '2026-12-16', title: 'LIKHA - Weekly sync', authority: 'Standard', department: 'Marketing', requester_name: 'Booker Person', people: REQ.people };
  const co = new Function('$', '$input', node(CX, 'Check Ownership').parameters.jsCode)(n => n === 'Find By Title' ? wrap([{ json: { items: [] } }]) : wrap([{ json: CREQ }]), wrap([{ json: { items: [MEV] } }]))[0].json;
  ok(co.verdict === 'CLEAR' && co.notify === true && co.guests.map(g => g.id).join() === 'UANA01,UBEN01', 'the guests in Bookers, notify on', co);
  const cr2 = new Function('$', '$input', node(CX, 'Build Recipients').parameters.jsCode)(n => wrap(n === 'Check Ownership' ? [{ json: co }] : n === 'When Executed by Another Workflow' ? [{ json: { requester: 'UBOOK01', requester_name: 'Booker Person', booking_date: '2026-12-16' } }] : [{ json: {} }]), wrap([])).map(i => i.json);
  const gc = cr2.find(x => x.to === 'UANA01');
  ok(gc && /^A meeting you were invited to was cancelled by Booker Person:/.test(gc.blocks[0].text.text) && gc.blocks[1].elements.map(e => e.action_id).join() === 'open_book,my_bookings' && cr2.length === 2,
     'each guest: "A meeting you were invited to was cancelled by …", Book a room / My bookings', cr2.map(x => [x.to, x.blocks[0].text.text.split('\n')[0]]));
  const co2 = new Function('$', '$input', node(CX, 'Check Ownership').parameters.jsCode)(n => n === 'Find By Title' ? wrap([{ json: { items: [] } }]) : wrap([{ json: CREQ }]), wrap([{ json: { items: [Object.assign({}, MEV, { attendees: [MEV.attendees[0]] })] } }]))[0].json;
  const CX0 = L(null, 'workflows/imported/cancel-booking-v41-imported.json');
  const co0 = new Function('$', '$input', node(CX0, 'Check Ownership').parameters.jsCode)(n => n === 'Find By Title' ? wrap([{ json: { items: [] } }]) : wrap([{ json: CREQ }]), wrap([{ json: { items: [Object.assign({}, MEV, { attendees: [MEV.attendees[0]] })] } }]))[0].json;
  ok(co2.verdict === 'CLEAR' && co2.guests.length === 0 && co2.notify === co0.notify, 'no guests: notify exactly as v41 decided', [co2.guests, co2.notify, co0.notify]);
  const cr3 = new Function('$', '$input', node(CX, 'Build Recipients').parameters.jsCode)(n => wrap(n === 'Check Ownership' ? [{ json: co2 }] : n === 'When Executed by Another Workflow' ? [{ json: { requester: 'UBOOK01', requester_name: 'Booker Person', booking_date: '2026-12-16' } }] : [{ json: {} }]), wrap([])).map(i => i.json);
  ok(cr3.length === 1 && cr3[0].skip === true, 'the owner cancelling their own meeting with no guests: nobody messaged (skip)', cr3);

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
