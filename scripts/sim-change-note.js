#!/usr/bin/env node
// Change keeps the note (Howard's #studio-m test, 11 Dec ~16:05: "when changing the booking, the notes disappeared"). The Change
// form opened with an empty Note - the Change button never carried the note. Slack Interactions v106 / Reminders v14 / main v308:
// the button carries it (when it fits), the form opens with it, only an edited note travels, a cleared one is taken off (Move v54).
// Runs Build Change and Read Change through the real code; Move's Resolve Booking on what they send.
// SI v107: the Booked card's own Change button (After Book built its booking without the note - Howard's re-test ~16:18).
//   node scripts/sim-change-note.js [slack-interactions v107] [move-booking v54] [reminders v14] [project-jessie v308] [move-booking v53]
// Fixtures are made up (no staff data).
const fs = require('fs');
const L = (a, d) => JSON.parse(fs.readFileSync(a || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v107.json'), MV = L(process.argv[3], 'workflows/move-booking-v54.json');
const RM = L(process.argv[4], 'workflows/reminders-v14.json'), MAIN = L(process.argv[5], 'workflows/project-jessie-v308.json');
const MV0 = L(process.argv[6], 'workflows/move-booking-v53.json');
const FX = require('./sim-fixture-rooms.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 500))); } };
const code = (wf, n) => wf.nodes.find(x => x.name === n).parameters.jsCode;
const run = async (wf, name, input, outs) => { const $ = n => ({ first: () => { if (!(n in outs)) throw new Error('not run: ' + n); return outs[n][0]; }, all: () => outs[n] || [] });
  return new Function('$', '$input', 'return (async function(){' + code(wf, name) + '\n})();')($, { first: () => input[0], all: () => input }); };
const j1 = async (...a) => ((await run(...a))[0] || {}).json;
const rooms = FX.rooms.concat([{ id: 'rsm', fields: { 'Room Name': 'Studio M', 'Room Type': ['Recording Studio'] } }]);
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms, sessionTypes: FX.sessionTypes, bookers: FX.bookers }) } }];
const fn = (wf, node, name) => new Function('$', code(wf, node).match(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n  return JSON\\.stringify\\(v\\); \\}'))[0] + '\nreturn ' + name + ';')();

const NOTE = 'Location: Test place\nCall time: 10 AM\n\nContact person: Juan Test\nContact number: +630000000000';
const BK = { id: 'e1', d: '2026-12-17', s: '12:00', e: '15:00', r: 'Studio M', t: 'STUDIO M - VAN TEST / Juan Test / HL', st: 'Van Recording', nt: NOTE };

// the state Slack sends back for a view: every input as drawn, with changes on top
function stateOf(view, change) {
  const values = {};
  for (const b of view.blocks || []) {
    if (b.type !== 'input' || !b.element) continue; const e = b.element, a = e.action_id, x = {};
    if (e.type === 'plain_text_input') x.value = e.initial_value != null ? e.initial_value : null;
    else if (e.type === 'datepicker') x.selected_date = e.initial_date || null;
    else if (e.type === 'static_select') x.selected_option = e.initial_option || null;
    else if (e.type === 'multi_static_select' || e.type === 'checkboxes') x.selected_options = e.initial_options || [];
    else continue;
    values[b.block_id] = { [a]: x };
  }
  for (const k of Object.keys(change || {})) { const [bl, a, f] = k.split('.'); values[bl] = values[bl] || {}; values[bl][a] = Object.assign({}, values[bl][a] || {}, { [f]: change[k] }); }
  return values;
}
const opt = (v) => ({ text: { type: 'plain_text', text: v }, value: v });

(async () => {
  console.log('bkValue - the Change button carries the note');
  const bkSI = fn(SI, 'Render My Bookings', 'bkValue');
  let v = JSON.parse(bkSI(BK));
  ok(v.nt === NOTE && v.id === 'e1' && v.st === 'Van Recording', 'SI: the note on the button', v);
  const long = Object.assign({}, BK, { nt: 'x'.repeat(1900) });
  ok(!('nt' in JSON.parse(bkSI(long))) && bkSI(long).length <= 2000, 'SI: a note too long for Slack\'s 2,000 -> left off, the value as before', bkSI(long).length);
  ok(bkSI(Object.assign({}, BK, { nt: '' })) === JSON.stringify({ id: 'e1', d: BK.d, s: BK.s, e: BK.e, r: BK.r, t: BK.t, st: BK.st }), 'SI: no note -> exactly the old value');
  const all = SI.nodes.filter(n => /function bkValue\(/.test((n.parameters || {}).jsCode || ''));
  ok((all.length === 14 || all.length === 15) &&   /* SI v117: Later Plan's copy */ all.every(n => /const nt = String\(b\.nt \|\| ''\)\.trim\(\); if \(nt\)/.test(n.parameters.jsCode)), 'SI: every node\'s bkValue (14) carries it', all.length);
  v = JSON.parse(fn(RM, 'Build Reminders', 'bkValue')(BK));
  ok(v.nt === NOTE, 'Reminders: the note on the reminder\'s Change button');
  const bkM = new Function('$', code(MAIN, 'Mine Reply').match(/function bkValue\(b, n\) \{[\s\S]*?\n  return JSON\.stringify\(v\); \}/)[0] + '\nreturn bkValue;')();
  v = JSON.parse(bkM(BK, { d: '2026-12-18' }));
  ok(v.nt === NOTE && v.n && v.n.d === '2026-12-18', 'main: the note on the button, the typed change kept (n)', v);
  ok(MAIN.nodes.filter(n => /const nt = String\(b\.nt \|\| ''\)\.trim\(\); if \(nt\)/.test((n.parameters || {}).jsCode || '')).length === 2, 'main: Change Reply and Mine Reply');

  console.log('After Book - the Booked card\'s Change button (v107)');
  const LINE0 = 'Engineer: Rico Test | Booked by: Lea Test | ref: U1 | team: U1 | Type: Advertising | Dept: Audio Post';
  const abCtx = { 'Read Step 2': [{ json: { s: { date: '2026-12-13', t0: '12:00', t1: '16:00', when: 'Sunday, December 13, 2026 · 12:00 PM – 4:00 PM', purpose: 'Van Recording', kind: 'studio' }, room: 'Studio M', viewId: 'V1', channel: 'D1' } }],
    'After Prepare': [{ json: { F: { Room: 'Studio M' }, book: { start_iso: '2026-12-13T12:00:00+08:00', end_iso: '2026-12-13T16:00:00+08:00', description: LINE0 + '\nSType: Van Recording\n\nNotes:\n' + NOTE } } }] };
  let ab = null; try { ab = await j1(SI, 'After Book', [{ json: { status: 'CREATED', event_id: 'e9', title: BK.t, html_link: 'https://www.google.com/calendar/event?eid=abc' } }], abCtx); } catch (e) { ab = { err: e.message }; }
  const abBtn = ab && [].concat(ab.blocks || [], (ab.view || {}).blocks || []).reduce((a, x) => a.concat(x.elements || []), []).find(e => e.action_id === 'bk_change');
  ok(abBtn && JSON.parse(abBtn.value).nt === NOTE, 'the Booked card\'s Change button carries the note', ab && (ab.err || (abBtn && abBtn.value)));
  ok(/Contact person: Juan Test/.test(JSON.stringify(ab)), 'the card still shows the note');
  console.log('Build Change - the form opens with the note');
  const open = async (b) => j1(SI, 'Build Change', [], { 'Check Signature': [{ json: { triggerId: 'T1', user: 'U1' } }], 'Read Cache 6': cache,
    'Read Request': [{ json: { payload: { actions: [{ action_id: 'bk_change', value: bkSI(b) }], container: { channel_id: 'D1', message_ts: '1.1' } } } }] });
  const view = (await open(BK)).view;
  const nb = view.blocks.find(b => b.block_id === 'det_notes');
  const pb = view.blocks.find(b => b.block_id === 'det_project');
  ok(pb && pb.element.initial_value === 'VAN TEST', 'the Project title without "STUDIO M - "', pb && pb.element);
  ok(nb && nb.element.initial_value === NOTE && nb.optional === true, 'the Note filled in with the booking\'s note (blank line kept)', nb && nb.element);
  ok(JSON.parse(view.private_metadata).b.nt === NOTE && view.private_metadata.length <= 3000, 'the note in the metadata (Read Change compares with it)');
  const view0 = (await open(Object.assign({}, BK, { nt: '' }))).view;
  ok(!('initial_value' in view0.blocks.find(b => b.block_id === 'det_notes').element), 'a booking with no note -> an empty Note, as before');
  const oldBtn = (await j1(SI, 'Build Change', [], { 'Check Signature': [{ json: { triggerId: 'T1', user: 'U1' } }], 'Read Cache 6': cache,
    'Read Request': [{ json: { payload: { actions: [{ action_id: 'bk_change', value: JSON.stringify({ id: 'e1', d: BK.d, s: BK.s, e: BK.e, r: BK.r, t: BK.t, st: BK.st }) }] } } }] })).view;
  ok(!('initial_value' in oldBtn.blocks.find(b => b.block_id === 'det_notes').element) && !('nt' in JSON.parse(oldBtn.private_metadata).b), 'an older message\'s button (no note) -> an empty Note, nothing in the metadata');
  // metadata guard: a long title + note near the limit
  const bigMeta = (await open(Object.assign({}, BK, { nt: 'y'.repeat(1700), t: 'T'.repeat(150) }))).view;
  ok(bigMeta.private_metadata.length <= 3000, 'the metadata stays under Slack\'s 3,000', bigMeta.private_metadata.length);

  console.log('Read Change - only an edited note travels');
  const submit = async (vw, change) => j1(SI, 'Read Change', [], { 'Check Signature': [{ json: { user: 'U1' } }], 'Read Cache 10': cache, 'Timings 10': [],
    'Read Request': [{ json: { payload: { view: { id: 'V1', private_metadata: vw.private_metadata, state: { values: stateOf(vw, change) } } } } }] });
  let r = await submit(view, {});
  ok(r.valid === false && /Nothing changed/.test(JSON.stringify(r.answer)), 'nothing changed (the note as it was) -> "Nothing changed.", no move', r.answer);
  r = await submit(view, { 'start.start_pick.selected_option': opt('13:00'), 'end.end_pick.selected_option': opt('16:00') });
  ok(r.valid === true && !(r.newDetails && 'Notes' in r.newDetails), 'a new time, the note as it was -> no Notes sent (Move keeps it)', r.newDetails);
  r = await submit(view, { 'det_project.det_project_in.value': 'VAN TEST 2' });
  ok(r.valid === true && r.newTitle === 'VAN TEST 2 / Juan Test / HL', 'the project renamed -> the new title (Move v54 adds "STUDIO M - " back)', r.newTitle);
  r = await submit(view, { 'det_notes.det_notes_in.value': NOTE + '\nGate pass: ready' });
  ok(r.valid === true && r.newDetails && r.newDetails.Notes === NOTE + '\nGate pass: ready' && !r.newDetails.NotesCleared, 'the note edited -> the new note sent', r.newDetails);
  r = await submit(view, { 'det_notes.det_notes_in.value': null });
  ok(r.valid === true && r.newDetails && r.newDetails.Notes === '' && r.newDetails.NotesCleared === 1, 'the note cleared -> NotesCleared (taken off)', r.newDetails);
  r = await submit(oldBtn, { 'start.start_pick.selected_option': opt('13:00'), 'end.end_pick.selected_option': opt('16:00') });
  ok(r.valid === true && !(r.newDetails && 'Notes' in r.newDetails), 'an older button (empty box, the note not known) + a new time -> no Notes: kept', r.newDetails);
  r = await submit(oldBtn, { 'det_notes.det_notes_in.value': 'Bring cables' });
  ok(r.newDetails && r.newDetails.Notes === 'Bring cables', 'an older button + a note typed -> sent as before', r.newDetails);

  console.log('the form back after a problem - what was typed, not the old note');
  const det = Object.assign({ data: JSON.parse(cache[0].json.payload) }, { vals: { notes: '' }, open: true });
  const cv = new Function('$', code(SI, 'To Move').replace(/\n(const|let) R = \$\('Read Change'\)[\s\S]*$/, '') + '\nreturn changeView;')(() => ({ first: () => ({ json: {} }), all: () => [] }));
  const RL = new Function('$', code(SI, 'To Move').replace(/\n(const|let) R = \$\('Read Change'\)[\s\S]*$/, '') + '\nreturn roomLists;')(() => ({ first: () => ({ json: {} }), all: () => [] }))(det.data);
  const back = cv(BK, { d: BK.d, s: BK.s, e: BK.e, r: BK.r }, 'x', { b: BK }, RL, det);
  ok(!('initial_value' in back.blocks.find(b => b.block_id === 'det_notes').element), 'cleared, then the form came back -> still empty');
  const back2 = cv(BK, { d: BK.d, s: BK.s, e: BK.e, r: BK.r }, 'x', { b: BK }, RL, Object.assign({}, det, { vals: { notes: 'New text' } }));
  ok(back2.blocks.find(b => b.block_id === 'det_notes').element.initial_value === 'New text', 'edited, then the form came back -> the edit');

  console.log('Move - NotesCleared');
  const M = 'c_1885k4adm87fqjd2j3j2usqftph5c@resource.calendar.google.com';
  const LINE = 'Engineer: Rico Test | Booked by: Lea Test | ref: U1 | team: U1 | Type: Advertising | Dept: Audio Post';
  const ev = { id: 'e1', summary: BK.t, start: { dateTime: '2026-12-17T12:00:00+08:00' }, end: { dateTime: '2026-12-17T15:00:00+08:00' },
    organizer: { email: 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', self: true }, creator: { email: 'calendar@example.com' },
    attendees: [{ email: M, resource: true, responseStatus: 'accepted' }], location: 'Studio M', description: 'Booked by: Lea Test<br><br>' + NOTE.replace(/\n/g, '<br>'),
    extendedProperties: { private: { jline: LINE, jstype: 'Van Recording' } } };
  const req = nd => ({ event_id: 'e1', booking_date: '2026-12-17', title: BK.t, new_start_iso: '2026-12-18T12:00:00+08:00', new_end_iso: '2026-12-18T15:00:00+08:00',
    confirmed: true, requester: 'U1', requester_name: 'Lea Test', authority: 'Standard', department: 'Audio Post', new_details: nd ? JSON.stringify(nd) : '' });
  const rb = async (wf, nd) => ((await run(wf, 'Resolve Booking', [{ json: { items: [ev] } }], { 'When Executed by Another Workflow': [{ json: req(nd) }], 'Find By Title': [{ json: { items: [] } }] }))[0] || {}).json;
  let m = await rb(MV, null);
  ok(m.gdesc === 'Booked by: Lea Test<br><br>' + NOTE.replace(/\n/g, '<br>'), 'v54: no details -> the note kept (read back from <br>, written with <br>)', m.gdesc);
  m = await rb(MV, { Notes: '', NotesCleared: 1 });
  ok(m.gdesc === 'Booked by: Lea Test' && !/Notes/.test(m.description), 'v54: NotesCleared -> the note taken off', [m.gdesc, m.description]);
  m = await rb(MV, { Notes: '' });
  ok(/Contact person/.test(m.gdesc), 'v54: an empty Notes alone -> the note kept, as before', m.gdesc);
  m = await rb(MV, { Notes: 'Gate pass: ready' });
  ok(m.gdesc === 'Booked by: Lea Test<br><br>Gate pass: ready', 'v54: a new note -> it replaces the old', m.gdesc);
  m = await rb(MV0, { Notes: '', NotesCleared: 1 });
  ok(/Contact person/.test(m.gdesc), 'v53 (if SI v106 goes in first): NotesCleared ignored -> the note kept', m.gdesc);

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
