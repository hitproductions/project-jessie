// The Studio M round (PENDING 176): node scripts/sim-studio-m.js [book-session] [move] [cancel] [si] [book-session-before]
// What scripts/test-studio-m cannot show by comparing outputs: the writers and the van form.
//   __jd          the private line read back exactly; an event without one untouched; an edited description's note kept
//   Book Session  Studio M? routes only Studio M; Studio M Event writes "Booked by" + the note, the rest private, and __jd of
//                 what it writes equals what Create Event would have written; all day as dates; wiring to Verify
//                 a Van Recording with no engineer is prepared (v138 asked "Who's the engineer?"); all day too
//   Move          Resolve Booking's split (Studio M -> hidden; a booking that had it and is no longer Studio M -> cleared);
//                 Create Replacement's body; the channel notice and its wiring
//   Cancel        studio_m on Check Ownership; the channel notice and its wiring
//   SI            Van Recording: All day offered, step 1 reads it; the Note's hint; the engineer optional
// Fixtures are made up (no staff data).
const fs = require('fs'), path = require('path');
const P = path.join(__dirname, '..');
const newest = n => { const fs_ = fs.readdirSync(path.join(P, 'workflows')).map(f => f.match(new RegExp('^' + n + '-v(\\d+)\\.json$'))).filter(Boolean).sort((a, b) => b[1] - a[1]); return 'workflows/' + fs_[0][0]; };
const L = (a, d) => JSON.parse(fs.readFileSync(path.join(P, a || d), 'utf8'));
const BS = L(process.argv[2], newest('book-session')), MV = L(process.argv[3], newest('move-booking')), CX = L(process.argv[4], newest('cancel-booking'));
const SI = L(process.argv[5], newest('slack-interactions')), BS0 = L(process.argv[6], 'workflows/book-session-v138.json');
const FX = require('./sim-fixture-rooms.js');
let ok = 0, bad = 0;
const t = (c, m, x) => { if (c) ok++; else { bad++; console.log('  FAIL  ' + m + (x !== undefined ? '  :: ' + JSON.stringify(x).slice(0, 400) : '')); } };
const N = (wf, n) => { const x = wf.nodes.find(y => y.name === n); if (!x) throw new Error('no node ' + n); return x; };
const code = (wf, n) => N(wf, n).parameters.jsCode;
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a, item: a[0] });
const run = async (wf, name, input, outs) => {
  const $ = n => wrap(outs[n] || []);
  return new Function('$', '$input', 'return (async function(){' + code(wf, name) + '\n})();')($, wrap(input));
};
const conn = (wf, a) => (wf.connections[a] || { main: [] }).main.map(o => (o || []).map(x => x.node));
const M = 'c_1885k4adm87fqjd2j3j2usqftph5c@resource.calendar.google.com';
const S4 = 'c_188e94dapvbp8jvrjmuga6qbof826@resource.calendar.google.com';
// v55 / v40 (11 Dec): the crew's tag line under a post's first line - left out to compare the rest
const untag = x => String(x || '').replace(/^([^\n]*)\n<@[A-Z0-9]+>(?: <@[A-Z0-9]+>)*\n/, '$1\n');
const tagged = x => /^[^\n]*\n<@[A-Z0-9]+> <@[A-Z0-9]+>\n/.test(String(x || ''));
const JD = new Function(code(SI, 'My Window').match(/function __jd[\s\S]*?\n}\n/)[0] + 'return __jd;')();

