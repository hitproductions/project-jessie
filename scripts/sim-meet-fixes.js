#!/usr/bin/env node
// The Meet / Change round from the first live test (Howard, 14 Dec, PENDING 177): Slack Interactions v110 + Move v60.
//   - the tick box's tick kept when another field redraws the form (it is not an input field any more)
//   - the Changed card's buttons carry the booking type ("What's it for?" filled in on a second change)
//   - My bookings shows the meetings you are invited to, with your RSVP and the buttons; RSVP Done answers on that row
//   - Move v60: a booking with a Meet is changed in place (the live test lost the Meet on a new event)
//   node scripts/sim-meet-fixes.js [slack-interactions v110] [move-booking v60] [slack-interactions before]
// Every name, email and Slack id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v110.json'), MV = L(process.argv[3], 'workflows/move-booking-v60.json');
const SIB = L(process.argv[4], 'workflows/imported/slack-interactions-v109-imported.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + node(w, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const FX = require('./sim-fixture-rooms.js');
const P = (id, name, dept, email) => ({ id: 'r' + id, fields: { Name: name, Initials: name.split(' ').map(x => x[0]).join(''), 'Slack User ID': id, Department: [dept], Info: 'Account Manager', Email: email } });
const BOOKERS = [P('UBOOK01', 'Booker Person', 'Sales & Accounts', 'booker@example.com'), P('UANA01', 'Ana Guest', 'Marketing', 'ana@example.com')];
const ST = t => ({ id: 'st-' + t, fields: { Type: t, 'Room Requirements': '', Priority: [], 'Last Resort': [], 'Engineer Role Required': [] } });
const DATA = { rooms: FX.rooms, sessionTypes: FX.sessionTypes.filter(x => !/^(Meeting|Event)$/.test(x.fields.Type)).concat([ST('Meeting'), ST('Event')]), bookers: BOOKERS };
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify(DATA) } }];
const LIKHA = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com', CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com';
const LINK = 'https://meet.google.com/abc-defg-hij';
const dup = bl => { const s = new Set(), d = []; for (const b of bl || []) if (b.block_id) { if (s.has(b.block_id)) d.push(b.block_id); s.add(b.block_id); } return d; };
const ON = [{ text: { type: 'plain_text', text: 'Add Google Meet' }, value: 'meet' }];

