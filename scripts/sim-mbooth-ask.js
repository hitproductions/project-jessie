#!/usr/bin/env node
// M booths: "Already booked – Ask to use" on Book and Change; a booth changes hands only when its owner says yes (Howard, 4 Dec).
// Through the real nodes: Slack Interactions v101 (the booth's ask list on Book; Change: the ask group after a taken booth, Read
// Change, To Move, After Move's "Request sent"), Book Session v138 / Move Booking v51 (Decide Preempt), Finalize v12 (the booth's
// booking cancelled before a move), Consent Sweep v5 (no answer -> EXPIRED), Request Messages v8 (the wording, no attest button).
//   node scripts/sim-mbooth-ask.js [si] [book-session] [move] [finalize] [sweep] [request-messages]
const fs = require('fs');
const A = process.argv.slice(2);
const load = (i, f) => JSON.parse(fs.readFileSync((A[i] && A[i].length) ? A[i] : f, 'utf8'));
const SI = load(0, 'workflows/slack-interactions-v101.json'), BS = load(1, 'workflows/book-session-v138.json'), MV = load(2, 'workflows/move-booking-v51.json');
const FIN = load(3, 'workflows/finalize-consent-v12.json'), SW = load(4, 'workflows/consent-sweep-v5.json'), RM = load(5, 'workflows/request-messages-v8.json');
if (!/v101 \(Howard, 4 Dec\)/.test(JSON.stringify(SI.nodes))) { console.log('0 ok, 0 failed (an older build: v101 not in it)'); process.exit(0); }
const FX = require('./sim-fixture-rooms.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (wf, n) => wf.nodes.find(x => x.name === n);
const run = async (wf, name, input, outs) => {
  const $ = n => { if (outs[n] === undefined) { const e = () => { throw new Error(n + ' not executed'); }; return { first: e, all: e }; }
    return { first: () => (outs[n] || [])[0], all: () => outs[n] || [] }; };
  return new Function('$', '$input', 'return (async function(){' + node(wf, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} }, $, { first: () => input[0], all: () => input }); };
const j1 = async (...a) => ((await run(...a))[0] || {}).json;
const J = x => { try { return JSON.parse(x); } catch (e) { return null; } };
const nx = (wf, k) => ((wf.connections[k] || {}).main || []).map(o => (o || []).map(c => c.node).join('+'));
const rooms = FX.rooms.concat(['M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map(n => ({ id: 'r' + n.toLowerCase(), fields: { 'Room Name': n, 'Room Type': ['Recording Booth'] } })));
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms, sessionTypes: FX.sessionTypes, bookers: FX.bookers }) } }];
const ev = (id, title, ref, o) => Object.assign({ id, title, start: '2026-12-07', end: '2026-12-08', allDay: true, ref, recurring: false }, o || {});