(async () => {
  // ---------------------------------------------------------------- __jd
  console.log('__jd');
  const LINE = 'Engineer: Rico Test | Booked by: Lea Test | ref: U1 | team: U2 | Type: Advertising | Dept: Audio Post';
  const LEG = LINE + '\nSType: Van Recording\n\nNotes:\nCall time: 1 PM\nContact: Miguel';
  t(JD({ description: LEG }) === LEG, 'no private line -> the description as it is');
  t(JD({ description: undefined }) === undefined, 'no description -> undefined, as before');
  const HID = { description: 'Booked by: Lea Test\n\nCall time: 1 PM\nContact: Miguel', extendedProperties: { private: { jline: LINE, jstype: 'Van Recording' } } };
  t(JD(HID) === LEG, 'a private line -> the description every reader read before', JD(HID));
  t(JD({ description: 'Booked by: Lea Test<br><br>Call time: 1 PM<br>Pencil booking', extendedProperties: HID.extendedProperties }) === LINE + '\nSType: Van Recording\n\nNotes:\nCall time: 1 PM\nPencil booking',
    'edited in Google Calendar (<br>) -> its note kept');
  t(JD({ description: 'Booked by: Lea Test', extendedProperties: HID.extendedProperties }) === LINE + '\nSType: Van Recording', 'no note -> no Notes:');
  t(JD({ description: LEG, extendedProperties: { private: { jline: '', jstype: '' } } }) === LEG, 'a cleared private line (Move) -> the description');
  t(JD({ description: 'x', extendedProperties: { private: { other: '1' } } }) === 'x', 'other private properties -> the description');
  // every node that has the helper has exactly this one
  for (const wf of [BS, MV, CX, SI]) for (const n of wf.nodes) { const c = (n.parameters || {}).jsCode || ''; if (/function __jd\(/.test(c)) t(c.match(/function __jd[\s\S]*?\n}\n/)[0] === code(SI, 'My Window').match(/function __jd[\s\S]*?\n}\n/)[0], 'the same __jd in ' + n.name); }

  // ---------------------------------------------------------------- Book Session
  console.log('Book Session');
  const gate = N(BS, 'Studio M?').parameters.conditions.conditions[0].leftValue.replace(/^=\{\{\s*|\s*\}\}$/g, '');
  const isM = rooms => new Function('$', 'return (' + gate + ')')(n => wrap([{ json: { rooms } }]));
  t(isM('Studio M') === true && isM('studio m') === true && isM('Studio M, Studio 4') === true, 'Studio M? -> Studio M (any case, among others)');
  t(isM('Studio 4') === false && isM('M2') === false && isM('Studio M2') === false && isM('') === false, 'Studio M? -> not Studio 4, an M booth or nothing');
  t(JSON.stringify(conn(BS, 'Prepare? (clear)')) === JSON.stringify([['Render Summary'], ['Studio M?']]), 'Prepare? (clear) -> Studio M?', conn(BS, 'Prepare? (clear)'));
  t(JSON.stringify(conn(BS, 'Studio M?')) === JSON.stringify([['Studio M Event'], ['Create Event']]), 'Studio M? -> Studio M Event / Create Event');
  t(JSON.stringify(conn(BS, 'Create Event M')) === JSON.stringify([['Verify'], ['Return Rejection']]) && JSON.stringify(conn(BS, 'Create Event')) === JSON.stringify(conn(BS0, 'Create Event')),
    'Create Event M -> Verify / Return Rejection, like Create Event');
  const cem = N(BS, 'Create Event M');
  t(cem.onError === 'continueErrorOutput' && cem.parameters.method === 'POST' && /\/events\?sendUpdates=\{\{ \$json\.send \}\}$/.test(cem.parameters.url)
    && JSON.stringify(cem.credentials) === JSON.stringify(N(BS, 'Create Event').credentials), 'Create Event M: POST, Create Event\'s credential, errors to Return Rejection');
  const ce = N(BS, 'Create Event').parameters;
  t(JSON.stringify(ce) === JSON.stringify(N(BS0, 'Create Event').parameters), 'Create Event unchanged (every other booking)');
  const evalExpr = (e, outs) => new Function('$', 'return (' + e.replace(/^=\{\{\s*/, '').replace(/\s*\}\}$/, '') + ')')(n => wrap(outs[n] || [{ json: {} }]));
  const mk = async (T, CC) => {
    const outs = { 'When Executed by Another Workflow': [{ json: T }], 'Check Conflicts': [{ json: CC }] };
    const b = (await run(BS, 'Studio M Event', [], outs))[0].json;
    return { b, legacy: evalExpr(ce.additionalFields.description, outs), att: String(evalExpr(ce.additionalFields.attendees[0], outs)).split(',') };
  };
  const T1 = { rooms: 'Studio M', session_type: 'Van Recording', all_day: false, guests: '' };
  const CC1 = { final_description: LINE, final_notes: 'Location: Studio Boris, Makati\nCall time: 1 PM', final_summary: 'GCASH CARDS / Jem Lim / RT', final_color: '5',
    final_start: '2026-12-17T13:00:00+08:00', final_end: '2026-12-17T17:00:00+08:00' };
  let r = await mk(T1, CC1);
  t(r.b.body.description === 'Booked by: Lea Test<br><br>Location: Studio Boris, Makati<br>Call time: 1 PM', 'the description: Booked by + the note only, <br> line breaks (v140: the channel bot runs plain ones together)', r.b.body.description);
  t(JSON.stringify(r.b.body.extendedProperties) === JSON.stringify({ private: { jline: LINE, jstype: 'Van Recording' } }), 'the private properties: the line and the session type');
  t(JD(r.b.body) === r.legacy, 'read back through __jd = what Create Event would have written', [JD(r.b.body), r.legacy]);
  t(r.b.body.summary === CC1.final_summary && r.b.body.colorId === '5' && r.b.body.start.dateTime === CC1.final_start && r.b.body.end.dateTime === CC1.final_end
    && r.b.body.start.timeZone === 'Asia/Manila', 'title, colour and times as Create Event sends them');
  t(JSON.stringify(r.b.body.attendees.map(a => a.email)) === JSON.stringify(r.att) && r.att.indexOf(M) !== -1, 'attendees = Create Event\'s (Studio M\'s resource)', r.att);
  t(r.b.send === 'none', 'no guests -> sendUpdates none');
  r = await mk(Object.assign({}, T1, { guests: 'a@example.com' }), CC1);
  t(r.b.send === 'all' && r.b.body.attendees.some(a => a.email === 'a@example.com'), 'guests -> all, and on the invite');
  r = await mk(T1, Object.assign({}, CC1, { final_notes: '' }));
  t(r.b.body.description === 'Booked by: Lea Test' && JD(r.b.body) === r.legacy, 'no note -> "Booked by" alone');
  r = await mk(Object.assign({}, T1, { session_type: '' }), CC1);
  t(JD(r.b.body) === r.legacy && r.b.body.extendedProperties.private.jstype === '', 'no session type -> none, and read back the same');
  r = await mk(T1, Object.assign({}, CC1, { final_description: 'ref: U1 | Dept: Audio Post' }));
  t(!r.b.body.extendedProperties && r.b.body.description === r.legacy, 'no Booked by on the line -> written as before (nothing hidden)');
  r = await mk(Object.assign({}, T1, { all_day: true }), Object.assign({}, CC1, { final_start: '2026-12-17T00:00:00+08:00', final_end: '2026-12-17T23:59:00+08:00' }));
  t(r.b.body.start.date === '2026-12-17' && r.b.body.end.date === '2026-12-18' && !r.b.body.start.dateTime, 'all day (ends 11:59 PM) -> 17 to 18 Dec as dates', r.b.body.start);
  r = await mk(Object.assign({}, T1, { all_day: 'true' }), Object.assign({}, CC1, { final_start: '2026-12-17T00:00:00+08:00', final_end: '2026-12-18T00:00:00+08:00' }));
  t(r.b.body.start.date === '2026-12-17' && r.b.body.end.date === '2026-12-18', 'all day (ends at midnight, "true") -> 17 to 18 Dec');
  r = await mk(Object.assign({}, T1, { all_day: true }), Object.assign({}, CC1, { final_start: '2026-12-16T16:00:00Z', final_end: '2026-12-17T16:00:00Z' }));
  t(r.b.body.start.date === '2026-12-17' && r.b.body.end.date === '2026-12-18', 'all day given in UTC -> the Manila dates');
  const vf = code(BS, 'Verify');
  t(/\$\('Create Event M'\)/.test(vf) && /\$input\.first\(\)/.test(vf), 'Verify reads its input first, else Create Event, else Create Event M');

  // Van Recording through the form and Check Conflicts
  const rooms = FX.rooms.concat([{ id: 'rm', fields: { 'Room Name': 'Studio M', 'Room Type': ['Mobile Recording'] } }]);
  const sessionTypes = FX.sessionTypes.concat([{ id: 'st-van', fields: { Type: 'Van Recording', Priority: ['rm'], 'Last Resort': [], 'Engineer Role Required': ['Post Engineer', 'Music Engineer'], 'Room Requirements': '', 'Min Duration': 0, 'Max Duration': 0 } }]);
  const B = (id, name, ini, slack, info, dept) => ({ id, fields: { Name: name, Initials: ini, 'Slack User ID': slack, Info: info, Department: [dept], Authority: ['Standard'], Email: slack.toLowerCase() + '@example.com' } });
  const bookers = [B('b1', 'Lea Test', 'LT', 'U1', 'Account Manager, Goes by Lea.', 'Sales & Accounts'), B('b2', 'Rico Test', 'RT', 'U2', 'Post Engineer, Goes by Rico.', 'Audio Post')];
  const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms, sessionTypes, bookers }) } }];
  const van = async (bs, allDay, eng) => {
    const s = { date: '2026-12-17', t0: allDay ? '00:00' : '13:00', t1: allDay ? '23:59' : '17:00', purpose: 'Van Recording', kind: 'studio', requester: 'U1', channel: 'D1', ext: 'x', label: 'Van Recording', when: 'x', asked: '' };
    if (allDay) s.allDay = true;
    const vals = { 'room~1': { room_radio: { selected_option: { value: 'Studio M' } } }, project: { project_in: { value: 'gcash cards' } }, client: { client_in: { value: 'Jem Lim' } },
      notes: { notes_in: { value: 'Location: Studio Boris, Makati\nCall time: 1 PM' } } };
    if (eng) vals.engineer = { engineer_pick: { selected_options: [{ value: 'U2' }] } };
    const r2 = (await run(SI, 'Read Step 2', [], { 'Check Signature': [{ json: { user: 'U1' } }], 'Read Cache 3': cache, 'Read Request': [{ json: { payload: { type: 'view_submission', view: { id: 'V1', private_metadata: JSON.stringify(s), blocks: [], state: { values: vals } } } } }] }))[0].json;
    if (r2.response_action) return { form: r2 };
    const tp = (await run(SI, 'To Prepare', [], { 'Read Step 2': [{ json: r2 }], 'Read Cache 3': cache }))[0].json;
    const outs = { 'When Executed by Another Workflow': [{ json: tp }], 'Get Events In Window': [{ json: { items: [] } }], 'All Bookers': bookers.map(b => ({ json: b })), 'Client Cache': [{ json: { use: false } }],
      'Get Client': [{ json: { id: 'recJ', fields: { Name: 'Jem Lim', 'Client Type': 'Advertising' } } }], 'Client Aliases': [{ json: {} }], 'All Client Names': [{ json: { fields: { Name: 'Jem Lim' } } }] };
    const cc = new Function('$', '$input', code(bs, 'Check Conflicts'))(n => wrap(outs[n] || []), wrap([{ json: { items: [] } }]))[0].json;
    return { tp, cc };
  };
  let v = await van(BS0, false, false);
  t(v.cc && v.cc.verdict === 'REJECTED' && /^(NEED_ENGINEER|TITLE_INITIALS)$/.test(v.cc.reason), 'v138: a van with no engineer is refused (the problem)', v.cc && v.cc.reason);
  v = await van(BS, false, false);
  t(v.cc && v.cc.verdict === 'CLEAR' && !/Engineer:/.test(v.cc.final_description) && /Booked by: Lea Test/.test(v.cc.final_description), 'v139: a van with no engineer -> prepared, no Engineer on the line', v.cc && (v.cc.reason || v.cc.final_description));
  t(v.cc && v.cc.final_summary === 'STUDIO M - GCASH CARDS / Jem Lim', 'v139/v140: its title "STUDIO M - PROJECT / Client" (no initials)', v.cc && v.cc.final_summary);
  v = await van(BS, false, true);
  t(v.cc && v.cc.verdict === 'CLEAR' && /Engineer: Rico Test/.test(v.cc.final_description) && v.cc.final_summary === 'STUDIO M - GCASH CARDS / Jem Lim / RT', 'v140: with an engineer -> "STUDIO M - GCASH CARDS / Jem Lim / RT"', v.cc && v.cc.final_summary);
  v = await van(BS, true, false);
  t(v.tp && (v.tp.all_day === true || v.tp.all_day === 'true') && v.cc && v.cc.verdict === 'CLEAR', 'v139: a van all day, no engineer -> prepared as all day', v.cc && (v.cc.reason || v.cc.human));
  v = await van(BS, true, true);
  t(v.cc && v.cc.verdict === 'CLEAR', 'v139: a van all day with an engineer -> prepared');
  t(/'STUDIO M - ' \+ finalSummary\.trim\(\)/.test(code(BS, 'Check Conflicts')) && /!\/\^\\s\*studio\\s\*m\\b\/i\.test\(finalSummary\)/.test(code(BS, 'Check Conflicts')),
    'Book Session: STUDIO M - added only to Studio M bookings, once');
  // a meeting still needs nothing new; a studio session with no engineer is still asked
  t(/!\/\^van recording\$\/i\.test\(_st\)/.test(code(BS, 'Check Conflicts')) && code(BS, 'Check Conflicts').split('NEED_ENGINEER').length === code(BS0, 'Check Conflicts').split('NEED_ENGINEER').length,
    'only Van Recording is let off the engineer question');

  // ---------------------------------------------------------------- Move
  console.log('Move');
  const ev0 = (o) => Object.assign({ id: 'e1', summary: 'GCASH CARDS / Jem Lim / RT', start: { dateTime: '2026-12-17T13:00:00+08:00' }, end: { dateTime: '2026-12-17T17:00:00+08:00' },
    organizer: { email: 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', self: true }, creator: { email: 'calendar@example.com' },
    attendees: [{ email: M, resource: true, responseStatus: 'accepted' }], location: 'KDC Plaza-Top Level-Studio M (1)' }, o);
  const req = (o) => Object.assign({ event_id: 'e1', booking_date: '2026-12-17', title: 'GCASH CARDS / Jem Lim / RT', new_start_iso: '2026-12-18T13:00:00+08:00', new_end_iso: '2026-12-18T17:00:00+08:00',
    confirmed: true, requester: 'U1', requester_name: 'Lea Test', authority: 'Standard', department: 'Sales & Accounts' }, o);
  const resolve = async (e, o) => (await run(MV, 'Resolve Booking', [{ json: { items: [e] } }], { 'When Executed by Another Workflow': [{ json: req(o) }], 'Find By Title': [{ json: { items: [] } }] }))[0].json;
  let rb = await resolve(ev0({ description: 'Booked by: Lea Test\n\nCall time: 1 PM', extendedProperties: { private: { jline: LINE, jstype: 'Van Recording' } } }));
  t(rb.verdict === 'CLEAR', 'a hidden Studio M booking resolves (ref: read from the private line)', rb.reason || rb.human);
  t(rb.title === 'STUDIO M - GCASH CARDS / Jem Lim / RT' && Array.isArray(rb.team) && 'color_id' in rb && rb.in_place === false && rb.original_id === 'e1', 'Resolve Booking keeps every field it returned before (title, team, colour)', Object.keys(rb));
  t(rb.description === LINE + '\nSType: Van Recording\n\nNotes:\nCall time: 1 PM', 'its description for the notices = the usual one', rb.description);
  t(rb.gdesc === 'Booked by: Lea Test<br><br>Call time: 1 PM' && JSON.stringify(rb.gprops) === JSON.stringify({ private: { jline: LINE, jstype: 'Van Recording' } }) && rb.studio_m === true,
    'the replacement: Booked by + note, the rest private', [rb.gdesc, rb.gprops]);
  let rbT = await resolve(ev0({ summary: 'Studio M - GCASH CARDS / Jem Lim / RT', description: LEG }), { title: 'Studio M - GCASH CARDS / Jem Lim / RT', new_summary: 'Studio M - GCASH CARDS / Jem Lim / RT' });
  t(rbT.title === 'Studio M - GCASH CARDS / Jem Lim / RT', 'Move: a title already starting Studio M -> not prefixed again', rbT.title);
  rbT = await resolve(ev0({ description: LEG }), { new_summary: 'NEW PROJ / Jem Lim / RT' });
  t(rbT.title === 'STUDIO M - NEW PROJ / Jem Lim / RT', 'Move: a new title on Change -> prefixed once', rbT.title);
  const rbOld = await resolve(ev0({ description: LEG }));
  t(rbOld.gdesc === 'Booked by: Lea Test<br><br>Call time: 1 PM<br>Contact: Miguel' && rbOld.gprops && rbOld.gprops.private.jline === LINE, 'an older Studio M booking (all in the description) -> written the new way on a change', rbOld.gdesc);
  const ev4 = ev0({ attendees: [{ email: S4, resource: true, responseStatus: 'accepted' }], location: 'Studio 4', description: LEG });
  let rb4 = await resolve(ev4);
  t(rb4.title === 'GCASH CARDS / Jem Lim / RT', 'Move: Studio 4 -> its title untouched', rb4.title);
  t(rb4.gdesc === rb4.description && rb4.gprops === null && rb4.studio_m === false, 'Studio 4 -> the description as before, no private properties', [rb4.gdesc, rb4.gprops]);
  rb4 = await resolve(Object.assign({}, ev4, { description: 'Booked by: Lea Test\n\nCall time: 1 PM', extendedProperties: { private: { jline: LINE, jstype: 'Van Recording' } } }));
  t(rb4.gdesc === LINE + '\nSType: Van Recording\n\nNotes:\nCall time: 1 PM' && JSON.stringify(rb4.gprops) === JSON.stringify({ private: { jline: '', jstype: '' } }),
    'had a private line, no longer Studio M -> the full description, the private line cleared', [rb4.gdesc, rb4.gprops]);
  const body = (R) => JSON.parse(new Function('$', '$json', 'return (' + N(MV, 'Create Replacement').parameters.jsonBody.replace(/^=\{\{\s*/, '').replace(/\s*\}\}$/, '') + ')')(n => wrap([{ json: R }]), R));
  let bd = body(rb);
  t(bd.description === rb.gdesc && JSON.stringify(bd.extendedProperties) === JSON.stringify(rb.gprops) && JD(bd) === rb.description, 'Create Replacement writes the split; read back = the usual description');
  bd = body(rb4);
  t(bd.description === rb4.gdesc && bd.extendedProperties.private.jline === '', 'Create Replacement clears the private line off a no-longer-Studio-M booking');
  bd = body(Object.assign({}, rb4, { gprops: null }));
  t(!('extendedProperties' in bd), 'no private properties to write -> none sent (every other booking as before)');
  t(JSON.stringify(conn(MV, 'Log to Sheet')) === JSON.stringify([['Studio M?']]) && JSON.stringify(conn(MV, 'Studio M?')) === JSON.stringify([['Studio M Notice'], ['Read Consent Rows']])
    && JSON.stringify(conn(MV, 'Post Studio M')) === JSON.stringify([['Read Consent Rows']]), 'Move: Log to Sheet -> Studio M? -> notice -> Read Consent Rows');
  const mn = (await run(MV, 'Studio M Notice', [], { 'Resolve Booking': [{ json: rb }], 'When Executed by Another Workflow': [{ json: req() }] }))[0].json;
  t(mn.channel === 'C0209AEV97Z' && /^🔁 \*Studio M booking changed\*\n\*STUDIO M - GCASH CARDS \/ Jem Lim \/ RT\*\n(?:Was |_Previously: )Thursday, December 17, 2026 · 1:00 PM – 5:00 PM_?\nNow:? Friday, December 18, 2026 · 1:00 PM – 5:00 PM\nChanged by:? Lea Test(?: through Jessie\.)?(?:\n\n(?:Booked by: Lea Test\n\n)?Call time: 1 PM)?$/.test(untag(mn.blocks[0].text.text)),
    'Move notice: title, was / now, who', mn.blocks[0].text.text);
  const mn2 = (await run(MV, 'Studio M Notice', [], { 'Resolve Booking': [{ json: Object.assign({}, rb, { new_start: rb.old_start, new_end: rb.old_end }) }], 'When Executed by Another Workflow': [{ json: req() }] }))[0].json;
  t(/\n\*STUDIO M - GCASH CARDS \/ Jem Lim \/ RT\*\nThursday, December 17, 2026 · 1:00 PM – 5:00 PM\nChanged/.test(mn2.blocks[0].text.text), 'Move notice: same time (details changed) -> the time once');
  const g = N(MV, 'Studio M?').parameters.conditions.conditions[0].leftValue;
  t(/Resolve Booking.*studio_m === true/.test(g) && N(MV, 'Post Studio M').onError === 'continueRegularOutput', 'Move: posts only for Studio M; a refused post never stops the change');

  // ---------------------------------------------------------------- Cancel
  console.log('Cancel');
  const own = async (e) => (await run(CX, 'Check Ownership', [{ json: { items: [e] } }], { 'When Executed by Another Workflow': [{ json: { event_id: 'e1', booking_date: '2026-12-17', title: e.summary, confirmed: true, requester: 'U1', requester_name: 'Lea Test', authority: 'Standard' } }], 'Find By Title': [{ json: { items: [] } }] }))[0].json;
  let co = await own(ev0({ description: 'Booked by: Lea Test\n\nCall time: 1 PM', extendedProperties: { private: { jline: LINE, jstype: 'Van Recording' } } }));
  t(co.verdict === 'CLEAR' && co.studio_m === true && co.bookerRef === 'U1', 'Cancel: a hidden Studio M booking is the booker\'s (ref: from the private line), studio_m', [co.verdict, co.reason, co.studio_m, co.bookerRef]);
  t(co.notes_desc === LINE + '\nSType: Van Recording\n\nNotes:\nCall time: 1 PM', 'Cancel: the notice\'s note from the usual description');
  co = await own(ev4);
  t(co.studio_m === false, 'Cancel: Studio 4 -> not studio_m');
  co = await own(ev0({ description: LEG, attendees: [{ email: M, resource: true, responseStatus: 'declined' }] }));
  t(co.studio_m === false, 'Cancel: Studio M declined -> not studio_m');
  t(JSON.stringify(conn(CX, 'Log to Sheet')) === JSON.stringify([['Studio M?']]) && JSON.stringify(conn(CX, 'Studio M?')) === JSON.stringify([['Studio M Notice'], ['Notify?']])
    && JSON.stringify(conn(CX, 'Post Studio M')) === JSON.stringify([['Notify?']]), 'Cancel: Log to Sheet -> Studio M? -> notice -> Notify?');
  const cn = (await run(CX, 'Studio M Notice', [], { 'Check Ownership': [{ json: { title: 'GCASH CARDS / Jem Lim / RT', start: '2026-12-17T13:00:00+08:00', end: '2026-12-17T17:00:00+08:00' } }], 'When Executed by Another Workflow': [{ json: { requester_name: 'Lea Test' } }] }))[0].json;
  t(cn.channel === 'C0209AEV97Z' && untag(cn.blocks[0].text.text) === '❌ *Studio M booking cancelled*\n*GCASH CARDS / Jem Lim / RT*\nThursday, December 17, 2026 · 1:00 PM – 5:00 PM\nCancelled by: Lea Test',
    'Cancel notice', cn.blocks[0].text.text);
  const cn2 = (await run(CX, 'Studio M Notice', [], { 'Check Ownership': [{ json: { title: 'VAN DAY / RT', start: '2026-12-17', end: '2026-12-18' } }], 'When Executed by Another Workflow': [{ json: {} }] }))[0].json;
  t(/Thursday, December 17, 2026 · All day\nCancelled by: someone$/.test(cn2.blocks[0].text.text), 'Cancel notice: all day; no name -> someone');
  const ps = N(CX, 'Post Studio M');
  t(ps.onError === 'continueRegularOutput' && JSON.stringify(ps.credentials) === JSON.stringify(N(CX, 'Send DMs').credentials) && /unfurl_links: false/.test(ps.parameters.jsonBody), 'Cancel: Jessie\'s Slack credential; a refused post never stops the cancel');
  const rc = code(CX, 'Return Cancelled');
  t(!/\$input/.test(rc), 'Return Cancelled reads Check Ownership, not its input');

  // ---------------------------------------------------------------- Slack Interactions
  console.log('Slack Interactions');
  for (const [n, s] of [['Check Signature', "p === 'Van Recording'"], ['Build Step 1', "purposeOpt.value === 'Van Recording'"], ['Read Step 1', "purpose === 'Van Recording'"],
    ['Read Step 1', "'Maintenance', 'Van Recording'].indexOf("], ['Note Toggle', "pv === 'Van Recording'"]]) t(code(SI, n).indexOf(s) !== -1, 'All day for Van Recording: ' + n);
  const b2 = code(SI, 'Build Step 2');
  t(/Location, call time and contact person/.test(b2) && /__van && engineer\) \{ engineer\.optional = true/.test(b2), 'Build Step 2: the van note hint and the engineer optional');
  // Build Step 2's van form, run: the hint on the Note, the engineer optional
  try {
    const s = { date: '2026-12-17', t0: '13:00', t1: '17:00', purpose: 'Van Recording', kind: 'studio', requester: 'U1', channel: 'D1', ext: 'x' };
    const ra = { status: 'OK', free: ['Studio M'], busy: [], rooms: ['Studio M'], free_rooms: ['Studio M'] };
    const out = await run(SI, 'Build Step 2', [{ json: ra }], { 'Read Step 1': [{ json: { s, ok: true } }], 'Room Availability': [{ json: ra }], 'Read Cache 2': cache, 'Read Cache 3': cache, 'Read Cache': cache });
    const view = JSON.stringify(out);
    const blocks = (JSON.parse(view)[0].json.view || JSON.parse(view)[0].json.body || {}).blocks || [];
    const nb = blocks.find(b => b.block_id === 'notes'), eb = blocks.find(b => b.block_id === 'engineer');
    if (nb || eb) {
      t(nb && nb.hint && /Location, call time/.test(nb.hint.text), 'the van form: the Note\'s hint', nb);
      t(eb && eb.optional === true, 'the van form: the engineer optional', eb);
    } else console.log('  (Build Step 2 not run with these fixtures - checked by text above)');
  } catch (e) { console.log('  (Build Step 2 not run with these fixtures - checked by text above: ' + String(e.message).slice(0, 80) + ')'); }
  // step 1, the form: Van Recording with All day ticked -> 00:00 - 23:59, allDay (Studio 7 sessions still ignore the box)
  const read1 = async (purpose, allDay, times) => (await run(SI, 'Read Step 1', [], { 'Check Signature': [{ json: { user: 'U1', triggerId: 'T1', channel: 'D1' } }], 'Read Request': [{ json: { payload: { view: {
    private_metadata: JSON.stringify({ requester: 'U1', channel: 'D1' }), state: { values: Object.assign({ date: { date_pick: { selected_date: '2026-12-17' } },
      purpose: { purpose_pick: { selected_option: { value: purpose } } } },
      allDay ? { 'allday_toggle~1': { allday_toggle: { selected_options: [{ value: 'allday' }] } } } : {},
      times ? { start: { start_pick: { selected_option: { value: times[0] } } }, end: { end_pick: { selected_option: { value: times[1] } } } } : {}) } } } } }], 'Read Cache': cache }))[0].json;
  let r1 = await read1('Van Recording', true);
  t(r1.valid && r1.s && r1.s.allDay === true && r1.s.t0 === '00:00' && r1.s.t1 === '23:59' && r1.s.kind === 'studio', 'step 1: Van Recording, All day -> the whole day', r1.s || r1.answer);
  r1 = await read1('Van Recording', false, ['13:00', '17:00']);
  t(r1.valid && !r1.s.allDay && r1.s.t0 === '13:00', 'step 1: Van Recording with times -> as before');
  r1 = await read1('VO Recording', true, ['13:00', '17:00']);
  t(r1.valid && !r1.s.allDay && r1.s.t0 === '13:00', 'step 1: another session type ignores the box, as before', r1.s);
  // Build Step 1 offers the box for Van Recording (the box appears after the purpose)
  const b1 = code(SI, 'Build Step 1');
  t(/purposeOpt\.value === 'Maintenance' \|\| purposeOpt\.value === 'Van Recording'\)/.test(b1), 'Build Step 1: All day under Van Recording');
  console.log('\n' + ok + ' ok, ' + bad + ' failed');
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
