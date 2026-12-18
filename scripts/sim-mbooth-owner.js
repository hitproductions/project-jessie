#!/usr/bin/env node
// M booth owner fix (Howard, 18 Dec): an M booth booking made by hand in Google Calendar ("M5 - Ana", "M5 - GM": no ref:, no
// Booked by line) vanished from Book a room's booth list - not free, not "Already booked – Ask to use". Through the real nodes:
// Room Availability v29 (creator on each booked event), Slack Interactions v118 (Build Step 2's lists, After Move on Change,
// peopleMap's names), Book Session v144 / Move v66 (Decide Preempt: whose booth to ask). Fake people only.
//   node scripts/sim-mbooth-owner.js [ra] [si] [book-session] [move]
const fs = require('fs');
const A = process.argv.slice(2);
const load = (i, f) => JSON.parse(fs.readFileSync((A[i] && A[i].length) ? A[i] : f, 'utf8'));
const RA = load(0, 'workflows/room-availability-v29.json'), SI = load(1, 'workflows/slack-interactions-v119.json');
const BS = load(2, 'workflows/book-session-v144.json'), MV = load(3, 'workflows/move-booking-v66.json');
const FX = require('./sim-fixture-rooms.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (wf, n) => wf.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = async (wf, name, input, outs) => {
  const $ = n => { if (outs[n] === undefined) { const e = () => { throw new Error(n + ' not executed'); }; return { first: e, all: e }; }
    return { first: () => (outs[n] || [])[0], all: () => outs[n] || [] }; };
  return new Function('$', '$input', 'return (async function(){' + node(wf, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} }, $, { first: () => input[0], all: () => input }); };
const j1 = async (...a) => ((await run(...a))[0] || {}).json;
const J = x => { try { return JSON.parse(x); } catch (e) { return null; } };

// fake staff: Ana (made her own booking), Gil (title says "GM" - not his initials), two people who both go by "Jo"
const bookers = FX.bookers.concat([
  { id: 'x1', fields: { Name: 'Ana Ferrer', Initials: 'AF', 'Slack User ID': 'U40', Email: 'ana@example.com', Info: 'Subtitling Project Manager, Goes by Ana, AF.' } },
  { id: 'x2', fields: { Name: 'Gil Mora', Initials: 'MGM', 'Slack User ID': 'U41', Email: 'gil@example.com', 'Alt email': 'gil.m@example.com', Info: 'Post Engineer, Goes by Gil, MGM.' } },
  { id: 'x3', fields: { Name: 'Jo Lim', Initials: 'JL', 'Slack User ID': 'U42', Email: 'jo1@example.com', Info: 'Goes by Jo.' } },
  { id: 'x4', fields: { Name: 'Jo Tan', Initials: 'JT2', 'Slack User ID': 'U43', Email: 'jo2@example.com', Info: 'Goes by Jo.' } }]);
const rooms = FX.rooms.concat(['M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map(n => ({ id: 'r' + n.toLowerCase(), fields: { 'Room Name': n, 'Room Type': ['Recording Booth'] } })));
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms, sessionTypes: FX.sessionTypes, bookers }) } }];
const ev = (id, title, ref, o) => Object.assign({ id, title, start: '2026-12-18', end: '2026-12-19', allDay: true, ref, recurring: false, bookedBy: '', creator: '' }, o || {});