(async () => {
  console.log('Book a room: an M booth');
  const sB = { date: '2026-12-07', t0: '00:00', t1: '23:59', allDay: true, purpose: '__booth', kind: 'booth', requester: 'U1', channel: 'D1', ext: 'x' };
  const RA = det => ({ status: 'OK', free_rooms: ['M2', 'M3', 'M5'], busy: det.map(d => d.room + ' (x)'), busy_detail: det });
  const step2 = async ra => (await j1(SI, 'Build Step 2', [{ json: ra }], { 'Read Step 1': [{ json: { s: sB } }], 'Read Cache 2': cache, 'Loc Projects 2': [] })).view;
  let v = await step2(RA([{ room: 'M8', events: [ev('a', 'M8 - Glenn', 'U9')] }, { room: 'M4', events: [ev('b', 'M4 - Jem', 'U8', { recurring: true, allDay: false, start: '2026-12-07T09:00:00+08:00', end: '2026-12-07T18:00:00+08:00' })] },
    { room: 'M1', events: [ev('c', 'M1 - Me', 'U1')] }, { room: 'M6', events: [ev('d', 'M6 - A', 'U5', { allDay: false, start: '2026-12-07T09:00:00+08:00', end: '2026-12-07T12:00:00+08:00' }), ev('e', 'M6 - B', 'U6', { allDay: false, start: '2026-12-07T13:00:00+08:00', end: '2026-12-07T15:00:00+08:00' })] },
    { room: 'M7', events: [ev('f', 'M7 - Marketing', '')] }]));
  const ro = v.blocks.find(b => b.block_id === 'room_other') || { element: {} }, grp = ro.element.option_groups || [];
  const ask = grp.find(g => g.label.text === 'Already booked – Ask to use');
  ok(!!ask, 'the group reads "Already booked – Ask to use" (M booths)', grp.map(g => g.label.text));
  ok(ask && ask.options.map(o => o.value + '=' + o.text.text).join() === 'ask:M|M8=M8 · Glenn, all day,ask:M|M4=M4 · Jem, 9:00 AM–6:00 PM',
    'a one-off booking (M8 · Glenn, all day) and a standing hold (M4 · Jem, 9–6) - each with whose it is and when', ask && ask.options);
  ok(ask && !ask.options.some(o => /M1|M6|M7/.test(o.value)), 'not: your own booking (M1), a booth with two bookings (M6), a booking with no owner (M7)');
  const lineOf = (nm) => code => code;   // (kept simple)
  const nt = node(SI, 'Note Toggle').parameters.jsCode, b2 = node(SI, 'Build Step 2').parameters.jsCode;
  ok([nt, b2].every(c => c.indexOf("'🔒 *' + room + ' is booked then*' + (info ? ' (' + info + ')' : '') + '. Jessie will ask them – they have until *' + dl + '* to answer. No answer keeps their booking.'") !== -1)
    && ![nt, b2].some(c => /it’s booked for you\./.test(c)), 'picking one: "M8 is booked then … they have until … No answer keeps their booking." (Build Step 2 and Note Toggle)');
  const sS = { date: '2026-12-07', t0: '14:00', t1: '16:00', purpose: 'Celebrity Recording', kind: 'studio', requester: 'U7', channel: 'D1', ext: 'x' };
  v = (await j1(SI, 'Build Step 2', [{ json: { status: 'OK', free_priority: ['Studio 7'], free_last_resort: [], busy: [], busy_detail: [] } }], { 'Read Step 1': [{ json: { s: sS } }], 'Read Cache 2': cache, 'Loc Projects 2': [] })).view;
  ok(!/Already booked – Ask to use/.test(JSON.stringify(v)), 'studios keep their own label');
  if (/v102 \(Howard, 4 Dec\)/.test(node(SI, 'Build Step 2').parameters.jsCode)) {
    console.log('v102: every M booth taken (Howard\'s screenshot, 4 Dec)');
    const all8 = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map((m, i) => ({ room: m, events: [ev('z' + i, m + ' - P' + i, 'U' + (20 + i))] }));
    v = await step2({ status: 'OK', free_rooms: [], busy: all8.map(d => d.room + ' (x)'), busy_detail: all8 });
    const tx = JSON.stringify(v.blocks);
    ok(/All M booths are taken then – you can request a booked room below\./.test(tx) && !/Nothing that does/.test(tx), '"All M booths are taken then – you can request a booked room below." (was "Nothing that does M booth is free then")', v.blocks.map(b => (b.text || {}).text).filter(Boolean));
    v = await step2({ status: 'OK', free_rooms: [], busy: all8.map(d => d.room + ' (x)'), busy_detail: all8.map(d => ({ room: d.room, events: [ev('y' + d.room, d.room + ' - Me', 'U1')] })) });
    ok(/All M booths are taken then\. Go \*Back\* and try another time\./.test(JSON.stringify(v.blocks)), 'nothing to ask for (all mine) -> "All M booths are taken then. Go Back and try another time."', v.blocks.map(b => (b.text || {}).text).filter(Boolean));
    const b2c = node(SI, 'Build Step 2').parameters.jsCode;
    ok(/'All meeting rooms are taken then'/.test(b2c) && /'All rooms are taken then'/.test(b2c) && /'All rooms for ' \+ label \+ ' are taken then'/.test(b2c) && /ONLY \+ ' is taken then'/.test(b2c),
      'meetings / events and maintenance / studio types / one-room types each say it their way');
    const allSI = JSON.stringify(SI.nodes.map(n => (n.parameters || {}).jsCode || ''));
    ok(!/Nothing that does|No vocal booth is free|No holding room is free|No other ' \+ kw|ask to use a booked one/.test(allSI), 'no old "nothing … free" wording left in any node');
  }

  console.log('Book Session v138: Decide Preempt');
  const REQ = o => Object.assign({ session_type: '', rooms: 'M8', description: 'Booked by: Howard | ref: U1', start_iso: '2026-12-07', end_iso: '2026-12-08', all_day: true, request_ok: true, reference_data: '{}' }, o || {});
  const cc = cs => ({ verdict: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: cs });
  const dp = async (c, o) => j1(BS, 'Decide Preempt', [{ json: c }], { 'When Executed by Another Workflow': [{ json: REQ(o) }] });
  let d = await dp(cc([{ id: 'a', summary: 'M8 - Glenn', description: 'Booked by: Glenn | ref: U9', recurring: false }]));
  ok(d.offer && d.open.kind === 'MBOOTH' && d.open.approver === 'U9' && d.open.approverName === 'Glenn' && d.open.incumbentEventId === 'a' && J(d.open.reqPayload).inc_recurring === false,
    'a one-off M booth booking -> an MBOOTH request to its owner (inc_recurring false)', d);
  d = await dp(cc([{ id: 'h', summary: 'M4 - Jem', description: 'ref: U8', recurring: true }]), { rooms: 'M4' });
  ok(d.offer && d.open.kind === 'MBOOTH' && J(d.open.reqPayload).inc_recurring === true, 'a standing hold -> as before (inc_recurring true)');
  d = await dp(cc([{ id: 'a', summary: 'M8 - A', description: 'ref: U9' }, { id: 'b', summary: 'M8 - B', description: 'ref: U5' }]));
  ok(!d.offer, 'two bookings in the way -> no request');
  d = await dp(cc([{ id: 'a', summary: 'M8 - Me', description: 'ref: U1' }]));
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'your own booking -> no request');
  d = await dp(cc([{ id: 'a', summary: 'M8 - Glenn', description: 'ref: U9' }]), { request_ok: false });
  ok(!d.offer && d.preemptReason === 'NOT_ASKED', 'not asked (a free booth picked) -> refused as before');

  console.log('Move Booking v51');
  ok(node(MV, 'When Executed by Another Workflow').parameters.workflowInputs.values.some(x => x.name === 'request_ok'), 'input request_ok');
  ok(node(MV, 'Open Consent Request').parameters.workflowInputs.value.kind === '={{ $json.open.kind }}', 'the request\'s kind passed to Open Consent Request (was always PREEMPT)');
  ok(/recurring: !!e\.recurringEventId/.test(node(MV, 'Check New Window').parameters.jsCode), 'clashes say whether they are a standing hold');
  const Rb = { title: 'M2 - Howard', original_id: 'o1', new_start: '2026-12-07T00:00:00+08:00', new_end: '2026-12-08T00:00:00+08:00', bookerRef: 'U1', bookerName: 'Howard', description: 'Booked by: Howard | ref: U1' };
  const mdp = async (c, o) => j1(MV, 'Decide Preempt', [{ json: c }], { 'Resolve Booking': [{ json: Rb }], 'When Executed by Another Workflow': [{ json: Object.assign({ new_rooms: 'M8', booking_date: '2026-12-06', request_ok: true, authority: '' }, o || {}) }] });
  d = await mdp(cc([{ id: 'a', summary: 'M8 - Glenn', description: 'ref: U9', recurring: false }]));
  const mp = d.open && J(d.open.reqPayload);
  ok(d.offer && d.open.kind === 'MBOOTH' && d.open.approver === 'U9' && d.open.requester === 'U1' && d.open.room === 'M8' && d.open.incumbentEventId === 'a'
    && mp.kind === 'move' && mp.event_id === 'o1' && mp.new_rooms === 'M8' && mp.new_start_iso === Rb.new_start && mp.inc_recurring === false, 'Change into a booked M booth, asked for -> an MBOOTH request; on a yes this booking is moved (kind move)', d);
  d = await mdp(cc([{ id: 'a', summary: 'M8 - Glenn', description: 'ref: U9' }]), { request_ok: false });
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'not asked -> no M booth request (as v50)');
  d = await mdp(cc([{ id: 'a', summary: 'M8 - Howard', description: 'ref: U1' }]));
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'your own booking in the way -> no request');
  d = await mdp(cc([{ id: 'a', summary: 'Studio 7 / X', description: 'ref: U9' }]), { new_rooms: 'Studio 7' });
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'a studio -> no M booth request');
  const rof = await j1(MV, 'Return Offer', [{ json: { request_id: 'R1', asked: 'Glenn', existing: false, deadline: 'D' } }], {});
  ok(rof.status === 'PREEMPT_PENDING' && rof.asked === 'Glenn', 'Return Offer passes on who was asked');

  console.log('Finalize Consent v12: an M booth move');
  ok(nx(FIN, 'Place Kind?')[0] === 'Cancel Hold M?' && nx(FIN, 'Cancel Hold M?').join('|') === 'Cancel Hold M|Move Requester' && nx(FIN, 'Cancel Hold M')[0] === 'Move Requester',
    'move -> Cancel Hold M? -> (M booth: its booking cancelled) -> Move Requester', [nx(FIN, 'Place Kind?'), nx(FIN, 'Cancel Hold M?')]);
  ok(JSON.stringify(node(FIN, 'Cancel Hold M').parameters) === JSON.stringify(node(FIN, 'Cancel Hold').parameters) && JSON.stringify(node(FIN, 'Cancel Hold M?').parameters) === JSON.stringify(node(FIN, 'Cancel Hold?').parameters),
    'the same cancel and the same test as the book path (MBOOTH with an event id)');
  ok(nx(FIN, 'Place Kind?')[1] === 'Cancel Hold?' && nx(FIN, 'Cancel Hold')[0] === 'Book Requester', 'the book path unchanged');

  console.log('Consent Sweep v5');
  const sd = (await run(SW, 'Sweep Decide', [{ json: { 'Request ID': 'M1', 'Status': 'PENDING', 'Kind': 'MBOOTH', 'Deadline': '2020-01-01T00:00:00Z' } }], {})).map(i => i.json);
  ok(sd.length === 1 && sd[0]._sweepAction === 'expire' && sd[0].Status === 'EXPIRED', 'an M booth request with no answer -> EXPIRED (their booking stays), not booked');

  console.log('Request Messages v8');
  const row = o => Object.assign({ 'Request ID': 'R8', 'Status': 'PENDING', 'Kind': 'MBOOTH', 'Requester': 'U1', 'Requester Name': 'Howard Luistro', 'Approver': 'U9', 'Approver Name': 'Glenn Cruz',
    'Approver 2': '', 'Approver 2 Name': '', 'Room/Booth': 'M8', 'Req Start': '2026-12-07', 'Req End': '2026-12-08', 'Incumbent Event Id': 'a', 'Incumbent Title': 'M8 - Glenn',
    'Deadline': '2026-12-06T18:00:00+08:00', 'Req Payload': JSON.stringify({ summary: 'M8 - Howard', rooms: 'M8', inc_recurring: false }), 'Messages': JSON.stringify({ m: [] }) }, o || {});
  const render = async (mode, r, extra) => (await run(RM, 'Render', [], { 'When Executed by Another Workflow': [{ json: { mode, row: JSON.stringify(r), extra: JSON.stringify(extra || {}) } }] })).map(i => i.json);
  let o = await render('open', row());
  const txt = x => JSON.stringify(x.blocks);
  const rq = o.find(x => x.r === 'r'), ap = o.find(x => x.r === 'a1');
  ok(rq && /Asked: Glenn( Cruz)? · they have until \*.+\* to answer\. No answer keeps their booking\./.test(txt(rq)) && !/cr_attest/.test(txt(rq)), 'requester: who was asked, by when, no answer keeps theirs; no "I\'ve cleared it with them"', rq && txt(rq));
  ok(ap && /asks to use M8 during your booking:/.test(txt(ap)) && /no answer keeps your booking\./.test(txt(ap)) && /Your booking on Mon, Dec 7 is cancelled, and M8 is booked for Howard Luistro\./.test(txt(ap)),
    'owner: "during your booking", no answer keeps it; Let them use it says their booking is cancelled', ap && txt(ap));
  o = await render('open', row({ 'Req Payload': JSON.stringify({ summary: 'M4 - Howard', rooms: 'M4', inc_recurring: true }) }));
  ok(/during your standing hold:/.test(txt(o.find(x => x.r === 'a1'))) && /taken off for that day only/.test(txt(o.find(x => x.r === 'a1'))), 'a standing hold keeps its words (an older row too)');
  o = await render('end', row({ 'Status': 'DONE', 'Resolved Via': 'allow' }), { how: 'allow' });
  const apE = o.find(x => x.r === 'a1');
  ok(apE && /is using M8 that day\./.test(txt(apE)) && !/Your hold stays/.test(txt(apE)), 'done, one-off: no "Your hold stays on the other days"', apE && txt(apE));
  o = await render('end', row({ 'Status': 'EXPIRED' }));
  ok(/stays booked/.test(txt(o.find(x => x.r === 'r'))), 'no answer: "M8 stays booked" to the requester');

  console.log('Change booking: after a taken M booth');
  const BK = { id: 'e1', d: '2026-12-07', s: '', e: '', r: 'M2', t: 'M2 - Howard', st: '' };
  const RC = { viewId: 'V1', user: 'U1', meta: { ch: 'D1', ts: '5.5', b: BK }, b: BK, n: { d: '2026-12-07', s: '00:00', e: '00:00', r: 'M8', allDay: true }, newRooms: 'M8', d: { who: 'Howard' } };
  const occ = { status: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: [{ summary: 'M8 - Glenn' }], free_gaps: [], same_day_slots: [] };
  const RAc = { status: 'OK', busy_detail: [{ room: 'M8', events: [ev('a', 'M8 - Glenn', 'U9')] }, { room: 'M1', events: [ev('c', 'M1 - Howard', 'U1')] },
    { room: 'M4', events: [ev('h', 'M4 - Jem', 'U8', { recurring: true })] }, { room: 'M6', events: [ev('d', 'M6 - A', 'U5'), ev('x', 'M6 - B', 'U6')] }, { room: 'M7', events: [ev('f', 'M7 - X', '')] }] };
  const base = { 'Read Change': [{ json: RC }], 'To Move': [{ json: {} }], 'Read Cache 7': cache, Move: [{ json: occ }], 'Room Availability C': [{ json: RAc }] };
  let am = await j1(SI, 'After Move', [{ json: RAc }], base);
  const rb = (am.view.blocks || []).find(b => b.block_id === 'room');
  const g = rb && rb.element.option_groups;
  ok(g && g.map(x => x.label.text).join() === 'Available,Already booked – Ask to use' && g[0].options.map(o => o.value).join() === 'M2,M3,M5' && rb.element.initial_option.value === 'M2',
    'the Room dropdown: Available (M2 picked) and Already booked – Ask to use', g);
  ok(g && g[1].options.map(o => o.value + '=' + o.text.text).join() === 'ask:M|M4=M4 · Jem, all day,ask:M|M8=M8 · Glenn, all day', '…the booked booths with whose they are (not mine, not two bookings, not no owner)', g && g[1].options);
  ok(/^M8 is taken then\. Free then: M2, M3, M5 – M2 is picked below\. Or (?:ask to use|request) a booked one(?: below)?\.$/.test(am.why), 'the problem line says so', am.why);
  const RAall = { status: 'OK', busy_detail: ['M2', 'M3', 'M4', 'M5', 'M6', 'M7'].map(m => ({ room: m, events: [ev('z' + m, m + ' - P' + m, 'U5')] })).concat(RAc.busy_detail.filter(x => x.room === 'M8' || x.room === 'M1')) };
  am = await j1(SI, 'After Move', [{ json: RAall }], Object.assign({}, base, { 'Room Availability C': [{ json: RAall }] }));
  const rb2 = am.view.blocks.find(b => b.block_id === 'room');
  ok(rb2.element.option_groups.length === 1 && !rb2.element.initial_option && /(?:no other M booth is free|all other M booths are taken) then – pick another date or time, or (?:ask to use|request) a booked one below\./i.test(am.why),
    'none free: only the ask group, nothing picked; "… or ask to use a booked one below."', [am.why, rb2.element]);
  const sci = (am.view.blocks || []).filter(b => b.element && b.element.option_groups).every(b => b.element.option_groups.every(gg => gg.options.length <= 100 && gg.options.every(o => o.text.text.length <= 75 && o.value.length <= 150)));
  ok(sci, 'Slack limits: 75-character labels, 150-character values');
  // Read Change -> To Move
  const rcCode = node(SI, 'Read Change').parameters.jsCode, tmCode = node(SI, 'To Move').parameters.jsCode;
  ok(/const _ak = String\(n\.r \|\| ''\)\.match\(\/\^ask:M\\\|\(M\\d\+\)\$\/i\); if \(_ak\) \{ n\.r = _ak\[1\]; n\.ask = 'M'; \}/.test(rcCode), 'Read Change: "ask:M|M8" -> M8, asked for');
  ok(/request_ok: !!\(R\.n && R\.n\.ask === 'M'\)/.test(tmCode), 'To Move: request_ok only for a booth asked for');
  // the request opened
  am = await j1(SI, 'After Move', [{ json: { status: 'PREEMPT_PENDING', request_id: 'R1', asked: 'Glenn Cruz' } }], Object.assign({}, base, { Move: [{ json: { status: 'PREEMPT_PENDING', request_id: 'R1', asked: 'Glenn Cruz' } }], 'Room Availability C': undefined }));
  ok(am.req && /📨 \*Request sent – M8\.\*\\nJessie asked Glenn Cruz\.\\nYour booking stays as it is until they answer\./.test(JSON.stringify(am.view.blocks)) && am.view.close.text === 'Done', 'Move opened the request -> "Request sent – M8", the booking stays until they answer', am.view);
  am = await j1(SI, 'After Move', [{ json: { status: 'PREEMPT_PENDING', existing: true } }], Object.assign({}, base, { Move: [{ json: { status: 'PREEMPT_PENDING', existing: true } }] }));
  ok(/You already asked for M8 then/.test(JSON.stringify(am.view.blocks)), 'asked twice -> "You already asked for M8 then"');
  // a studio change: no ask group (requests on Change are for M booths)
  const SB = { id: 'e9', d: '2026-12-07', s: '13:00', e: '15:00', r: 'Studio 3', t: 'KUBA / HL', st: 'VO Recording' };
  am = await j1(SI, 'After Move', [{ json: {} }], { 'Read Change': [{ json: { viewId: 'V1', user: 'U1', meta: {}, b: SB, n: { d: '2026-12-07', s: '14:00', e: '16:00', r: 'Studio 7' }, d: { st: 'VO Recording' } } }], 'To Move': [{ json: {} }], 'Read Cache 7': cache,
    Move: [{ json: Object.assign({}, occ, { conflicts: [{ summary: 'X' }] }) }], 'Room Availability C': [{ json: { status: 'OK', busy_detail: [{ room: 'Studio 7', events: [ev('s', 'X / Y / DR', 'U9')] }] } }] });
  ok(!/ask:/.test(JSON.stringify(am.view)), 'a studio change: no ask group');

  console.log('\n' + pass + ' ok, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('  FAIL  crashed: ' + e.stack); process.exit(1); });
