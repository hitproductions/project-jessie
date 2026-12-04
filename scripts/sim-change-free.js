#!/usr/bin/env node
// Slack Interactions v100 (Howard's Slack test, 4 Dec): a change into a taken room ("M8 is taken then.") came back with every room
// of that kind in the Room dropdown and no suggestion. Now Room Availability C is asked about the new time; After Move names the
// free rooms and lists only those. Runs After Move and To RA Change through the real code, and checks the wiring.
//   node scripts/sim-change-free.js [slack-interactions v100]
const fs = require('fs');
const si = JSON.parse(fs.readFileSync(process.argv[2] || 'workflows/slack-interactions-v100.json', 'utf8'));
if (!si.nodes.some(n => n.name === 'Room Availability C')) { console.log('0 ok, 0 failed (an older build: v100 not in it)'); process.exit(0); }
const FX = require('./sim-fixture-rooms.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 600))); } };
const code = n => si.nodes.find(x => x.name === n).parameters.jsCode;
const run = async (name, input, outs) => { const $ = n => ({ first: () => { if (!(n in outs)) throw new Error('not run: ' + n); return outs[n][0]; }, all: () => outs[n] || [] });
  return new Function('$', '$input', 'return (async function(){' + code(name) + '\n})();')($, { first: () => input[0], all: () => input }); };
const j1 = async (...a) => ((await run(...a))[0] || {}).json;
const rooms = FX.rooms.concat(['M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map(n => ({ id: 'r' + n.toLowerCase(), fields: { 'Room Name': n, 'Room Type': ['Recording Booth'] } })));
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms, sessionTypes: FX.sessionTypes, bookers: FX.bookers }) } }];
const blk = (v, id) => (v.blocks || []).find(b => b.block_id === id);
const optsOf = v => [].concat((blk(v, 'room') || { element: {} }).element.options || []).map(o => o.value);
const occ = { status: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: [{ summary: 'M8 - Someone' }], free_gaps: [], same_day_slots: [] };
const busy = (room, id) => ({ room, events: [{ id: id || 'other', title: 'X' }] });

