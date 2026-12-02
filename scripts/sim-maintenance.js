#!/usr/bin/env node
// PENDING 163 (Howard, 2 Dec): Maintenance (IT) - before it is in Airtable, and after. Through the real nodes:
//   Slack Interactions v89 - Build Step 1 (under Bookings, never under Sessions; All day), Read Step 1 (the "maint" kind), To Room
//   Availability (no session type: every free room), Build Step 2 ("Choose a room" - the free rooms, the taken named; the Note; no
//   title / client / engineer / guests), Read Step 2 ("STUDIO F - MAINTENANCE", "STUDIO F + M2 - MAINTENANCE", at least one room),
//   To Prepare, the Change form's title (detTitle) and details;
//   Book Session v135 - the whole Check Conflicts on what the form sends: CLEAR in any room (Studio M, Studio E, an M booth, a
//   conference room), Internal, Graphite, no question asked; a taken room refused; v134 refused it.
//   node scripts/sim-maintenance.js [si v89] [book-session v135] [book-session-before v134]
// Every name, email and Slack id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v89.json'), BS = L(process.argv[3], 'workflows/book-session-v135.json');
const BS0 = L(process.argv[4], 'workflows/imported/book-session-v134-imported.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 900))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + node(w, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const j1 = async (...a) => (await run(...a))[0].json;
const FX = require('./sim-fixture-rooms.js');
const ROOMS = FX.rooms.concat([{ id: 'rm', fields: { 'Room Name': 'Studio M', 'Room Type': ['Recording Control Room'] } }, { id: 'r4', fields: { 'Room Name': 'Studio 4', 'Room Type': ['Recording Control Room'] } }]);
const P = (id, name, dept) => ({ id: 'r' + id, fields: { Name: name, Initials: name.split(' ').map(x => x[0]).join(''), 'Slack User ID': id, Department: [dept], Info: 'IT Specialist', Email: id.toLowerCase() + '@example.com' } });
const BOOKERS = [P('UIT001', 'Ivan Tech', 'IT'), P('UAP001', 'Ana Post', 'Audio Post')];
const ST = t => ({ id: 'st-' + t, fields: { Type: t, 'Room Requirements': '', Priority: [], 'Last Resort': [], 'Engineer Role Required': [] } });
const TYPES = FX.sessionTypes.concat([ST('Event')]);
const cacheOf = types => [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: ROOMS, sessionTypes: types, bookers: BOOKERS }) } }];
const CACHE = cacheOf(TYPES), CACHE_AT = cacheOf(TYPES.concat([ST('Maintenance')]));   // CACHE_AT: once Airtable has it
const ALL = ROOMS.map(r => r.fields['Room Name']);
const S = (extra) => Object.assign({ date: '2026-12-09', t0: '13:00', t1: '16:00', purpose: 'Maintenance', kind: 'maint', requester: 'UIT001', channel: 'D1', ext: 'x' }, extra || {});
const step2 = async (s, ras, cache) => (await j1(SI, 'Build Step 2', ras.map(x => ({ json: x })), { 'Read Step 1': [{ json: { s } }], 'Read Cache 2': cache || CACHE, 'Loc Projects 2': [] })).view;
const OKRA = taken => ({ status: 'OK', busy: [], free_priority: [], free_last_resort: [], free_rooms: ALL.filter(n => taken.indexOf(n) === -1) });
const ms = a => ({ selected_options: a.map(value => ({ value })) });
const read2 = async (vv, s, cache) => j1(SI, 'Read Step 2', [], { 'Check Signature': [{ json: { user: 'UIT001', channel: 'D1' } }], 'Read Cache 3': cache || CACHE, 'Timings 2': [],
  'Read Request': [{ json: { payload: { type: 'view_submission', view: { id: 'V1', blocks: [], private_metadata: JSON.stringify(Object.assign({ label: 'Maintenance' }, s)), state: { values: vv } } } } }] });