(async () => {
  console.log('Room Availability v29: who made each booked event');
  const REF = JSON.stringify({ rooms: ['M5', 'M6', 'Studio 7'].map((n, i) => ({ id: 'r' + i, name: n, vocalBooth: false, common: false })), types: [] });
  const RES5 = 'c_1889h30ci9noqjcbnoogad9qk75vq@resource.calendar.google.com';
  const cal = [{ id: 'g', summary: 'M5 - GM', location: 'KDC Plaza-Top Level-M5 (1)', start: { dateTime: '2026-12-18T00:00:00+08:00' }, end: { dateTime: '2026-12-19T00:00:00+08:00' },
    attendees: [{ email: RES5, resource: true, responseStatus: 'accepted' }], creator: { email: 'Gil@Example.com' } }];
  const r = new Function('$', '$input', node(RA, 'Compute Availability').parameters.jsCode)(
    n => n === 'Room Free Busy' ? wrap([{ json: {} }]) : wrap([{ json: { start_iso: '2026-12-18T00:00:00+08:00', end_iso: '2026-12-18T23:59:00+08:00', room: '', session_type: '', scope: '', hours: '', reference_data: REF } }]),
    wrap([{ json: { items: cal } }]))[0].json;
  const e5 = (((r.busy_detail || []).find(d => d.room === 'M5') || {}).events || [])[0] || {};
  ok(e5.title === 'M5 - GM' && e5.creator === 'gil@example.com' && e5.ref === '' && e5.bookedBy === '', 'a hand-made M5 booking: creator gil@example.com (lowercased), no ref:, no Booked by', e5);

  console.log('Book a room: the M booth lists (Slack Interactions v118)');
  const sB = { date: '2026-12-18', t0: '00:00', t1: '23:59', allDay: true, purpose: '__booth', kind: 'booth', requester: 'U1', channel: 'D1', ext: 'x' };
  const step2 = async (det, free, req) => (await j1(SI, 'Build Step 2', [{ json: { status: 'OK', free_rooms: free || ['M4'], busy: det.map(d => d.room + ' (x)'), busy_detail: det } }],
    { 'Read Step 1': [{ json: { s: Object.assign({}, sB, req ? { requester: req } : {}) } }], 'Read Cache 2': cache, 'Loc Projects 2': [] })).view;
  const asksOf = v => { const ro = (v.blocks || []).find(b => b.block_id === 'room_other') || { element: {} };
    const g = (ro.element.option_groups || []).find(x => /Ask to use/.test(x.label.text)); return g ? g.options.map(o => o.value + '=' + o.text.text) : []; };
  const alsoOf = v => ((v.blocks || []).filter(b => b.type === 'context').map(b => b.elements[0].text).find(t => /^Also booked then:/.test(t)) || '');
  const DET = [
    { room: 'M5', events: [ev('g', 'M5 - GM', '', { creator: 'gil@example.com' })] },                 // made by Gil, title not his name
    { room: 'M3', events: [ev('a', 'M3 - Ana', '', { creator: 'someone@example.com' })] },            // made by someone else for Ana
    { room: 'M8', events: [ev('j', 'M8 - Jo', '', { creator: 'nobody@example.com' })] },              // "Jo" = two people, maker unknown
    { room: 'M7', events: [ev('f', 'M7 - Visitor', '', { creator: 'guest@outside.com' })] },          // nobody in Bookers
    { room: 'M1', events: [ev('r', 'M1 - Rico', 'U9')] },                                                // Jessie's own (ref:)
    { room: 'M6', events: [ev('p', 'M6 - P', 'U5', { allDay: false, start: '2026-12-18T09:00:00+08:00', end: '2026-12-18T12:00:00+08:00' }),
      ev('q', 'M6 - Q', 'U6', { allDay: false, start: '2026-12-18T13:00:00+08:00', end: '2026-12-18T15:00:00+08:00' })] },
    { room: 'M2', events: [ev('h', 'M2 - Howard', '', { creator: 'x@example.com', title: 'M2 - Howard' })] }];   // the requester's own (title = Goes by Howard)
  let v = await step2(DET);
  const asks = asksOf(v);
  ok(asks.slice().sort().join() === 'ask:M|M1=M1 · Rico, all day,ask:M|M3=M3 · Ana, all day,ask:M|M5=M5 · GM, all day',
    'Already booked – Ask to use: M5 (made by Gil) and M3 (the title names Ana) now listed, with M1 as before', asks);
  ok(alsoOf(v) === 'Also booked then: M6 · 2 bookings · M7 · Visitor, all day · M8 · Jo, all day',
    'nobody to ask -> named under the list, not hidden: two bookings, a maker not in Bookers, a name two people share', alsoOf(v));
  ok(!/M2/.test(JSON.stringify(asks)) && !/M2/.test(alsoOf(v)), 'the requester\'s own booth booking (M2, title "Howard") is in neither list');
  v = await step2(DET.filter(d => d.room === 'M1'));
  ok(!alsoOf(v) && asksOf(v).length === 1, 'every booth Jessie booked -> no "Also booked then" line (as before)');
  v = await step2([{ room: 'M7', events: [ev('f', 'M7 - Visitor', '', { creator: 'guest@outside.com' })] }, { room: 'M8', events: [ev('j2', 'M8 - Jo', '', {})] }], []);
  const tx = JSON.stringify(v.blocks);
  ok(/All M booths are taken then\. Go \*Back\* and try another time\./.test(tx) && alsoOf(v) === 'Also booked then: M7 · Visitor, all day · M8 · Jo, all day',
    'nothing free, nothing to ask for -> "All M booths are taken then" and the taken ones named', v.blocks.map(b => (b.text || {}).text || (b.elements || [{}])[0].text).filter(Boolean));
  const sS = { date: '2026-12-18', t0: '14:00', t1: '16:00', purpose: 'Celebrity Recording', kind: 'studio', requester: 'U7', channel: 'D1', ext: 'x' };
  v = (await j1(SI, 'Build Step 2', [{ json: { status: 'OK', free_priority: ['Studio 7'], free_last_resort: [], busy: ['M7 (x)'], busy_detail: [{ room: 'M7', events: [ev('f', 'M7 - Visitor', '')] }] } }],
    { 'Read Step 1': [{ json: { s: sS } }], 'Read Cache 2': cache, 'Loc Projects 2': [] })).view;
  ok(!/Also booked then/.test(JSON.stringify(v)), 'a studio booking: no M booth line');
  ok(node(SI, 'Note Toggle').parameters.jsCode.indexOf('unasked: () => _UN.slice()') !== -1 && node(SI, 'Note Toggle').parameters.jsCode.indexOf('function __mOwner(') !== -1, 'Note Toggle\'s copy of ASK has the same rule');

  if (node(SI, 'Build Step 2').parameters.jsCode.indexOf('mine: () => _MINE.slice()') !== -1) {
    console.log('Slack Interactions v119: your own booking flagged, outside bookings named plainly');
    const secs = v => (v.blocks || []).filter(b => b.type === 'section' && b.text).map(b => b.text.text);
    const OUT = { room: 'M7', events: [ev('', 'Booked outside KDC Bookings', '', { allDay: false, start: '2026-12-18T05:00:00+08:00', end: '2026-12-18T10:00:00+08:00' })] };
    const MINE = { room: 'M2', events: [ev('m', 'M2 - Howard', 'U1')] };
    v = await step2([MINE, OUT, { room: 'M5', events: [ev('g', 'M5 - GM', '', { creator: 'gil@example.com' })] }]);
    const fl = secs(v).filter(t => /^📌/.test(t));
    ok(fl.length === 1 && fl[0] === '📌 You already have *M2* booked then (all day).', 'your own M2 booking -> "📌 You already have M2 booked then (all day)."', secs(v));
    const iFl = v.blocks.findIndex(b => b.text && /^📌/.test(b.text.text)), iRm = v.blocks.findIndex(b => b.block_id === 'room_label');
    ok(iFl !== -1 && iRm !== -1 && iFl < iRm, '…above the recommended rooms');
    ok(!asksOf(v).some(x => /M2/.test(x)) && !/M2/.test(alsoOf(v)), '…never under Ask to use or Also booked then');
    ok(alsoOf(v) === 'Also booked then: M7 · booked outside Jessie, 5:00 AM–10:00 AM', 'a booth booked outside Jessie: "M7 · booked outside Jessie, 5:00 AM–10:00 AM"', alsoOf(v));
    ok(asksOf(v).join() === 'ask:M|M5=M5 · GM, all day', 'the rest as v118 (M5 asked of its maker)');
    v = await step2([MINE, { room: 'M3', events: [ev('t', 'M3 - Howard', '', { allDay: false, start: '2026-12-18T13:00:00+08:00', end: '2026-12-18T15:00:00+08:00', creator: 'x@example.com' })] }]);
    ok(secs(v).filter(t => /^📌/.test(t))[0] === '📌 You already have *M2* booked then (all day) and *M3* booked then (1:00 PM–3:00 PM).', 'two of yours (one made by hand, title names you) -> both, in room order', secs(v));
    v = await step2([{ room: 'M8', events: [ev('j', 'M8 - Jo', 'U42')] }]);
    ok(!secs(v).some(t => /^📌/.test(t)), 'none of yours -> no flag');
    v = await step2(['M1', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map((m, i) => ({ room: m, events: [ev('z' + i, m + ' - Me', 'U1')] })).concat([MINE]), []);
    ok(secs(v).some(t => /^📌 You already have \*M1\*/.test(t)) && /All M booths are taken then\. Go \*Back\*/.test(JSON.stringify(v.blocks)), 'every booth yours, nothing free -> the flag and "All M booths are taken then"');
    const sSt = { date: '2026-12-18', t0: '14:00', t1: '16:00', purpose: 'Celebrity Recording', kind: 'studio', requester: 'U1', channel: 'D1', ext: 'x' };
    v = (await j1(SI, 'Build Step 2', [{ json: { status: 'OK', free_priority: ['Studio 7'], free_last_resort: [], busy: ['M2 (x)'], busy_detail: [MINE] } }], { 'Read Step 1': [{ json: { s: sSt } }], 'Read Cache 2': cache, 'Loc Projects 2': [] })).view;
    ok(!/📌/.test(JSON.stringify(v)), 'a studio booking: no booth flag');
    ok(node(SI, 'Note Toggle').parameters.jsCode.indexOf('mine: () => _MINE.slice()') !== -1, 'Note Toggle\'s ASK the same (its redraws keep the flag: it copies the view\'s blocks)');
  }

  console.log('Change into a booked booth (After Move)');
  const BK = { id: 'e1', d: '2026-12-18', s: '', e: '', r: 'M2', t: 'M2 - Howard', st: '' };
  const RC = { viewId: 'V1', user: 'U1', meta: { ch: 'D1', ts: '5.5', b: BK }, b: BK, n: { d: '2026-12-18', s: '00:00', e: '00:00', r: 'M5', allDay: true }, newRooms: 'M5', d: { who: 'Howard' } };
  const occ = { status: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: [{ summary: 'M5 - GM' }], free_gaps: [], same_day_slots: [] };
  const RAc = { status: 'OK', busy_detail: DET.filter(d => d.room !== 'M2') };
  const am = await j1(SI, 'After Move', [{ json: RAc }], { 'Read Change': [{ json: RC }], 'To Move': [{ json: {} }], 'Read Cache 7': cache, Move: [{ json: occ }], 'Room Availability C': [{ json: RAc }] });
  const rb = (am.view.blocks || []).find(b => b.block_id === 'room'), g = rb && (rb.element.option_groups || []).find(x => /Ask to use/.test(x.label.text));
  ok(g && g.options.map(o => o.value).join() === 'ask:M|M1,ask:M|M3,ask:M|M5', 'the Change form asks for M5 / M3 too (not M6, M7, M8)', g && g.options);

  console.log('peopleMap: names for Move');
  const tm = node(SI, 'To Move').parameters.jsCode;
  const pm = new Function('data', tm.slice(tm.indexOf('function _p161'), tm.indexOf('// v64 (Localization')) + '\nreturn peopleMap(data);')({ bookers });
  const P = J(pm) || {};
  ok(P.n && P.n['ana ferrer'] === 'U40' && P.n.ana === 'U40' && P.n.af === 'U40' && P.n.gil === 'U41' && P.n.jo === '' && P.e['gil.m@example.com'][0] === 'U41',
    'n: each Name and Goes by name -> Slack id; "jo" (two people) -> nobody; e: Alt email too', P.n);
  ok(['To Cancel', 'Later Plan'].every(k => node(SI, k).parameters.jsCode.indexOf('return JSON.stringify({ e, i, n }); }') !== -1), 'the same peopleMap in To Cancel and Later Plan');

  console.log('Book Session v144: whose booth to ask');
  ok(/creator: String\(\(ev\.creator && ev\.creator\.email\) \|\| ''\)/.test(node(BS, 'Check Conflicts').parameters.jsCode), 'Check Conflicts: each conflict carries its creator');
  const REQ = o => Object.assign({ session_type: '', rooms: 'M5', description: 'Booked by: Howard Luistro | ref: U1', start_iso: '2026-12-18', end_iso: '2026-12-19', all_day: true, request_ok: true, reference_data: '{}' }, o || {});
  const cc = cs => ({ verdict: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: cs });
  const AB = bookers.map(b => ({ json: b }));
  const dp = async (c, o) => j1(BS, 'Decide Preempt', [{ json: c }], { 'When Executed by Another Workflow': [{ json: REQ(o) }], 'All Bookers': AB });
  let d = await dp(cc([{ id: 'g', summary: 'M5 - GM', description: '', creator: 'gil@example.com', recurring: false }]));
  ok(d.offer && d.open.kind === 'MBOOTH' && d.open.approver === 'U41' && d.open.approverName === 'GM' && d.open.incumbentEventId === 'g', 'M5 - GM made by Gil -> a request to Gil (U41)', d);
  d = await dp(cc([{ id: 'g', summary: 'M5 - GM', description: '', creator: 'GIL.M@example.com' }]));
  ok(d.offer && d.open.approver === 'U41', 'his Alt email, any case -> Gil');
  d = await dp(cc([{ id: 'a', summary: 'M5 - Ana', description: '', creator: 'someone@example.com' }]));
  ok(d.offer && d.open.approver === 'U40', 'made by someone not in Bookers, the title names Ana (Goes by) -> Ana');
  d = await dp(cc([{ id: 'a', summary: 'M5 - AF', description: '' }]));
  ok(d.offer && d.open.approver === 'U40', 'the title gives initials (AF) -> Ana');
  d = await dp(cc([{ id: 'j', summary: 'M5 - Jo', description: '', creator: 'nobody@example.com' }]));
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), '"Jo" (two people), maker unknown -> nobody asked (as before)', d);
  d = await dp(cc([{ id: 'r', summary: 'M5 - Rico', description: 'ref: U9', creator: 'gil@example.com' }]));
  ok(d.offer && d.open.approver === 'U9', 'a ref: still wins over the creator');
  d = await dp(cc([{ id: 'h', summary: 'M5 - Howard', description: '', creator: 'x@example.com' }]));
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'the requester\'s own (title names them) -> no request to themselves');
  d = await dp(cc([{ id: 's', summary: 'X / Y', description: '', creator: 'gil@example.com' }]), { rooms: 'Studio 7' });
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'a studio -> no M booth request (studios unchanged)');

  console.log('Move v66: a change into a booked booth');
  ok(/creator: String\(\(e\.creator && e\.creator\.email\) \|\| ''\)/.test(node(MV, 'Check New Window').parameters.jsCode), 'Check New Window: each clash carries its creator');
  const Rb = { title: 'M2 - Howard', original_id: 'o1', new_start: '2026-12-18T00:00:00+08:00', new_end: '2026-12-19T00:00:00+08:00', bookerRef: 'U1', bookerName: 'Howard Luistro', description: 'Booked by: Howard Luistro | ref: U1' };
  const mdp = async (c, o) => j1(MV, 'Decide Preempt', [{ json: c }], { 'Resolve Booking': [{ json: Rb }],
    'When Executed by Another Workflow': [{ json: Object.assign({ new_rooms: 'M5', booking_date: '2026-12-18', request_ok: true, authority: '', people: pm }, o || {}) }] });
  d = await mdp(cc([{ id: 'g', summary: 'M5 - GM', description: '', creator: 'gil@example.com' }]));
  ok(d.offer && d.open.kind === 'MBOOTH' && d.open.approver === 'U41' && J(d.open.reqPayload).kind === 'move', 'M5 - GM made by Gil -> a request to Gil; on a yes this booking moves in', d);
  d = await mdp(cc([{ id: 'a', summary: 'M5 - Ana', description: '', creator: 'z@example.com' }]));
  ok(d.offer && d.open.approver === 'U40', 'the title names Ana -> Ana');
  d = await mdp(cc([{ id: 'b', summary: 'M5 - X', description: 'Booked by: Gil Mora', creator: '' }]));
  ok(d.offer && d.open.approver === 'U41', 'a Booked by line with no ref: -> that person (was nobody on Change)');
  d = await mdp(cc([{ id: 'j', summary: 'M5 - Jo', description: '', creator: '' }]));
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), '"Jo" -> nobody');
  d = await mdp(cc([{ id: 'g', summary: 'M5 - GM', description: '', creator: 'gil@example.com' }]), { people: '' });
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'an older caller with no people -> as before (no request)');
  d = await mdp(cc([{ id: 'h', summary: 'M5 - Howard', description: '', creator: '' }]));
  ok(!(d.offer && d.open && d.open.kind === 'MBOOTH'), 'your own (title names you) -> no request');

  console.log('\n' + pass + ' ok, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('  FAIL  crashed: ' + e.stack); process.exit(1); });
