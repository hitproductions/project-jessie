#!/usr/bin/env node
// Booking Log times (1 Dec): Cancel v38 / Move v50's Build Log Row - a cancelled row has its start - end and room, "all day" for an
// all-day booking, never "Invalid Date"; v37 for comparison.   node scripts/sim-log-times.js [cancel v38] [move v50] [cancel v37]
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const CX = L(process.argv[2], 'workflows/cancel-booking-v38.json'), MV = L(process.argv[3], 'workflows/move-booking-v50.json'), CX0 = L(process.argv[4], 'workflows/cancel-booking-v37.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, outs) => new Function('$', '$input', node(w, 'Build Log Row').parameters.jsCode)(n => wrap(outs[n] || []), wrap([]))[0].json;
const cx = (w, co) => run(w, { 'Check Ownership': [{ json: Object.assign({ title: 'M8 - Person', bookerName: 'Book Person', event_id: 'e1' }, co) }], 'When Executed by Another Workflow': [{ json: { booking_date: '2026-12-01', requester_name: 'Book Person' } }] });
let r = cx(CX0, { start: '2026-12-01T00:00:00+08:00', end: '2026-12-02T00:00:00+08:00', room: 'M8' });
ok(/Invalid Date/.test(r.Time) && r['Room(s)'] === '', 'v37: "' + r.Time + '", no room (the 1 Dec row)');
r = cx(CX, { start: '2026-12-01T00:00:00+08:00', end: '2026-12-02T00:00:00+08:00', room: 'M8' });
ok(r.Time === 'all day' && r['Room(s)'] === 'M8', 'v38: an M booth all day -> "all day", room M8', r);
r = cx(CX, { start: '2026-12-21T09:00:00+08:00', end: '2026-12-21T22:00:00+08:00', room: 'Studio 1, Studio A' });
ok(r.Time === '9:00 AM – 10:00 PM' && r['Room(s)'] === 'Studio 1, Studio A', 'v38: a timed booking -> "9:00 AM – 10:00 PM", its rooms', r);
r = cx(CX, { start: '2026-12-01', end: '2026-12-02', room: '' });
ok(r.Time === 'all day', 'v38: a date-only (Google all-day) event -> "all day"', r.Time);
r = cx(CX, { start: '', end: '', room: '' });
ok(r.Time === '' && !/Invalid/.test(JSON.stringify(r)), 'v38: no times -> blank, never "Invalid Date"', r.Time);
const mv = (rb) => run(MV, { 'Resolve Booking': [{ json: Object.assign({ title: 'M8 - Person', bookerName: 'Book Person', location: 'M8' }, rb) }], 'Create Replacement': [{ json: { id: 'n1' } }], 'When Executed by Another Workflow': [{ json: { requester_name: 'Book Person' } }] });
r = mv({ new_start: '2026-12-03T00:00:00+08:00', new_end: '2026-12-04T00:00:00+08:00' });
ok(r.Time === 'all day' && r.Date === '2026-12-03', 'Move v50: an all-day booking moved -> "all day" (was "12:00 AM – 12:00 AM")', r);
r = mv({ new_start: '2026-12-03T14:00:00+08:00', new_end: '2026-12-03T16:00:00+08:00' });
ok(r.Time === '2:00 PM – 4:00 PM', 'Move v50: a timed move as before', r.Time);
console.log('\n' + pass + ' ok, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