const STAFF = BOOKERS.map(b => b.fields);
const ccOn = (W, REQ, evs) => { const CC = node(W, 'Check Conflicts').parameters.jsCode;
  const items = (evs || []).map(([t, room, a, b]) => ({ id: t, summary: t, start: { dateTime: '2026-12-09T' + a + ':00+08:00' }, end: { dateTime: '2026-12-09T' + b + ':00+08:00' }, description: 'ref: U9',
    attendees: [{ email: room, resource: true, responseStatus: 'accepted' }] }));
  const outs = { 'When Executed by Another Workflow': [Object.assign({}, REQ, { staff_data: JSON.stringify(STAFF) })], 'Get Events In Window': [{ items }], 'All Bookers': STAFF.map(f => ({ fields: f })),
    'Client Cache': [{ use: true, gc: [], al: [], an: [], none: true }] };
  const $ = n => ({ first: () => ({ json: (outs[n] || [{}])[0] }), all: () => (outs[n] || []).map(j => ({ json: j })) });
  return new Function('$', '$input', CC)($, { first: () => ({ json: { items } }), all: () => [{ json: { items } }] })[0].json; };
const toBook = async (rooms, extra, cache) => { const r2 = await read2(Object.assign({ maint_rooms: { maint_rooms_pick: ms(rooms) } }, extra || {}), S(), cache);
  const prep = await j1(SI, 'To Prepare', [], { 'Read Step 2': [{ json: r2 }], 'Read Cache 3': cache || CACHE }); return { r2, prep }; };

