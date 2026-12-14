#!/usr/bin/env node
// PENDING 169 / 170 (10 Dec), through the real nodes:
//  169 - Move Booking v52: a change that keeps the rooms at an overlapping time updates the original in place (PATCH, no delete), so
//        the room never sees itself as a clash (Studio F, 8 Dec); a room change, times that do not overlap, an all-day booking or an
//        event another calendar organizes are created then deleted, as in v51.
//  170 - Slack Interactions v104: a cancel is timed in Jessie Timings ("cancel"), from the tap to the Cancelled card, only when it worked.
//   node scripts/sim-in-place-cancel-timing.js [move v52] [move v51] [si v104] [si v103]
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const MV = L(process.argv[2], 'workflows/move-booking-v52.json'), MV0 = L(process.argv[3], 'workflows/imported/move-booking-v51-imported.json');
const SI = L(process.argv[4], 'workflows/slack-interactions-v104.json'), SI0 = L(process.argv[5], 'workflows/imported/slack-interactions-v103-imported.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 500))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const outs = (w, n, i) => (((w.connections[n] || {}).main || [])[i] || []).map(t => t.node);

// Fake data only. Studio F / Studio 2's resource ids are the rooms' (as in the other sims).
const CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com';
const S_F = 'c_188em7d58podeju3i8q6juqlufkls@resource.calendar.google.com';
const ME = { Name: 'Coord Person', Initials: 'CP', Email: 'coord@example.com', 'Slack User ID': 'UCOORD01', Department: ['Music'] };
const ev = (o) => Object.assign({ id: 'h1', summary: 'OUTSIDE PROJ - TEST CLIENT', start: { dateTime: '2026-12-09T13:00:00+08:00' }, end: { dateTime: '2026-12-09T15:00:00+08:00' },
  creator: { email: 'coord@example.com' }, organizer: { email: CAL, self: true }, description: '', location: 'KDC Plaza-Top Level-Studio F (12)',
  attendees: [{ email: S_F, displayName: 'Studio F', resource: true, responseStatus: 'accepted' }, { email: 'guest@example.com', responseStatus: 'accepted' }] }, o || {});
const req = (o) => [{ json: Object.assign({ event_id: 'h1', booking_date: '2026-12-09', title: 'OUTSIDE PROJ - TEST CLIENT', new_start_iso: '2026-12-09T13:30:00+08:00',
  new_end_iso: '2026-12-09T17:30:00+08:00', confirmed: true, requester: 'UCOORD01', authority: 'Standard', department: 'Music', requester_name: 'Coord Person',
  my_emails: 'coord@example.com', new_summary: '', new_details: '' }, o) }];
const rv = (w, o, e) => new Function('$', '$input', node(w, 'Resolve Booking').parameters.jsCode)(n => wrap(n === 'When Executed by Another Workflow' ? req(o) : []), wrap([{ json: { items: [e || ev()] } }]))[0].json;

console.log('PENDING 169 - Move Booking v52: Resolve Booking');
let m = rv(MV, {});
ok(m.verdict === 'CLEAR' && m.in_place === true, 'Studio F 1-3 PM -> 1:30-5:30 PM, same room (the 8 Dec change) -> in place', m);
ok(m.attendees.some(a => a.email === S_F) && m.attendees.some(a => a.email === 'guest@example.com'), 'the room and the guest are both on what is sent', m.attendees);
m = rv(MV0, {});
ok(m.verdict === 'CLEAR' && m.in_place === undefined, 'v51: no in_place (created then deleted)', m.in_place);
m = rv(MV, { new_start_iso: '2026-12-09T16:00:00+08:00', new_end_iso: '2026-12-09T18:00:00+08:00' });
ok(m.verdict === 'CLEAR' && m.in_place === false, 'same room, times that do not overlap -> created then deleted', m.in_place);
m = rv(MV, { new_start_iso: '2026-12-09T15:00:00+08:00', new_end_iso: '2026-12-09T17:00:00+08:00' });
ok(m.in_place === false, 'starting right when the old one ends -> no overlap -> created then deleted', m.in_place);
m = rv(MV, { new_start_iso: '2026-12-09T12:00:00+08:00', new_end_iso: '2026-12-09T14:00:00+08:00' });
ok(m.in_place === true, 'earlier and overlapping, same room -> in place', m.in_place);
m = rv(MV, { new_start_iso: '2026-12-09T13:30:00', new_end_iso: '2026-12-09T17:30:00' });
ok(m.in_place === true, 'times with no offset are read as Manila -> in place', m.in_place);
m = rv(MV, { new_rooms: 'Studio 2' });
ok(m.verdict === 'CLEAR' && m.in_place === false, 'a room change (Studio F -> Studio 2) -> created then deleted', m);
m = rv(MV, {}, ev({ organizer: { email: 'someone@example.com' } }));
ok(m.verdict === 'CLEAR' && m.in_place === false, 'an event another calendar organizes -> created then deleted', m.in_place);
m = rv(MV, {}, ev({ organizer: { email: CAL } }));
ok(m.in_place === true, 'organizer is the KDC Bookings calendar (no self flag) -> in place', m.in_place);
m = rv(MV, {}, ev({ attendees: [{ email: 'guest@example.com' }], location: '' }));
ok(m.in_place === false, 'no room on the event -> created then deleted', m.in_place);
m = rv(MV, { new_start_iso: '2026-12-09T00:00:00+08:00', new_end_iso: '2026-12-10T00:00:00+08:00' }, ev({ start: { date: '2026-12-09' }, end: { date: '2026-12-10' } }));
ok(m.in_place === false, 'an all-day original -> created then deleted', m.in_place);

console.log('PENDING 169 - Move Booking v52: Create Replacement and the wiring');
const CR = node(MV, 'Create Replacement').parameters;
const ex = (s, $json) => s.replace(/^=/, '').replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => String(new Function('$json', '$', 'return (' + e + ');')($json, () => wrap([{ json: { color_id: '' } }]))));
ok(ex(CR.method, { in_place: true }) === 'PATCH' && ex(CR.method, { in_place: false }) === 'POST' && ex(CR.method, {}) === 'POST', 'method: PATCH in place, else POST');
const u1 = ex(CR.url, { in_place: true, original_id: 'h1_20261209T050000Z' }), u0 = ex(CR.url, { in_place: false, original_id: 'h1' });
ok(/\/events\/h1_20261209T050000Z\?sendUpdates=all$/.test(u1), 'in place: PATCH /events/<the original id>?sendUpdates=all', u1);
ok(/\/events\?sendUpdates=all$/.test(u0) && u0 === ex(node(MV0, 'Create Replacement').parameters.url, {}), 'otherwise the URL is v51\'s', u0);
ok(CR.jsonBody === node(MV0, 'Create Replacement').parameters.jsonBody, 'the body is v51\'s (title, description, location, rooms + guests, times, colour)');
ok((outs(MV, 'Create Replacement', 0).join() === 'In Place?' || (outs(MV, 'Create Replacement', 0).join() === 'Booker Back' && outs(MV, 'Pass On', 0).join() === 'In Place?')) && outs(MV, 'Create Replacement', 1).join() === 'Return Rejection', 'Create Replacement -> In Place? (since Move v63 through Booker Back ... Pass On; an error -> Return Rejection, as before)');
ok(outs(MV, 'In Place?', 0).join() === 'Build Log Row' && outs(MV, 'In Place?', 1).join() === 'Delete Original', 'In Place? yes -> Build Log Row (no delete); no -> Delete Original');
ok(JSON.stringify(MV.connections['Delete Original']) === JSON.stringify(MV0.connections['Delete Original']), 'Delete Original wired as before');
const IP = node(MV, 'In Place?').parameters.conditions.conditions[0];
ok(IP.operator.type === 'boolean' && IP.operator.operation === 'true' && /in_place === true/.test(IP.leftValue), 'In Place? tests Resolve Booking\'s in_place === true');
const others = MV.nodes.filter(n => !['Resolve Booking', 'Create Replacement', 'In Place?'].includes(n.name));
ok(others.every(n => JSON.stringify(n) === JSON.stringify(node(MV0, n.name))) && MV.nodes.length === MV0.nodes.length + 1, 'every other node exactly v51\'s');
const rm = new Function('$', node(MV, 'Return Moved').parameters.jsCode)(n => wrap(n === 'Create Replacement' ? [{ json: { id: 'h1', summary: 'OUTSIDE PROJ - TEST CLIENT' } }] : [{ json: rv(MV, {}) }]))[0].json;
ok(rm.status === 'MOVED' && rm.event_id === 'h1', 'Return Moved: MOVED with the same event id', rm);

