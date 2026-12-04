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
const SI = L(process.argv[2], 'workflows/slack-interactions-v93.json'), BS = L(process.argv[3], 'workflows/book-session-v137.json');
const V90 = /v90 \(Howard, 2 Dec\)/.test(JSON.stringify(SI.nodes)), V91 = /v91 \(Howard\): every booked room/.test(JSON.stringify(SI.nodes)), V92 = /v92 \(Howard, 2 Dec\): the booking's title/.test(JSON.stringify(SI.nodes)), V93 = /v93 \(Howard, 2 Dec\)/.test(JSON.stringify(SI.nodes));   // since v90 / v136 the type comes from Airtable (Tel, 2 Dec)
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
const BOOKERS = [P('UIT001', 'Ivan Tech', 'IT'), P('UAP001', 'Ana Post', 'Audio Post'), (x => (x.fields.Info = 'Post Engineer, Goes by Eli.', x))(P('UENG01', 'Eli Engineer', 'Audio Post'))];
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
const fns0 = () => new Function('$', 'return { detTitle, typeKind };\n' + node(SI, 'Read Change').parameters.jsCode)(() => ({ first: () => ({ json: {} }), all: () => [] }));
const b0 = { id: 'e1', t: 'STUDIO F - MAINTENANCE', d: '2026-12-09', s: '13:00', e: '16:00', r: 'Studio F', st: 'Maintenance' }, data0 = { rooms: ROOMS, sessionTypes: TYPES, bookers: BOOKERS };
const toBook = async (rooms, extra, cache) => { cache = cache || (V90 ? CACHE_AT : CACHE); const r2 = await read2(Object.assign({ maint_rooms: { maint_rooms_pick: ms(rooms) } }, extra || {}), S(), cache);
  const prep = await j1(SI, 'To Prepare', [], { 'Read Step 2': [{ json: r2 }], 'Read Cache 3': cache }); return { r2, prep }; };