(async () => {
  console.log('M booth, all day, moved to a date where M8 is taken (the Slack test)');
  const BK = { id: 'e1', d: '2026-12-06', s: '', e: '', r: 'M8', t: 'M8 - Howard', st: '' };
  const RC = { viewId: 'V1', user: 'U1', meta: { ch: 'D1', ts: '5.5', b: BK }, b: BK, n: { d: '2026-12-07', s: '00:00', e: '00:00', r: 'M8', allDay: true }, d: { who: 'Howard' } };
  const base = { 'Read Change': [{ json: RC }], 'To Move': [{ json: {} }], 'Read Cache 7': cache };
  // before (no Room Availability C run): as v99
  let am = await j1('After Move', [{ json: occ }], base);
  ok(am.why === 'M8 is taken then.' && optsOf(am.view).length >= 8, 'no availability read -> as before ("M8 is taken then.", every M booth)', [am.why, optsOf(am.view)]);
  const RA = { status: 'OK', busy_detail: [busy('M8'), busy('M2'), busy('M4'), busy('Studio 7')] };
  am = await j1('After Move', [{ json: RA }], Object.assign({ Move: [{ json: occ }], 'Room Availability C': [{ json: RA }] }, base));
  ok(optsOf(am.view).join() === 'M1,M3,M5,M6,M7', 'the Room dropdown lists only the free M booths', optsOf(am.view));
  ok(blk(am.view, 'room').element.initial_option.value === 'M1', 'the first free one is picked');
  ok(am.why === 'M8 is taken then. Free then: M1, M3, M5, M6, M7 – M1 is picked below.', 'the problem line names them', am.why);
  ok(/⚠️ M8 is taken then\. Free then: M1/.test(JSON.stringify(am.view.blocks)), '...on the form');
  ok(blk(am.view, 'allday_toggle') && blk(am.view, 'date').element.initial_date === '2026-12-07', 'the new date and All day kept');
  // the Move result is read by name, not the input (Room Availability C's status OK is not a move)
  ok(am.ok === false, 'still a problem, not "Changed" (the input is Room Availability C\'s answer)');

  const RAall = { status: 'OK', busy_detail: ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map(n => busy(n)) };
  am = await j1('After Move', [{ json: RAall }], Object.assign({ Move: [{ json: occ }], 'Room Availability C': [{ json: RAall }] }, base));
  ok(['M8 is taken then. No other M booth is free then – pick another date or time.', 'M8 is taken then. All other M booths are taken then – pick another date or time.'].indexOf(am.why) !== -1, 'none free -> "No other M booth is free then"', am.why);
  ok(optsOf(am.view).join() === 'M8', '...and the dropdown keeps the room picked (Slack needs one option)', optsOf(am.view));

  const RAbad = { status: 'ERROR' };
  am = await j1('After Move', [{ json: RAbad }], Object.assign({ Move: [{ json: occ }], 'Room Availability C': [{ json: RAbad }] }, base));
  ok(am.why === 'M8 is taken then.' && optsOf(am.view).length >= 8, 'a failed read -> the form exactly as before');

  console.log('A studio session: usual rooms first; the booking\'s own room counts as free');
  const SB = { id: 'e9', d: '2026-12-07', s: '13:00', e: '15:00', r: 'Studio 3', t: 'KUBA / HL', st: 'VO Recording' };
  const RCs = { viewId: 'V1', user: 'U1', meta: { ch: 'D1', ts: '5.5', b: SB }, b: SB, n: { d: '2026-12-07', s: '14:00', e: '16:00', r: 'Studio 7' }, d: { project: 'KUBA', client: '', en: 'U1', ar: 'none', st: 'VO Recording' } };
  const occ7 = Object.assign({}, occ, { conflicts: [{ summary: 'OTHER / X' }], free_gaps: [{ start: '2026-12-07T16:00:00+08:00', end: '2026-12-07T18:00:00+08:00' }] });
  const RAs = { status: 'OK', busy_detail: [busy('Studio 7'), busy('Studio 8'), busy('Studio 3', 'e9'), busy('Studio 1')] };
  am = await j1('After Move', [{ json: RAs }], { Move: [{ json: occ7 }], 'Room Availability C': [{ json: RAs }], 'Read Change': [{ json: RCs }], 'To Move': [{ json: {} }], 'Read Cache 7': cache });
  const so = optsOf(am.view);
  ok(so.indexOf('Studio 7') === -1 && so.indexOf('Studio 8') === -1 && so.indexOf('Studio 1') === -1, 'taken studios left out', so);
  ok(so[0] === 'Studio F' && so[1] === 'Studio C', 'the usual VO rooms that are free come first (Studio F, Studio C)', so);
  ok(so.indexOf('Studio 3') !== -1, 'the booking\'s own room (held only by itself) is free', so);
  ok(/^Studio 7 is taken then\. Free that day: 4:00 PM – 6:00 PM\. Free then: Studio F, Studio C, /.test(am.why), 'the same room\'s free times kept, then the free studios', am.why);

  console.log('Another problem (not a taken room): unchanged');
  am = await j1('After Move', [{ json: { status: 'REJECTED', reason: 'NOT_YOURS' } }], Object.assign({ Move: [{ json: { status: 'REJECTED', reason: 'NOT_YOURS' } }] }, base));
  ok(/Only the booker/.test(am.why) && optsOf(am.view).length >= 8, 'NOT_YOURS as before');
  am = await j1('After Move', [{ json: { status: 'MOVED', event_id: 'e2', description: 'ref: U1' } }], Object.assign({ Move: [{ json: { status: 'MOVED', event_id: 'e2', description: 'ref: U1' } }] }, base));
  ok(am.ok === true && /Changed/.test(am.card) && /View booking in <https:\/\/www\.google\.com\/calendar\/event\?eid=/.test(am.card), 'Moved -> the Changed card with the GCal link, as v99');

  console.log('To RA Change: the new window');
  let t = await j1('To RA Change', [], { 'Read Change': [{ json: RC }], 'Read Cache 7': cache });
  ok(t.start_iso === '2026-12-07T00:00:00+08:00' && t.end_iso === '2026-12-07T23:59:00+08:00' && t.session_type === '', 'all day -> 12:00 AM to 11:59 PM, no session type', t);
  ok(JSON.parse(t.reference_data).rooms.some(r => r.name === 'M8'), 'the rooms from the cache');
  t = await j1('To RA Change', [], { 'Read Change': [{ json: RCs }], 'Read Cache 7': cache });
  ok(t.start_iso === '2026-12-07T14:00:00+08:00' && t.end_iso === '2026-12-07T16:00:00+08:00', 'a timed change -> its start and end', t);

  console.log('Wiring');
  const C = si.connections, to = n => [].concat(...((C[n] || {}).main || []).map(b => (b || []).map(x => x.node)));
  ok(to('Move').indexOf('Room Taken C?') !== -1 && to('Move').indexOf('After Move') === -1 && to('Move').indexOf('Ops Alert') !== -1, 'Move -> Room Taken C? (and Ops Alert), not straight to After Move');
  ok(JSON.stringify(C['Room Taken C?'].main) === JSON.stringify([[{ node: 'To RA Change', type: 'main', index: 0 }], [{ node: 'After Move', type: 'main', index: 0 }]]), 'taken -> To RA Change; else -> After Move');
  ok(to('To RA Change').join() === 'Room Availability C' && to('Room Availability C').join() === 'After Move', 'To RA Change -> Room Availability C -> After Move');
  const rac = si.nodes.find(n => n.name === 'Room Availability C');
  ok(rac.parameters.workflowId.value === 'e7tBQB458nstrqei' && rac.onError === 'continueRegularOutput', 'Room Availability C calls Room Availability, continues on error');
  ok(/\$json\.reason === 'ROOM_OCCUPIED'/.test(JSON.stringify(si.nodes.find(n => n.name === 'Room Taken C?').parameters)), 'Room Taken C? tests ROOM_OCCUPIED');
  console.log('\n' + pass + ' ok, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('  FAIL  crashed: ' + e.stack); process.exit(1); });