(async () => {
  console.log('Step 1: the booking type list');
  for (const [nm, cache] of [['not in Airtable', CACHE], ['once Airtable has it', CACHE_AT]]) {
    const s1 = (await run(SI, 'Build Step 1', [], { 'Check Signature': [{ json: { user: 'UIT001', triggerId: 'T1', channel: 'D1' } }], 'Read Cache': cache, 'Read Request': [{ json: { payload: { actions: [{ action_id: 'open_book', value: 'menu' }] } } }] }))[0].json;
    const g = s1.view.blocks.find(b => b.element && b.element.action_id === 'purpose_pick').element.option_groups;
    ok(g[0].label.text === 'Bookings' && g[0].options.map(o => o.value).join() === '__booth,Meeting,Event,Maintenance' && !g[1].options.some(o => o.value === 'Maintenance'),
      nm + ': "Maintenance" under Bookings (after M booth, Meeting, Event), not under Sessions', g.map(x => [x.label.text, x.options.map(o => o.value).slice(0, 12)]));
  }
  const V = g => JSON.stringify(g);
  const r1 = await j1(SI, 'Read Step 1', [], { 'Check Signature': [{ json: { user: 'UIT001', triggerId: 'T9', channel: 'D1' } }], 'Timings 1': [],
    'Read Request': [{ json: { payload: { type: 'block_actions', actions: [{ action_id: 'open_book', value: V({ d: '2026-12-09', ad: 1, p: 'Maintenance' }) }], container: { channel_id: 'D1', message_ts: '5.5' } } } }] });
  ok(r1.s && r1.s.kind === 'maint' && r1.s.allDay === true, 'Read Step 1: the "maint" kind; All day allowed (as for an Event)', r1.s && { kind: r1.s.kind, allDay: r1.s.allDay });
  const ra = await run(SI, 'To Room Availability', [], { 'Read Step 1': [{ json: { s: S() } }], 'Read Cache 2': CACHE });
  ok(ra.length === 1 && ra[0].json.session_type === '', 'To Room Availability: no session type (every free room, as for an M booth)', ra.map(x => x.json.session_type));

  console.log('Step 2: Choose a room');
  let v = await step2(S(), [OKRA(['Studio 7', 'M1', 'Likha'])]);
  const ch = v.blocks.find(b => b.block_id === 'maint_rooms');
  ok(ch && ch.type === 'input' && !ch.optional && ch.label.text === 'Choose a room' && ch.element.type === 'multi_static_select' && ch.element.action_id === 'maint_rooms_pick',
    '"Choose a room": a required multi-select', ch);
  const names = ch ? ch.element.options.map(o => o.value) : [];
  ok(['Studio M', 'Studio E', 'Studio A', 'M2', 'Katha', 'Lobby', 'Studio 4'].every(n => names.indexOf(n) !== -1) && ['Studio 7', 'M1', 'Likha'].every(n => names.indexOf(n) === -1),
    'every free room - Studio M, Studio E, the booths, M booths, conference rooms, the lobby; not the taken ones', names);
  ok(names.slice(0, 3).join() === 'Studio 1,Studio 2,Studio 3' && names.indexOf('M2') > names.indexOf('Studio F') && names.indexOf('Katha') > names.indexOf('M2'), 'studios first (by number), then M booths, then the rest', names);
  ok(v.blocks.some(b => b.type === 'context' && /Taken then: Studio 7, M1, Likha/.test(b.elements[0].text)), 'the taken ones named: "Taken then: Studio 7, M1, Likha"', v.blocks.filter(b => b.type === 'context'));
  const nb = v.blocks.find(b => b.block_id === 'notes');
  ok(nb && nb.optional && nb.label.text === 'Note' && nb.element.action_id === 'notes_in', 'the Note, optional', nb);
  ok(!['title', 'project', 'client', 'engineer', 'guests', 'room_other', 'more_rooms', 'room_label'].some(id => v.blocks.some(b => b.block_id === id)), 'no title, project, client, engineer, guests or recommended rooms');
  ok(v.submit && v.submit.text === 'Book' && v.callback_id === 'book_step2' && /\*Maintenance\*/.test(v.blocks[1].text.text) && /\*1:00 PM–4:00 PM\*/.test(v.blocks[1].text.text), 'Book; the header says Maintenance and the time', v.blocks[1]);
  v = await step2(S({ pre: { r: 'Studio F, M2, Studio 7', nt: 'Replace patch bay' } }), [OKRA(['Studio 7'])]);
  ok(v.blocks.find(b => b.block_id === 'maint_rooms').element.initial_options.map(o => o.value).join() === 'Studio F,M2' && v.blocks.find(b => b.block_id === 'notes').element.initial_value === 'Replace patch bay',
    'opened again (Continue booking): the free rooms picked and the note kept', v.blocks.find(b => b.block_id === 'maint_rooms').element.initial_options);
  v = await step2(S({ series: { dates: ['2026-12-09', '2026-12-16'] } }), [OKRA(['Studio 7']), OKRA(['Studio 8'])]);
  const sn = v.blocks.find(b => b.block_id === 'maint_rooms').element.options.map(o => o.value);
  ok(sn.indexOf('Studio 7') === -1 && sn.indexOf('Studio 8') === -1 && sn.indexOf('Studio F') !== -1 && v.submit.text === 'Check 2 dates' && v.blocks.some(b => b.type === 'context' && /Taken on at least one of the dates: .*Studio 7.*Studio 8|Taken on at least one of the dates: .*Studio 8.*Studio 7|Studio 7, Studio 8/.test(b.elements[0].text)),
    'a series: only rooms free on every date; the others named; "Check 2 dates"', [sn, v.submit]);
  v = await step2(S(), [OKRA(ALL)]);
  ok(!v.submit && /Every room is taken then/.test(JSON.stringify(v.blocks)), 'every room taken -> said, no Book button');
  v = await step2(S(), [{ status: 'CALENDAR_ERROR' }]);
  ok(!v.submit && /Couldn’t check the calendar/.test(JSON.stringify(v.blocks)), 'the calendar not read -> said, no Book button');
  v = await step2(S({ allDay: true, t0: '00:00', t1: '23:59' }), [OKRA([])]);
  ok(/\*All day\*/.test(v.blocks[1].text.text), 'all day: the header says All day', v.blocks[1]);

  console.log('Read Step 2: the title');
  let r = await read2({ maint_rooms: { maint_rooms_pick: ms(['Studio F']) } }, S());
  ok(r.valid && r.calTitle === 'STUDIO F - MAINTENANCE' && r.prep.rooms === 'Studio F' && r.prep.session_type === 'Maintenance' && r.prep.department === 'IT' && r.prep.client === '' && r.prep.engineer === '',
    '"STUDIO F - MAINTENANCE"; Maintenance; the booker\'s department (IT); no client, no engineer', { t: r.calTitle, p: r.prep && [r.prep.rooms, r.prep.session_type, r.prep.department] });
  r = await read2({ maint_rooms: { maint_rooms_pick: ms(['Studio F', 'M2', 'Likha']) }, notes: { notes_in: { value: 'Replace patch bay' } } }, S());
  ok(r.valid && r.calTitle === 'STUDIO F + M2 + LIKHA - MAINTENANCE' && r.prep.rooms === 'Studio F, M2, Likha' && /Notes: Replace patch bay/.test(r.prep.description) && /Booked by: Ivan Tech/.test(r.prep.description),
    'several rooms: "STUDIO F + M2 + LIKHA - MAINTENANCE", every room on the one booking, the note', { t: r.calTitle, rooms: r.prep && r.prep.rooms, d: r.prep && r.prep.description });
  r = await read2({}, S());
  ok(!r.valid && r.answer && r.answer.errors && r.answer.errors.maint_rooms === 'Pick at least one room.', 'no room picked -> "Pick at least one room."', r.answer);

  console.log('Book Session: what the form sends, through the whole Check Conflicts');
  for (const rooms of [['Studio F'], ['Studio M'], ['Studio E'], ['M2'], ['Likha'], ['Studio F', 'M2', 'Likha'], ['Studio A']]) {
    const bk = await toBook(rooms);
    const cr = ccOn(BS, bk.prep);
    ok(cr.verdict === 'CLEAR' && cr.final_color === '8', 'v135: ' + rooms.join(' + ') + ' -> CLEAR, Graphite', { v: cr.verdict, why: cr.reason, h: cr.human, col: cr.final_color });
  }
  { const bk = await toBook(['Studio F']); const cr = ccOn(BS, bk.prep);
    ok(/internal/i.test(String(cr.bookingType || cr.booking_type || cr.final_booking_type || JSON.stringify(cr).match(/"(?:bookingType|booking_type)":"[^"]*"/) || '')), 'booked as Internal', Object.keys(cr).filter(k => /type/i.test(k)).map(k => [k, cr[k]]));
    const c0 = ccOn(BS0, bk.prep);
    ok(c0.verdict === 'REJECTED', 'v134 (live before): the same booking was refused - ' + c0.reason, { v: c0.verdict, why: c0.reason });
    const bkA = await toBook(['Studio M'], {}, CACHE_AT); const cA = ccOn(BS, bkA.prep);
    ok(cA.verdict === 'CLEAR', 'once Airtable has Maintenance (no rooms listed in its row): still CLEAR', { v: cA.verdict, why: cA.reason, h: cA.human }); }
  { const CCtxt = node(BS, 'Check Conflicts').parameters.jsCode; const id = (CCtxt.match(/'Studio F':\s*'([^']+)'/) || [])[1];
    const bk = await toBook(['Studio F']); const cr = ccOn(BS, bk.prep, [['OTHER / X', id, '14:00', '15:00']]);
    ok(id && cr.verdict === 'REJECTED' && /OCCUPIED/.test(cr.reason || ''), 'Studio F taken then -> refused (ROOM_OCCUPIED) - a taken room stays taken', { v: cr.verdict, why: cr.reason }); }

  console.log('Change: a Maintenance booking');
  const fns = new Function('$', 'return { detTitle, typeKind };\n' + node(SI, 'Read Change').parameters.jsCode)(() => ({ first: () => ({ json: {} }), all: () => [] }));
  const b = { id: 'e1', t: 'STUDIO F - MAINTENANCE', d: '2026-12-09', s: '13:00', e: '16:00', r: 'Studio F', st: 'Maintenance' };
  const data = { rooms: ROOMS, sessionTypes: TYPES, bookers: BOOKERS };
  ok(fns.typeKind('Maintenance') === 'maint' && fns.typeKind('Meeting') === 'meeting' && fns.typeKind('Event') === 'meeting', 'typeKind: Maintenance is its own kind; Meeting / Event as before');
  ok(fns.detTitle(b, data, {}, null) === 'STUDIO F - MAINTENANCE', 'unchanged -> the same title', fns.detTitle(b, data, {}, null));
  ok(fns.detTitle(b, data, {}, 'Studio 4, M2') === 'STUDIO 4 + M2 - MAINTENANCE', 'rooms changed -> the title follows: "STUDIO 4 + M2 - MAINTENANCE"', fns.detTitle(b, data, {}, 'Studio 4, M2'));
  ok(fns.detTitle(Object.assign({}, b, { t: 'M2 - MAINTENANCE', r: 'M2' }), data, {}, null) === 'M2 - MAINTENANCE', 'an M booth\'s maintenance stays "M2 - MAINTENANCE" (not an M booth hold\'s "M2 - <name>")');
  for (const nm of ['Build Change', 'Read Change', 'To Move', 'After Move', 'Note Toggle', 'Build Change C']) {
    const js = node(SI, nm).parameters.jsCode;
    ok(/if \(K === 'maint'\) return \[notes\];/.test(js) && /typeKind\(String\(b\.st \|\| ''\)\) !== 'maint'/.test(js) && /typeKind\(T0\) === 'maint' \|\| roomAllowed/.test(js), nm + ': the Note only, no "What\'s it for?", every room');
  }
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