(async () => {
  console.log('Step 1: the booking type list');
  for (const [nm, cache] of (V90 ? [['in Airtable (Tel, 2 Dec)', CACHE_AT]] : [['not in Airtable', CACHE], ['once Airtable has it', CACHE_AT]])) {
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
  ok(r.valid && r.calTitle === (V93 ? 'STUDIO F, M2, LIKHA - MAINTENANCE' : 'STUDIO F + M2 + LIKHA - MAINTENANCE') && r.prep.rooms === 'Studio F, M2, Likha' && /Notes: Replace patch bay/.test(r.prep.description) && /Booked by: Ivan Tech/.test(r.prep.description),
    'several rooms: "STUDIO F + M2 + LIKHA - MAINTENANCE", every room on the one booking, the note', { t: r.calTitle, rooms: r.prep && r.prep.rooms, d: r.prep && r.prep.description });
  r = await read2({}, S());
  ok(!r.valid && r.answer && r.answer.errors && r.answer.errors.maint_rooms === 'Pick at least one room.', 'no room picked -> "Pick at least one room."', r.answer);

  if (V93) {
    for (const [picked, want] of [[['Studio F', 'Studio E', 'Salin'], 'STUDIOS E, F, SALIN - MAINTENANCE'], [['Studio 8', 'Salin', 'Studio F', 'Studio 7'], 'STUDIOS 7, 8, F, SALIN - MAINTENANCE'],
      [['Studio F', 'Salin'], 'STUDIO F, SALIN - MAINTENANCE'], [['Likha', 'M2', 'Studio 4', 'M1'], 'STUDIO 4, M1, M2, LIKHA - MAINTENANCE'], [['Studio F'], 'STUDIO F - MAINTENANCE'], [['M2'], 'M2 - MAINTENANCE']]) {
      const r9 = await read2({ maint_rooms: { maint_rooms_pick: ms(picked) } }, S());
      ok(r9.calTitle === want, 'v93: ' + picked.join(' + ') + ' -> "' + want + '"', r9.calTitle);
    }
    ok(fns0().detTitle(b0, data0, {}, 'Studio 8, Studio 7, Salin') === 'STUDIOS 7, 8, SALIN - MAINTENANCE', 'v93: a Change to several rooms -> the same shape', fns0().detTitle(b0, data0, {}, 'Studio 8, Studio 7, Salin'));
  }
  console.log('Book Session: what the form sends, through the whole Check Conflicts');
  for (const rooms of [['Studio F'], ['Studio M'], ['Studio E'], ['M2'], ['Likha'], ['Studio F', 'M2', 'Likha'], ['Studio A']]) {
    const bk = await toBook(rooms);
    const cr = ccOn(BS, bk.prep);
    ok(cr.verdict === 'CLEAR' && cr.final_color === '8', 'v135: ' + rooms.join(' + ') + ' -> CLEAR, Graphite', { v: cr.verdict, why: cr.reason, h: cr.human, col: cr.final_color });
  }
  { const bk = await toBook(['Studio F']); const cr = ccOn(BS, bk.prep);
    ok(/internal/i.test(String(cr.bookingType || cr.booking_type || cr.final_booking_type || JSON.stringify(cr).match(/"(?:bookingType|booking_type)":"[^"]*"/) || '')), 'booked as Internal', Object.keys(cr).filter(k => /type/i.test(k)).map(k => [k, cr[k]]));
    const c0 = ccOn(BS0, (await toBook(['Studio F'], {}, CACHE)).prep);   // v134 with no Airtable row (before Tel added it)
    ok(c0.verdict === 'REJECTED', 'v134, before the Airtable row: the same booking was refused - ' + c0.reason, { v: c0.verdict, why: c0.reason });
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
  ok(fns.detTitle(b, data, {}, 'Studio 4, M2') === (V93 ? 'STUDIO 4, M2 - MAINTENANCE' : 'STUDIO 4 + M2 - MAINTENANCE'), 'rooms changed -> the title follows: "STUDIO 4 + M2 - MAINTENANCE"', fns.detTitle(b, data, {}, 'Studio 4, M2'));
  ok(fns.detTitle(Object.assign({}, b, { t: 'M2 - MAINTENANCE', r: 'M2' }), data, {}, null) === 'M2 - MAINTENANCE', 'an M booth\'s maintenance stays "M2 - MAINTENANCE" (not an M booth hold\'s "M2 - <name>")');
  for (const nm of ['Build Change', 'Read Change', 'To Move', 'After Move', 'Note Toggle', 'Build Change C']) {
    const js = node(SI, nm).parameters.jsCode;
    ok(/if \(K === 'maint'\) return \[notes\];/.test(js) && /typeKind\(String\(b\.st \|\| ''\)\) !== 'maint'/.test(js) && /typeKind\(T0\) === 'maint' \|\| roomAllowed/.test(js), nm + ': the Note only, no "What\'s it for?", every room');
  }
  if (V90) {
    console.log('v90 / v136: "Already booked – Ask to use" (Howard, 2 Dec)');
    const BD = (room, evs) => ({ room, events: evs });
    const EVx = (title, ref, extra) => Object.assign({ id: 'e-' + title, title, start: '2026-12-09T12:00:00+08:00', end: '2026-12-09T17:00:00+08:00', allDay: false, recurring: false, stype: '', ref, team: [], bookedBy: '' }, extra || {});
    const RA2 = Object.assign(OKRA(['Studio 7', 'M1', 'Likha', 'Studio 8', 'Studio 2']), { busy_detail: [
      BD('Studio 7', [EVx('PANDA / Client / LT', 'UAP001', { stype: 'VO Recording' })]), BD('M1', [EVx('M1 - Rico', 'U8HOLD', { recurring: true })]),
      BD('Likha', [EVx('LIKHA - A', 'UAP001'), EVx('LIKHA - B', 'U8HOLD')]), BD('Studio 8', [EVx('MINE / IT', 'UIT001')]), BD('Studio 2', [EVx('New Event', '')]) ] });
    v = await step2(S(), [RA2], CACHE_AT);
    const el = v.blocks.find(b => b.block_id === 'maint_rooms').element, gs = el.option_groups || [];
    ok(!el.options && gs.length === 2 && gs[0].label.text === 'Available' && gs[1].label.text === 'Already booked – Ask to use', 'two sections: "Available", then "Already booked – Ask to use"', gs.map(g => g.label.text));
    const av = gs[1] ? gs[1].options.map(o => o.value) : [];
    ok(av.join() === 'ask:P|Studio 7,ask:M|M1' && (V92 ? gs[1].options[0].text.text === 'Studio 7 · PANDA / Client / LT, 12:00 PM–5:00 PM' : /^Studio 7 · VO Recording, 12:00 PM–5:00 PM$/.test(gs[1].options[0].text.text)) && /^M1 · Rico(, 12:00 PM–5:00 PM)?$/.test(gs[1].options[1].text.text) /* SI v101: and when */,
      'Studio 7 (someone else\'s booking) and M1 (a standing hold) - asked for by an IT booker with no authority, over a VO Recording', gs[1] && gs[1].options);
    if (V91) {
      ok(v.blocks.some(b => b.type === 'context' && b.elements[0].text === 'Taken then: Studio 2, Studio 7, Studio 8, M1, Likha'), 'v91: "Taken then" names every booked room - those asked for too (Studio 7, M1)', v.blocks.filter(b => b.type === 'context').map(b => b.elements[0].text));
      ok(!v.blocks.some(b => b.type === 'context' && /asked for on its own/.test(b.elements[0].text)) && v.submit.text === 'Book', 'v91: no "A booked room is asked for on its own" line; Book', v.blocks.filter(b => b.type === 'context').map(b => b.elements[0].text));
      const RA3 = Object.assign(OKRA(['M2', 'Studio 4']), { busy_detail: [BD('M2', [EVx('M2 - Tricia', 'UAP001', { start: '2026-12-09T00:00:00+08:00', end: '2026-12-10T00:00:00+08:00' })]), BD('Studio 4', [EVx('NET | PANDA | JL', 'UAP001', { start: '2026-12-09T00:00:00+08:00', end: '2026-12-10T00:00:00+08:00' })])] });
      const g3 = (await step2(S(), [RA3], CACHE_AT)).blocks.find(b => b.block_id === 'maint_rooms').element.option_groups[1].options.map(o => o.text.text);
      ok(g3.indexOf('M2 · Tricia, all day') !== -1 && g3.indexOf('Studio 4 · NET | PANDA | JL, all day') !== -1, 'v91: 12:00 AM to 12:00 AM reads "all day"; "M2 · Tricia" (the room not repeated)', g3);
      if (V92) {
        const RA4 = Object.assign(OKRA(['Studio 5', 'Studio 2']), { busy_detail: [BD('Studio 5', [EVx('STUDIO 5 - MAINTENANCE', 'UAP001', { stype: 'Event', start: '2026-12-09T10:30:00+08:00', end: '2026-12-09T15:00:00+08:00' })]),
          BD('Studio 2', [EVx('NETDS-BAHA / JP - A VERY LONG PROJECT TITLE THAT GOES ON AND ON FOREVER', 'UAP001', { stype: 'Localization Dubbing', start: '2026-12-09T09:00:00+08:00', end: '2026-12-09T21:00:00+08:00' })])] });
        const g4 = (await step2(S(), [RA4], CACHE_AT)).blocks.find(b => b.block_id === 'maint_rooms').element.option_groups[1].options.map(o => o.text.text);
        ok(g4[1] === 'Studio 5 · MAINTENANCE, 10:30 AM–3:00 PM', 'v92: the title, not the type ("Studio 5 · MAINTENANCE", was "Studio 5 · Event"); the room not repeated', g4);
        ok(g4[0].length <= 75 && /^Studio 2 · NETDS-BAHA \/ JP - A VERY.*…, 9:00 AM–9:00 PM$/.test(g4[0]), 'v92: a long title shortened with "…", the time always kept (75 characters)', g4[0]);
        ok(['Build Step 2', 'Note Toggle'].every(nm => /v92 \(Howard, 2 Dec\): the booking's title/.test(node(SI, nm).parameters.jsCode)), 'v92: the same label in Note Toggle\'s copy (every booking type\'s "Booked – ask to use")');
      }
    } else {
    ok(v.blocks.some(b => b.type === 'context' && /Taken then: Studio 2, Studio 8, Likha/.test(b.elements[0].text)), 'not askable, named as taken: two bookings (Likha), your own (Studio 8), nobody to ask (Studio 2)', v.blocks.filter(b => b.type === 'context').map(b => b.elements[0].text));
    ok(v.blocks.some(b => b.type === 'context' && /asked for on its own/.test(b.elements[0].text)) && v.submit.text === 'Book', 'a line says how a request works; Book', v.submit); }
    v = await step2(S(), [Object.assign({}, RA2, { free_rooms: [] })], CACHE_AT);
    ok(v.submit && v.submit.text === 'Send request' && (v.blocks.find(b => b.block_id === 'maint_rooms').element.option_groups || []).length === 1, 'nothing free, booked rooms to ask for -> only that section, "Send request"', v.submit);
    v = await step2(S({ series: { dates: ['2026-12-09', '2026-12-16'] } }), [RA2, RA2], CACHE_AT);
    ok(!(v.blocks.find(b => b.block_id === 'maint_rooms').element.option_groups), 'a series: no requests (as for every booking type)');
    let rr = await read2({ maint_rooms: { maint_rooms_pick: ms(['ask:P|Studio 7']) } }, S(), CACHE_AT);
    ok(rr.valid && rr.ask === 'P' && rr.calTitle === 'STUDIO 7 - MAINTENANCE' && rr.prep.rooms === 'Studio 7' && rr.prep.request_ok === true, 'a booked room picked -> a request for it: "STUDIO 7 - MAINTENANCE", request_ok', { v: rr.valid, a: rr.ask, t: rr.calTitle, r: rr.prep && rr.prep.rooms });
    v = await step2(S({ pre: { r: 'Studio F', mr: 'M2', bo: 'Studio A' } }), [OKRA([])], CACHE_AT);
    ok(v.blocks.find(b => b.block_id === 'maint_rooms').element.initial_options.map(o => o.value).sort().join() === 'M2,Studio A,Studio F', 'typed in a DM ("maintenance in studio f and m2"): every room typed ticked to start', v.blocks.find(b => b.block_id === 'maint_rooms').element.initial_options);
    rr = await read2({ maint_rooms: { maint_rooms_pick: ms(['ask:M|M1']) } }, S(), CACHE_AT);
    ok(rr.valid && rr.ask === 'M' && rr.calTitle === 'M1 - MAINTENANCE', 'the M1 hold -> an M-booth request, "M1 - MAINTENANCE"', { a: rr.ask, t: rr.calTitle });
    rr = await read2({ maint_rooms: { maint_rooms_pick: ms(['Studio F', 'ask:P|Studio 7']) } }, S(), CACHE_AT);
    ok(!rr.valid && /asked for on its own/.test(rr.answer.errors.maint_rooms), 'a booked room with a free one -> "asked for on its own"', rr.answer && rr.answer.errors);
    console.log('Book Session v136: Decide Preempt');
    const DP = node(BS, 'Decide Preempt').parameters.jsCode;
    const dp = REQ => { const cc = { verdict: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: [{ id: 'inc1', room: 'Studio 7', summary: 'PANDA / Client / LT', description: 'Engineer: Ana Post | Booked by: Ana Post | ref: UAP001 | Dept: Audio Post\nSType: VO Recording' }] };
      const outs = { 'When Executed by Another Workflow': [REQ], 'All Bookers': STAFF.map(f => ({ fields: f })) };
      const $ = n => ({ first: () => ({ json: (outs[n] || [{}])[0] }), all: () => (outs[n] || []).map(j => ({ json: j })) });
      return new Function('$', '$input', DP)($, { first: () => ({ json: cc }), all: () => [{ json: cc }] })[0].json; };
    const RQ = st => ({ request_ok: true, session_type: st, rooms: 'Studio 7', summary: 'STUDIO 7 - MAINTENANCE', start_iso: '2026-12-09T13:00:00+08:00', end_iso: '2026-12-09T16:00:00+08:00',
      description: 'Booked by: Ivan Tech | ref: UIT001 | Dept: IT', authority: '', reference_data: JSON.stringify({ preemptionRanks: { 'VO Recording': 50 } }) });
    let o = dp(RQ('Maintenance'));
    ok(o.offer === true && o.open && o.open.approver === 'UAP001' && o.open.room === 'Studio 7' && o.open.reqType === 'Maintenance', 'Maintenance, no authority, no rank -> the request opens (Ana Post asked)', o);
    o = dp(RQ('VO Recording'));
    ok(o.offer === false && o.preemptReason === 'NOT_AUTHORIZED', 'any other type: the rules as before (NOT_AUTHORIZED)', o.preemptReason);
    o = dp(Object.assign(RQ('Maintenance'), { description: 'Booked by: Ana Post | ref: UAP001' }));
    ok(o.offer === false && o.preemptReason === 'SELF_BOOKING', 'your own booking is never a request (as before)', o.preemptReason);
    const n136 = node(BS, 'Check Conflicts').parameters.jsCode;
    ok(!/_types\.push\('Maintenance'\)/.test(n136) && /maintenance/.test(n136), 'Book Session: the type comes from Airtable now (no code copy); the Maintenance rules stay');
    ok(!/\[opt\('Maintenance'\)\]/.test(node(SI, 'Build Step 1').parameters.jsCode), 'Book a room: Maintenance read from Airtable (no code copy)');
  }
  if (/v137 \(Howard, 2 Dec\)/.test(node(BS, 'Check Conflicts').parameters.jsCode)) {
    console.log('Book Session v137: no engineer on a Maintenance booking');
    const bk = await toBook(['Studio C']);
    const asEng = Object.assign({}, bk.prep, { description: bk.prep.description.replace('Booked by: Ivan Tech | ref: UIT001', 'Booked by: Eli Engineer | ref: UENG01') });
    let cr = ccOn(BS, asEng);
    ok(cr.verdict === 'CLEAR' && !/Engineer:/.test(cr.final_description || '') && !cr.self_engineer, 'an engineer books Maintenance -> no "Engineer:" line (was "Engineer: <the booker>")', { v: cr.verdict, d: cr.final_description, se: cr.self_engineer });
    const c0 = ccOn(L(null, 'workflows/imported/book-session-v136-imported.json'), asEng);
    ok(/Engineer: Eli Engineer/.test(c0.final_description || ''), '(v136 put the booker in as the engineer - Howard\'s test, 2 Dec)', c0.final_description);
    cr = ccOn(BS, Object.assign({}, asEng, { session_type: 'VO Recording', summary: 'PROJ / Client', client: 'Client', rooms: 'Studio 7', requester_text: 'VO Recording in Studio 7 on 2026-12-09 1:00 pm-4:00 pm, project PROJ, client Client' }));
    ok(/Engineer: Eli Engineer/.test(cr.final_description || '') || /Eli Engineer/.test(JSON.stringify(cr)), 'a session booked by an engineer: still their own engineer (the v71 rule unchanged)', { v: cr.verdict, why: cr.reason, d: cr.final_description });
  }
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