console.log('PENDING 170 - Slack Interactions v104: cancel timings');
const ts = (w, route, ac) => new Function('$', node(w, 'Timing Sample').parameters.jsCode)(n => {
  if (n === 'Check Signature') return wrap([{ json: { route } }]);
  if (n === 'Read Request') return wrap([{ json: { receivedAt: Date.now() - 4200 } }]);
  if (n === 'After Cancel') { if (ac === undefined) throw new Error('not run'); return wrap([{ json: ac }]); }
  throw new Error('not run: ' + n); });
let t = ts(SI, 9, { ok: true });
ok(t.length === 1 && t[0].json.scenario === 'cancel' && t[0].json.n === 1 && t[0].json.per >= 4 && t[0].json.per < 6, 'a cancel that worked -> a "cancel" sample (~4 s)', t);
ok(ts(SI, 9, { ok: false }).length === 0, 'a cancel that failed -> no sample');
ok(ts(SI, 9, undefined).length === 0, 'After Cancel did not run -> no sample');
ok(ts(SI0, 9, { ok: true }).length === 0, 'v103: no cancel sample');
t = ts(SI, 11); ok(t.length === 1 && t[0].json.scenario === 'change', 'a change is still "change"', t);
const ne = (w, rows, per) => new Function('$', node(w, 'Next Estimate').parameters.jsCode)(n => n === 'Timing Sample' ? wrap([{ json: { scenario: 'cancel', per, n: 1 } }]) : wrap(rows.map(j => ({ json: j }))));
let e = ne(SI, [], 4);
ok(e.length === 1 && e[0].json.scenario === 'cancel' && e[0].json.seconds === 9.7 && e[0].json.dates === 1, 'first cancel: from the 10 s fallback down to 9.7, 1 run', e);
e = ne(SI, [{ scenario: 'cancel', seconds: 5, dates: 7 }], 8);
ok(e[0].json.seconds === 6.4 && e[0].json.dates === 8, 'a slower run moves the estimate up (5 -> 6.4)', e);
e = ne(SI0, [], 4); ok(e[0].json.seconds === 29.1, 'v103 would have used the 30 s default (30 -> 29.1)', e);
ok(outs(SI, 'Update Cancelled', 0).join() === 'Timing Sample,Cancel DM', 'Update Cancelled -> Timing Sample and Cancel DM');
ok(node(SI, 'Timing Sample').position[1] < node(SI, 'Cancel DM').position[1], 'Timing Sample sits above Cancel DM (runs first, the DM not counted)');
const changed = SI.nodes.filter(n => JSON.stringify(n) !== JSON.stringify(node(SI0, n.name))).map(n => n.name).sort().join();
ok(changed === 'Next Estimate,Timing Sample' && SI.nodes.length === SI0.nodes.length, 'only Timing Sample and Next Estimate changed', changed);

console.log('\n' + pass + ' ok, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
