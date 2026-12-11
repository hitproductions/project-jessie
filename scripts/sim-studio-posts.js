#!/usr/bin/env node
// Jessie posts every Studio M booking in #studio-m (PENDING 176, 11 Dec; the Zapier Calendar Bot is off): Room Check v6's
// new-booking post, and the crew tagged on Move v55's and Cancel v40's posts.
// v7: Time is the whole span ("12:00 PM – 4:00 PM", Howard).
// v8: the title in bold. Move v56: "_Previously: …_" / "Now: …", "Changed by: NAME"; Cancel v41: "Cancelled by: NAME".
//   node scripts/sim-studio-posts.js [room-check v8] [move-booking v55] [cancel-booking v40] [room-check-before v5]
// Fixtures are made up (no staff data); the crew's ids are read from the build.
const fs = require('fs');
const L = (a, d) => JSON.parse(fs.readFileSync(a || d, 'utf8'));
const RC = L(process.argv[2], 'workflows/room-check-v8.json'), MV = L(process.argv[3], 'workflows/move-booking-v56.json');
const CX = L(process.argv[4], 'workflows/cancel-booking-v41.json'), RC0 = L(process.argv[5], 'workflows/imported/room-check-v5-imported.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 500))); } };
const N = (wf, n) => { const x = wf.nodes.find(y => y.name === n); if (!x) throw new Error('no node ' + n); return x; };
const code = (wf, n) => N(wf, n).parameters.jsCode;
const run = async (wf, name, input, outs) => { const $ = n => ({ first: () => { if (!(n in outs)) throw new Error('not run: ' + n); return outs[n][0]; }, all: () => outs[n] || [] });
  return new Function('$', '$input', 'return (async function(){' + code(wf, name) + '\n})();')($, { first: () => input[0], all: () => input }); };
const conn = (wf, a) => ((wf.connections[a] || { main: [] }).main || []).map(o => (o || []).map(x => x.node));
const crewOf = wf => (code(wf, wf === RC ? 'Studio M New' : 'Studio M Notice').match(/const CREW = (\[[^\]]*\])/) || [])[1];
const CREW = JSON.parse(String(crewOf(RC) || '[]').replace(/'/g, '"'));
const TAGS = CREW.map(u => '<@' + u + '>').join(' ');

const M = 'c_1885k4adm87fqjd2j3j2usqftph5c@resource.calendar.google.com', S4 = 'c_188e94dapvbp8jvrjmuga6qbof826@resource.calendar.google.com';
const LINE = 'Engineer: Rico Test | Booked by: Lea Test | ref: U1 | team: U2 | Type: Advertising | Dept: Audio Post';
const NOTE = 'Location: Test place\nCall time: 10 AM\n\nContact person: Juan Test';
const ev = o => Object.assign({ id: 'e1', status: 'confirmed', summary: 'STUDIO M - VAN TEST / Juan Test / RT',
  start: { dateTime: '2026-12-13T12:00:00+08:00' }, end: { dateTime: '2026-12-13T16:00:00+08:00' },
  attendees: [{ email: M, resource: true, responseStatus: 'accepted' }],
  description: 'Booked by: Lea Test<br><br>' + NOTE.replace(/\n/g, '<br>'), extendedProperties: { private: { jline: LINE, jstype: 'Van Recording' } } }, o);
const trig = o => Object.assign({ event_id: 'e1', title: 'STUDIO M - VAN TEST / Juan Test / RT', rooms: 'Studio M', requester: 'U1',
  start_iso: '2026-12-13T12:00:00+08:00', end_iso: '2026-12-13T16:00:00+08:00', all_day: 'false', session_type: 'Van Recording' }, o);
const post = async (e, t) => ((await run(RC, 'Studio M New', [{ json: e }], { 'When Executed by Another Workflow': [{ json: trig(t) }] }))[0] || {}).json;

(async () => {
  console.log('the crew');
  ok(CREW.length === 2 && CREW.every(u => /^U[A-Z0-9]{8,}$/.test(u)), 'two member ids in Room Check', CREW);
  ok(crewOf(MV) === crewOf(RC) && crewOf(CX) === crewOf(RC), 'the same crew in Move and Cancel');

  console.log('Room Check v6 - the new-booking post');
  let p = await post(ev());
  ok(p && p.channel === 'C0209AEV97Z', 'posts to #studio-m', p);
  const want = '*New Studio M Booking* 🚙💨\n' + TAGS + '\n\n*STUDIO M - VAN TEST / Juan Test / RT*\nDate: Dec 13, 2026\nTime: 12:00 PM – 4:00 PM\n\nBooked by: Lea Test\n\n' + NOTE + '\n\n_Please monitor this thread for future updates_ ✨';
  ok(p && p.blocks[0].text.text === want, 'the post in the Calendar Bot\'s layout (Howard): title, Date, Time, Booked by, the note with its lines', p && p.blocks[0].text.text);
  ok(p && p.text === 'New Studio M Booking: STUDIO M - VAN TEST / Juan Test / RT', 'the notification text (no asterisks)');
  p = await post(ev({ summary: 'STUDIO M - *URGENT* / Juan Test / RT' }));
  ok(p && /\n\n\*STUDIO M - URGENT \/ Juan Test \/ RT\*\nDate:/.test(p.blocks[0].text.text), 'an asterisk typed in the title -> left out of the bold title', p && p.blocks[0].text.text);
  p = await post(ev({ start: { dateTime: '2026-12-05T09:30:00+08:00' }, end: { dateTime: '2026-12-05T11:00:00+08:00' } }));
  ok(p && /\nDate: Dec 05, 2026\nTime: 9:30 AM – 11:00 AM\n/.test(p.blocks[0].text.text), 'a morning booking: the whole span (v7, Howard), the day padded like the bot (Dec 05)', p && p.blocks[0].text.text);
  p = await post(ev({ start: { date: '2026-12-13' }, end: { date: '2026-12-14' } }), { all_day: 'true' });
  ok(p && /\nDate: Dec 13, 2026\nTime: All day\n/.test(p.blocks[0].text.text), 'all day, one day', p && p.blocks[0].text.text);
  p = await post(ev({ start: { date: '2026-12-13' }, end: { date: '2026-12-16' } }));
  ok(p && /\nDate: Dec 13, 2026 – Dec 15, 2026\nTime: All day\n/.test(p.blocks[0].text.text), 'all day over three days: first – last day', p && p.blocks[0].text.text);
  p = await post(ev({ start: { dateTime: '2026-12-13T00:00:00+08:00' }, end: { dateTime: '2026-12-14T00:00:00+08:00' } }));
  ok(p && /\nTime: All day\n/.test(p.blocks[0].text.text), '12:00 AM - 12:00 AM -> All day');
  p = await post(ev({ description: 'Booked by: Lea Test', extendedProperties: { private: { jline: 'Booked by: Lea Test | ref: U1 | Type: Advertising', jstype: 'Van Recording' } } }));
  ok(p && /\n\nBooked by: Lea Test\n\n_Please monitor/.test(p.blocks[0].text.text), 'no note -> Booked by, then the last line', p && p.blocks[0].text.text);
  p = await post(ev({ extendedProperties: undefined, description: LINE + '\nSType: Van Recording\n\nNotes:\n' + NOTE }));
  ok(p && p.blocks[0].text.text === want, 'a description written the old way -> the same post');
  ok(!(await post(ev(), { kind: 'move' })), 'a change (kind move) -> no post (Move posts its own)');
  ok(!(await post(ev({ attendees: [{ email: M, resource: true, responseStatus: 'declined' }] }))), 'Studio M declined -> no post (the booking is deleted)');
  ok(!!(await post(ev({ attendees: [{ email: M, resource: true, responseStatus: 'needsAction' }] }))), 'Studio M has not answered yet -> posted');
  ok(!(await post(ev({ attendees: [{ email: S4, resource: true, responseStatus: 'accepted' }] }))), 'another room -> no post');
  ok(!(await post(ev({ status: 'cancelled' }))) && !(await post({ error: { code: 404 } })) && !(await post({})), 'gone, an error, nothing read -> no post');

  console.log('Room Check v6 - wiring, and v5 left as it was');
  for (const n of ['Answered?', 'Answered 2?']) ok(JSON.stringify(conn(RC, n)) === JSON.stringify([['Decide', 'Studio M New'], conn(RC0, n)[1]]), n + ' (answered) -> Decide and Studio M New', conn(RC, n));
  ok(JSON.stringify(conn(RC, 'Reread 3')) === JSON.stringify([['Decide', 'Studio M New']]), 'Reread 3 -> Decide and Studio M New');
  ok(JSON.stringify(conn(RC, 'Studio M New')) === JSON.stringify([['Post Studio M']]), 'Studio M New -> Post Studio M');
  const pn = N(RC, 'Post Studio M');
  ok(pn.parameters.url === 'https://slack.com/api/chat.postMessage' && JSON.stringify(pn.credentials) === JSON.stringify(N(RC, 'Send DM').credentials) && pn.onError === 'continueRegularOutput',
    'Post Studio M: chat.postMessage as Jessie (Send DM\'s credential), never fails the run');
  ok(N(RC, 'Studio M New').onError === 'continueRegularOutput', 'Studio M New never fails the run');
  const _core = n => { if (!n) return null; const c = Object.assign({}, n); delete c.id; delete c.position; return JSON.stringify(c); };   // an import gives nodes new ids and canvas positions
  const same = RC0.nodes.every(n => _core(n) === _core(RC.nodes.find(x => x.name === n.name)));
  ok(same && RC.nodes.length === RC0.nodes.length + 2, 'every v5 node unchanged; two nodes added');
  ok(Object.keys(RC0.connections).every(k => k === 'Answered?' || k === 'Answered 2?' || k === 'Reread 3' || JSON.stringify(RC0.connections[k]) === JSON.stringify(RC.connections[k])), 'every other connection unchanged');
  const body = JSON.parse(new Function('$json', 'return (' + pn.parameters.jsonBody.replace(/^=\{\{\s*/, '').replace(/\s*\}\}$/, '') + ')')(await post(ev())));
  ok(body.channel === 'C0209AEV97Z' && body.blocks[0].text.text === want && body.unfurl_links === false, 'what is sent to Slack');

  console.log('Move v55 / Cancel v40 - the crew tagged');
  for (const [wf, n] of [[MV, 'Move'], [CX, 'Cancel']]) {
    const c = code(wf, 'Studio M Notice');
    ok(/' \+ \(TAGS \? '\\n' \+ TAGS : ''\) \+ '\\n\*'/.test(c), n + ': the tag line under the first line');
  }
  const mn = ((await run(MV, 'Studio M Notice', [], { 'Resolve Booking': [{ json: { title: 'STUDIO M - VAN TEST / Juan Test / RT', old_start: '2026-12-13T12:00:00+08:00', old_end: '2026-12-13T16:00:00+08:00', new_start: '2026-12-14T12:00:00+08:00', new_end: '2026-12-14T16:00:00+08:00' } }],
    'When Executed by Another Workflow': [{ json: { requester_name: 'Lea Test' } }] }))[0] || {}).json;
  ok(mn && mn.blocks[0].text.text === '🔁 *Studio M booking changed*\n' + TAGS + '\n*STUDIO M - VAN TEST / Juan Test / RT*\n_Previously: Sunday, December 13, 2026 · 12:00 PM – 4:00 PM_\nNow: Monday, December 14, 2026 · 12:00 PM – 4:00 PM\nChanged by: Lea Test',
    'Move: the changed post, tagged; Previously in italics, then Now (v56)', mn && mn.blocks[0].text.text);
  const R1 = { title: 'STUDIO M - VAN TEST / Juan Test / RT', old_start: '2026-12-13T12:00:00+08:00', old_end: '2026-12-13T16:00:00+08:00', new_start: '2026-12-13T18:00:00+08:00', new_end: '2026-12-13T22:00:00+08:00' };
  const mv = async R => ((await run(MV, 'Studio M Notice', [], { 'Resolve Booking': [{ json: Object.assign({}, R1, R) }], 'When Executed by Another Workflow': [{ json: { requester_name: 'Lea Test' } }] }))[0] || {}).json.blocks[0].text.text;
  let m2 = await mv({ studio_m: true, gdesc: 'Booked by: Lea Test<br><br>' + NOTE.replace(/\n/g, '<br>') });
  ok(m2 === '🔁 *Studio M booking changed*\n' + TAGS + '\n*STUDIO M - VAN TEST / Juan Test / RT*\n_Previously: Sunday, December 13, 2026 · 12:00 PM – 4:00 PM_\nNow: Sunday, December 13, 2026 · 6:00 PM – 10:00 PM\nChanged by: Lea Test\n\nBooked by: Lea Test\n\n' + NOTE,
    'Move v56: the description again under the change - Booked by and the note as it is now, its lines kept', m2);
  m2 = await mv({ studio_m: true, gdesc: 'Booked by: Lea Test' });
  ok(/Changed by: Lea Test\n\nBooked by: Lea Test$/.test(m2), 'no note -> Booked by only', m2);
  m2 = await mv({ studio_m: true, description: LINE + '\nSType: Van Recording\n\nNotes:\n' + NOTE });
  ok(/Changed by: Lea Test\n\nBooked by: Lea Test\n\nLocation: Test place\nCall time: 10 AM\n\nContact person: Juan Test$/.test(m2), 'no Studio M description (moved out of the van) -> read from the full description', m2);
  m2 = await mv({});
  ok(/Changed by: Lea Test$/.test(m2), 'nothing to read -> the post as before', m2);
  const cn = ((await run(CX, 'Studio M Notice', [], { 'Check Ownership': [{ json: { title: 'STUDIO M - VAN TEST / Juan Test / RT', start: '2026-12-13', end: '2026-12-14' } }],
    'When Executed by Another Workflow': [{ json: { requester_name: 'Lea Test' } }] }))[0] || {}).json;
  ok(cn && cn.blocks[0].text.text === '❌ *Studio M booking cancelled*\n' + TAGS + '\n*STUDIO M - VAN TEST / Juan Test / RT*\nSunday, December 13, 2026 · All day\nCancelled by: Lea Test',
    'Cancel: the cancelled post, tagged; "Cancelled by: NAME" (v41)', cn && cn.blocks[0].text.text);

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