(async () => {
  console.log('The Add Google Meet tick kept when the form redraws');
  const conv = new Function('$', node(SI, 'Render My Bookings').parameters.jsCode.replace(/\n(const|let) [A-Za-z_]+ = \$\([\s\S]*$/, '') + '\nreturn { bkValue };')(() => wrap([]));
  const BK = { id: 'evm1', d: '2026-12-16', s: '10:00', e: '11:00', r: 'Likha', t: 'LIKHA - Weekly sync', st: 'Meeting', mt: 0, g: 'ana@example.com' };
  const bc = (await run(SI, 'Build Change', [], { 'Check Signature': [{ json: { triggerId: 'T1', user: 'UBOOK01' } }], 'Read Cache 6': cache,
    'Read Request': [{ json: { payload: { actions: [{ action_id: 'bk_change', value: conv.bkValue(BK) }], container: { channel_id: 'D1', message_ts: '1.1' } } } }] }))[0].json.view;
  const dm = bc.blocks.find(b => b.block_id === 'det_meet');
  ok(dm && dm.type === 'actions' && dm.elements[0].options[0].text.text === 'Add Google Meet' && !dm.elements[0].initial_options, 'the Change form: "Add Google Meet", no heading, unticked (no Meet yet)', dm);
  ok(!dup(bc.blocks).length, 'no block id twice', dup(bc.blocks));
  // the person ticks it, then picks another booking type (the form redraws through Note Toggle)
  const st = { det_meet: { det_meet_pick: { type: 'checkboxes', selected_options: ON } }, purpose_c: { purpose_c: { type: 'static_select', selected_option: { value: 'Event' } } } };
  const nt = (await run(SI, 'Note Toggle', [], { 'Read Cache 9': cache, 'Read Request': [{ json: { payload: { type: 'block_actions', view: Object.assign({ id: 'V1', hash: 'h' }, bc, { state: { values: st } }),
    actions: [{ action_id: 'purpose_c', block_id: 'purpose_c', selected_option: { value: 'Event' } }] } } }] }))[0].json;
  const v2 = nt.view || nt;
  const dm2 = (v2.blocks || []).find(b => b.block_id === 'det_meet');
  ok(dm2 && (dm2.elements[0].initial_options || []).length === 1, 'the type changed: the form redraws with the box still ticked', dm2);
  ok(!dup(v2.blocks).length, 'the redraw: no block id twice', dup(v2.blocks));
  // Book a room's step 2: a room picked redraws the form
  const s2 = { type: 'modal', callback_id: 'book_step2', private_metadata: '{}', blocks: [{ type: 'actions', block_id: 'meet', elements: [{ type: 'checkboxes', action_id: 'meet_pick', options: ON }] },
    { type: 'input', block_id: 'notes', optional: true, label: { type: 'plain_text', text: 'Note' }, element: { type: 'plain_text_input', action_id: 'notes_in' } }] };
  const ns = (await run(SI, 'Note Toggle', [], { 'Read Cache 9': cache, 'Read Request': [{ json: { payload: { type: 'block_actions', view: Object.assign({ id: 'V2', hash: 'h' }, s2, { state: { values: { meet: { meet_pick: { selected_options: ON } } } } }),
    actions: [{ action_id: 'engineer_pick', selected_options: [] }] } } }] }))[0].json;
  const mb = ((ns.view || {}).blocks || []).find(b => b.block_id === 'meet');
  ok(mb && (mb.elements[0].initial_options || []).length === 1, 'Book a room: another field picked - the box still ticked', mb);

  console.log('The Changed card\'s Change button carries the booking type');
  const RC = { viewId: 'V1', user: 'UBOOK01', meta: { ch: 'D1', ts: '5.5' }, b: { id: 'e1', d: '2026-12-16', s: '10:00', e: '11:00', r: 'Likha', t: 'LIKHA - Weekly sync', st: 'Meeting' },
    n: { d: '2026-12-16', s: '13:00', e: '14:00', r: 'Likha' }, d: null };
  const amv = async (si, rc) => (await run(si, 'After Move', [{ json: { status: 'MOVED', event_id: 'e1', description: '', hangout_link: LINK } }], { 'Read Change': [{ json: rc }], 'To Move': [{ json: {} }], 'Read Cache 7': cache }))[0].json;
  const btn = x => [].concat(x.dmBlocks || x.blocks || []).reduce((a, b) => a.concat(b.elements || []), []).find(e => e.action_id === 'bk_change');
  let am = await amv(SI, RC);
  ok(JSON.parse(btn(am).value).st === 'Meeting', 'the Changed card\'s button: st "Meeting" - the next Change opens with "What\'s it for?" filled in', btn(am).value);
  ok(!JSON.parse(btn(await amv(SIB, RC)).value).st, '(v109 left it out - the empty "What\'s it for?" in the live test)');
  am = await amv(SI, Object.assign({}, RC, { d: { st: 'Event' } }));
  ok(JSON.parse(btn(am).value).st === 'Event', 'a type picked on the form: that type', btn(am).value);
  am = await amv(SI, Object.assign({}, RC, { b: Object.assign({}, RC.b, { t: 'KUBA / Client / HL', r: 'Studio 7', st: 'VO Recording' }) }));
  ok(JSON.parse(btn(am).value).st === 'VO Recording', 'a studio booking: its type too (every kind had this)');
  const card = am.card;
  ok(/\n\n🗓️ View booking in <[^>]+\|GCal>\n📞 Go to <https:\/\/meet\.google\.com\/abc-defg-hij\|Google Meet>/.test(card), 'the Changed card: the Meet line under the GCal line', card);

  console.log('My bookings: the meetings you are invited to');
  const ev = (id, sum, start, end, desc, att, extra) => Object.assign({ id, status: 'confirmed', summary: sum, description: desc, start: { dateTime: start }, end: { dateTime: end },
    organizer: { email: CAL, self: true }, creator: { email: 'kdc@example.com' }, attendees: att }, extra || {});
  const MINE = ev('m1', 'LIKHA - Booker sync', '2026-12-16T09:00:00+08:00', '2026-12-16T10:00:00+08:00', 'Booked by: Booker Person | ref: UBOOK01\nSType: Meeting', [{ email: LIKHA, resource: true }]);
  const INV = ev('i1', 'KATHA - Team review', '2026-12-17T14:00:00+08:00', '2026-12-17T15:00:00+08:00', 'Booked by: Someone Else | ref: UOTHER1\nSType: Meeting',
    [{ email: LIKHA, resource: true }, { email: 'Booker@Example.com', responseStatus: 'tentative' }, { email: 'ana@example.com', responseStatus: 'accepted' }], { hangoutLink: LINK });
  const INV2 = ev('i2', 'LIKHA - All hands', '2026-12-18T09:00:00+08:00', '2026-12-18T10:00:00+08:00', 'Booked by: Someone Else | ref: UOTHER1\nSType: Event', [{ email: 'booker@example.com', responseStatus: 'needsAction' }]);
  const NOT = ev('n1', 'LIKHA - Not mine', '2026-12-18T11:00:00+08:00', '2026-12-18T12:00:00+08:00', 'Booked by: Someone Else | ref: UOTHER1', [{ email: 'ana@example.com' }]);
  const rmb = async (si, user, items) => (await run(si, 'Render My Bookings', [{ json: { items } }], { 'My Window': [{ json: { user, start: '2026-12-14', end: '2026-12-21', channel: 'D1' } }], 'Read Cache 4': cache }))[0].json;
  const r = await rmb(SI, 'UBOOK01', [MINE, INV, INV2, NOT]);
  const ids = x => x.blocks.filter(b => /^bk_/.test(b.block_id || '')).map(b => b.block_id.slice(3)).join();
  ok(ids(r) === 'm1,i1,i2', 'yours, then the two you are invited to (by your email, any case), in date order; not others\'', ids(r));
  ok(ids(await rmb(SIB, 'UBOOK01', [MINE, INV, INV2, NOT])) === 'm1', '(v109 showed only yours)');
  const row = id => r.blocks.filter(b => String(b.block_id || '').endsWith(id));
  const i1 = row('i1');
  ok((/_You’re invited_/.test(i1[0].text.text) || i1.some(b => /^rsvp_q~/.test(b.block_id || ''))) && (i1[0].text.text.includes('📞 Go to <' + LINK + '|Google Meet>') || i1.some(b => b.block_id === 'bkn_i1' && b.elements[0].text.includes('<' + LINK + '|Google Meet>')) || i1[0].text.text.includes(' • 📞 <' + LINK + '|GMeet>')), 'the invited row: "You\'re invited" and the Meet link (SI v113: on its small links line; v114: "• 📞 GMeet" on the date line)', i1.map(b => (b.text || b.elements[0] || {}).text));
  ok(i1.some(b => b.block_id === 'rsvp_q~i1' && b.elements[0].text === '*RSVP:* ❔ Maybe'), 'your answer: "RSVP: ❔ Maybe" (from the event)');
  const rb = i1.find(b => b.block_id === 'rsvp~i1');
  ok(rb && rb.elements.map(e => e.action_id).join() === 'rsvp_yes,rsvp_no,rsvp_maybe' && rb.elements.find(e => e.style === 'primary').action_id === 'rsvp_maybe', 'the RSVP buttons, Maybe highlighted', rb);
  ok(JSON.stringify(JSON.parse(rb.elements[0].value)) === JSON.stringify({ i: ['i1'], e: 'booker@example.com', u: 'UBOOK01' }), 'the button: this event, your email on it, only you', rb.elements[0].value);
  ok(!/bk_change|bk_cancel/.test(JSON.stringify(i1)), 'no Change / Cancel on a booking that is not yours');
  ok(row('i2').some(b => b.block_id === 'rsvp_q~i2' && /not answered yet/.test(b.elements[0].text)) && !row('i2').some(b => (b.elements || []).some(e => e.style === 'primary')), 'not answered: "RSVP: not answered yet", nothing highlighted');
  ok(/bk_change/.test(JSON.stringify(row('m1'))), 'your own booking: Change / Cancel as before');
  ok(!/📞/.test(row('m1')[0].text.text) && !/📞/.test(row('i2')[0].text.text), 'no Meet: no line');
  ok(!dup(r.blocks).length, 'no block id twice (each invited row its own RSVP ids)', dup(r.blocks));
  const ana = await rmb(SI, 'UANA01', [MINE, INV, INV2, NOT]);
  ok(ids(ana) === 'i1,n1' && ana.blocks.find(b => b.block_id === 'rsvp_q~i1').elements[0].text === '*RSVP:* ✅ Attending', 'another guest: their own invitations and answers', ids(ana));

  console.log('RSVP from My bookings: the answer on the row tapped');
  const P = { payload: { type: 'block_actions', container: { channel_id: 'D1', message_ts: '7.7' }, actions: [{ action_id: 'rsvp_yes', block_id: 'rsvp~i1', value: rb.elements[0].value }], message: { ts: '7.7', text: 'x', blocks: r.blocks } } };
  const done = (await run(SI, 'RSVP Done', [], { 'RSVP Plan': [{ json: { go: true, id: 'i1', email: 'booker@example.com', ans: 'accepted' } }],
    'RSVP Patch': [{ json: { attendees: [{ email: 'booker@example.com', responseStatus: 'accepted' }] } }], 'Read Request': [{ json: P }], 'Get Message RSVP': [{ json: { messages: [{ ts: '7.7', text: 'x', blocks: r.blocks }] } }] }))[0].json;
  const q1 = done.blocks.find(b => b.block_id === 'rsvp_q~i1'), q2 = done.blocks.find(b => b.block_id === 'rsvp_q~i2');
  ok(q1.elements[0].text === '*RSVP:* ✅ Attending' && done.blocks.find(b => b.block_id === 'rsvp~i1').elements.find(e => e.style === 'primary').action_id === 'rsvp_yes', 'that row: "RSVP: ✅ Attending", Attending highlighted', q1);
  ok(/not answered yet/.test(q2.elements[0].text), 'the other invited row: unchanged');
  ok(done.blocks.length === r.blocks.length && done.channel === 'D1' && done.ts === '7.7', 'the same message, every row kept');
  const P0 = { payload: { type: 'block_actions', container: { channel_id: 'D1', message_ts: '8.8' }, actions: [{ action_id: 'rsvp_no', block_id: 'rsvp', value: '{}' }],
    message: { ts: '8.8', text: 'x', blocks: [{ type: 'section', block_id: 'rsvp_q', text: { type: 'mrkdwn', text: '*RSVP:*' } }, { type: 'actions', block_id: 'rsvp', elements: [{ type: 'button', action_id: 'rsvp_no', value: '{}' }] }] } } };
  const d0 = (await run(SI, 'RSVP Done', [], { 'RSVP Plan': [{ json: { go: true, id: 'e9', email: 'ana@example.com', ans: 'declined' } }], 'RSVP Patch': [{ json: { attendees: [{ email: 'ana@example.com', responseStatus: 'declined' }] } }],
    'Read Request': [{ json: P0 }], 'Get Message RSVP': [{ json: {} }] }))[0].json;
  ok(d0.blocks[0].text.text === '*RSVP:* ❌ Not attending', 'the guests\' invite message (block "rsvp"): as before');

  console.log('Move v60: a booking with a Meet keeps its event');
  const REQ = { event_id: 'evm1', booking_date: '2026-12-14', title: 'LIKHA - MEETING TEST', new_start_iso: '2026-12-14T21:00:00+08:00', new_end_iso: '2026-12-14T22:00:00+08:00',
    confirmed: true, requester: 'UBOOK01', authority: 'Standard', department: 'Audio Post', requester_name: 'Booker Person', new_summary: '', new_rooms: '', people: JSON.stringify({ e: {}, i: {} }) };
  const MEV = { id: 'evm1', status: 'confirmed', summary: 'LIKHA - MEETING TEST', description: 'Booked by: Booker Person | ref: UBOOK01 | Dept: Audio Post\nSType: Meeting',
    start: { dateTime: '2026-12-14T07:00:00+08:00' }, end: { dateTime: '2026-12-14T08:00:00+08:00' }, organizer: { email: CAL, self: true }, location: 'Likha',
    attendees: [{ email: LIKHA, resource: true, responseStatus: 'accepted' }], hangoutLink: LINK, conferenceData: { conferenceId: 'abc-defg-hij', conferenceSolution: { key: { type: 'hangoutsMeet' } }, entryPoints: [{ entryPointType: 'video', uri: LINK }] } };
  const rv = (w, o, e2) => new Function('$', '$input', node(w, 'Resolve Booking').parameters.jsCode)(n => wrap(n === 'When Executed by Another Workflow' ? [{ json: Object.assign({}, REQ, o) }] : n === 'Find By Title' ? [{ json: { items: [] } }] : []), wrap([{ json: { items: [e2 || MEV] } }]))[0].json;
  const MVB = L(null, 'workflows/imported/move-booking-v59-imported.json');
  let m = rv(MV, {});
  ok(m.verdict === 'CLEAR' && m.in_place === true && !('conf' in m), 'the live test\'s change (7-8 AM -> 9-10 PM, no overlap): the same event updated, its Meet untouched', [m.in_place, m.conf]);
  const b0 = rv(MVB, {});
  ok(b0.in_place === false && b0.conf && b0.conf.conferenceId, '(v59: a new event with the Meet copied - Google dropped it; the live booking lost its Meet)');
  m = rv(MV, { new_rooms: 'Katha', new_start_iso: '2026-12-15T21:00:00+08:00', new_end_iso: '2026-12-15T22:00:00+08:00' });
  ok(m.in_place === true, 'another day and another room: still in place');
  m = rv(MV, { new_details: JSON.stringify({ Meet: '0' }) });
  ok(m.in_place === true && m.conf === null, 'unticked: in place, the Meet taken off (null)');
  m = rv(MV, {}, Object.assign({}, MEV, { hangoutLink: undefined, conferenceData: undefined }));
  ok(m.in_place === false && !('conf' in m), 'no Meet, no overlap: a new event, as before');
  m = rv(MV, {}, Object.assign({}, MEV, { start: { date: '2026-12-14' }, end: { date: '2026-12-15' } }));
  ok(m.in_place === false && m.conf && m.conf.createRequest, 'an all-day booking with a Meet (a new event): a new Meet, not a copy');

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
