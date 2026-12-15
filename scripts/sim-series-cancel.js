#!/usr/bin/env node
// PENDING 118 (15 Dec): cancel a whole repeating booking - Book Series v15's series id and last date on every date, Book
// Session v143 writing them in the event's private properties, Cancel v44's quiet / series_more, Slack Interactions v116's
// "🔁 Repeats until …" and Cancel series (List Series -> every later date quietly, then the date tapped with the notices),
// main v313's typed My bookings, Move v64 keeping a changed date in its series.
//   node scripts/sim-series-cancel.js [book-series] [book-session] [cancel] [si] [main] [move]
// Every name, email, Slack id and event id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const A = process.argv.slice(2);
const BS = L(A[0], 'workflows/book-series-v15.json'), BK = L(A[1], 'workflows/book-session-v143.json'), CN = L(A[2], 'workflows/cancel-booking-v44.json'),
  SI = L(A[3], 'workflows/slack-interactions-v116.json'), MAIN = L(A[4], 'workflows/project-jessie-v313.json'), MV = L(A[5], 'workflows/move-booking-v64.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const nd = (w, n) => { const x = w.nodes.find(y => y.name === n); if (!x) throw new Error('no node ' + n); return x; };
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const $f = outs => n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); };
const run = async (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + nd(w, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} }, $f(outs), wrap(input));
const expr = (s, outs) => new Function('$', 'return (' + String(s).replace(/^=\{\{\s*/, '').replace(/\s*\}\}\s*$/, '') + ');')($f(outs));
const CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', ROOM4 = 'c_188e94dapvbp8jvrjmuga6qbof826@resource.calendar.google.com';
const ME = { Name: 'Series Person', Initials: 'SP', 'Slack User ID': 'USER001', Email: 'series@example.com', Department: ['Localization'] };
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: [], sessionTypes: [], bookers: [{ id: 'r1', fields: ME }] }) } }];
const SID = 'smj1abc2xyz9';
const ev = (id, day, o) => Object.assign({ id, status: 'confirmed', summary: 'NET-SHOW / SP', start: { dateTime: day + 'T10:00:00+08:00' }, end: { dateTime: day + 'T12:00:00+08:00' },
  organizer: { email: CAL, self: true }, description: 'Engineer: Series Person | Booked by: Series Person | ref: USER001 | Type: Localization\nSType: Localization Recording',
  location: 'KDC Plaza-Top Level-Studio 4 (6)', attendees: [{ email: ROOM4, resource: true, responseStatus: 'accepted' }] }, o || {});
const tag = (last) => ({ extendedProperties: { private: { jseries: SID, jslast: last } } });

(async () => {
  console.log('Book Series v15 - Expand Dates');
  const req = { summary: 'NET-SHOW / SP', rooms: 'Studio 4', frequency: 'weekly', start_date: '2026-12-16', count: 4, time_start: '10:00', time_end: '12:00', confirmed: true };
  const items = (await run(BS, 'Expand Dates', [], { 'When Executed by Another Workflow': [{ json: req }] })).map(i => i.json);
  ok(items.length === 4 && items.every(j => /^[a-z0-9]{6,24}$/.test(j.series_id) && j.series_id === items[0].series_id), 'every date of a booked series carries the same series id', items.map(j => j.series_id));
  ok(items.every(j => j.series_last === '2027-01-06'), 'and the series\' last date (2027-01-06)', items.map(j => j.series_last));
  const items2 = (await run(BS, 'Expand Dates', [], { 'When Executed by Another Workflow': [{ json: req }] })).map(i => i.json);
  ok(items2[0].series_id !== items[0].series_id, 'a second series gets another id');
  const prep = (await run(BS, 'Expand Dates', [], { 'When Executed by Another Workflow': [{ json: Object.assign({}, req, { mode: 'prepare' }) }] })).map(i => i.json);
  ok(prep.length && prep.every(j => j.series_id === '' && j.series_last === ''), 'prepare mode books nothing, so carries no id');
  const given = (await run(BS, 'Expand Dates', [], { 'When Executed by Another Workflow': [{ json: Object.assign({}, req, { dates: '2026-12-16,2026-12-30,2026-12-23', all_day: true }) }] })).map(i => i.json);
  ok(given.every(j => j.series_last === '2026-12-30' && j.series_id === given[0].series_id), 'the dates approved on the review screen (unsorted, all day): the last of them', given.map(j => j.series_last));

  console.log('\nBook Session v143 - a series date through the HTTP create, the id in the private properties');
  const trig = names => ({ rooms: 'Studio 4', session_type: 'Localization Recording', start_iso: '2026-12-16T10:00:00+08:00', end_iso: '2026-12-16T12:00:00+08:00', ...names });
  const sm = nd(BK, 'Studio M?').parameters.conditions.conditions[0].leftValue;
  ok(expr(sm, { 'When Executed by Another Workflow': [{ json: trig({ series_id: SID }) }] }) === true, 'Studio M?: a series date goes to the HTTP create');
  ok(expr(sm, { 'When Executed by Another Workflow': [{ json: trig({}) }] }) === false && expr(sm, { 'When Executed by Another Workflow': [{ json: trig({ series_id: 'BAD ID!' }) }] }) === false,
    'a single booking (or a malformed id) still goes to Create Event, as before');
  ok(nd(BK, 'When Executed by Another Workflow').parameters.workflowInputs.values.some(v => v.name === 'series_id') && nd(BK, 'When Executed by Another Workflow').parameters.workflowInputs.values.some(v => v.name === 'series_last'), 'series_id / series_last are inputs (else n8n drops them)');
  const CC = { final_description: 'Engineer: Series Person | Booked by: Series Person | ref: USER001 | Type: Localization', final_summary: 'NET-SHOW / SP', final_color: '9', final_notes: 'Bring the script' };
  const body = async t => (await run(BK, 'Studio M Event', [], { 'When Executed by Another Workflow': [{ json: t }], 'Check Conflicts': [{ json: CC }], 'All Bookers': [] }))[0].json;
  const b1 = await body(trig({ series_id: SID, series_last: '2027-01-06' }));
  ok(b1.body.extendedProperties && b1.body.extendedProperties.private.jseries === SID && b1.body.extendedProperties.private.jslast === '2027-01-06', 'the event carries jseries + jslast', b1.body.extendedProperties);
  ok(b1.body.description === CC.final_description + '\nSType: Localization Recording\n\nNotes:\nBring the script' && !b1.body.extendedProperties.private.jline, 'the description is what Create Event writes - nothing a person reads changes', b1.body.description);
  ok(b1.body.attendees.map(a => a.email).join() === ROOM4 && b1.body.start.dateTime === '2026-12-16T10:00:00+08:00' && b1.body.colorId === '9' && b1.body.summary === 'NET-SHOW / SP', 'room, time, colour and title as Create Event', b1.body);
  const bm = await body(Object.assign(trig({ series_id: SID, series_last: '2027-01-06' }), { rooms: 'Studio M', session_type: 'Van Recording' }));
  ok(bm.body.extendedProperties.private.jline && bm.body.extendedProperties.private.jseries === SID, 'a Studio M series date: its hidden line and the series id together', bm.body.extendedProperties);
  const b0 = await body(Object.assign(trig({}), { meet: 'true' }));
  ok(!b0.body.extendedProperties, 'a single booking with a Meet: no private properties, as before');

  console.log('\nCancel v44 - quiet dates, and the notices of the date tapped');
  const T = q => ({ 'When Executed by Another Workflow': [{ json: q }], 'Check Ownership': [{ json: { notify: true, studio_m: true } }] });
  const ny = nd(CN, 'Notify?').parameters.conditions.conditions[0].leftValue, sy = nd(CN, 'Studio M?').parameters.conditions.conditions[0].leftValue, su = nd(CN, 'Delete Event').parameters.options.sendUpdates;
  ok(expr(ny, T({ quiet: true })) === false && expr(sy, T({ quiet: true })) === false && expr(su, T({ quiet: true })) === 'none', 'a quiet date: no Slack notice, no #studio-m post, no Google email');
  ok(expr(ny, T({})) === true && expr(sy, T({ quiet: 'false' })) === true && expr(su, T({})) === 'all', 'otherwise exactly as before');
  ok(expr(ny, { 'When Executed by Another Workflow': [{ json: {} }], 'Check Ownership': [{ json: { notify: false } }] }) === false, 'nobody to tell: still no notice');
  const br = async more => (await run(CN, 'Build Recipients', [], { 'When Executed by Another Workflow': [{ json: { requester: 'UCOORD1', requester_name: 'Coord Person', booking_date: '2026-12-16', series_more: more } }],
    'Check Ownership': [{ json: { title: 'NET-SHOW / SP', start: '2026-12-16T10:00:00+08:00', end: '2026-12-16T12:00:00+08:00', room: 'Studio 4', bookerRef: 'USER001', bookerName: 'Series Person', team: ['UENG001'] } }],
    'Lookup Engineer': [{ json: {} }] })).map(i => i.json);
  const n1 = await br('3 later dates (Wed, Dec 23 – Wed, Jan 6)');
  ok(n1.length === 2 && n1.every(o => /\*Room:\* Studio 4\n\*Also cancelled:\* 3 later dates \(Wed, Dec 23 – Wed, Jan 6\)/.test(o.blocks[0].text.text)), 'the booker and the engineer: one notice each, "Also cancelled: 3 later dates (…)"', n1.map(o => o.blocks[0].text.text));
  const n0 = await br('');
  ok(n0.length === 2 && n0.every(o => !/Also cancelled/.test(o.blocks[0].text.text)), 'a single cancel: the card as before');
  const smn = async more => (await run(CN, 'Studio M Notice', [], { 'When Executed by Another Workflow': [{ json: { requester_name: 'Coord Person', series_more: more } }],
    'Check Ownership': [{ json: { title: 'VAN - SHOOT / SP', start: '2026-12-16T08:00:00+08:00', end: '2026-12-16T17:00:00+08:00' } }] }))[0].json.blocks[0].text.text;
  ok(/\nAlso cancelled: 2 later dates \(Wed, Dec 23 – Wed, Dec 30\)\nCancelled by: Coord Person$/.test(await smn('2 later dates (Wed, Dec 23 – Wed, Dec 30)')) && !/Also/.test(await smn('')), '#studio-m: one post, with the later dates', await smn('2 later dates (Wed, Dec 23 – Wed, Dec 30)'));

  console.log('\nSlack Interactions v116 / main v313 - My bookings');
  const E1 = ev('e1', '2026-12-16', tag('2027-01-06')), E2 = ev('e2', '2026-12-23', tag('2027-01-06')), ELAST = ev('e4', '2027-01-06', tag('2027-01-06')), SOLO = ev('solo', '2026-12-17');
  const W = { user: 'USER001', start: '2026-12-14', end: '2026-12-21', channel: 'D1' };
  const si = (await run(SI, 'Render My Bookings', [{ json: { items: [E1, SOLO] } }], { 'My Window': [{ json: W }], 'Read Cache 4': cache }))[0].json.blocks;
  const mn = (await run(MAIN, 'Mine Reply', [{ json: { items: [E1, SOLO] } }], { 'Mine Check': [{ json: { mineCheck: Object.assign({ week: true }, W) } }],
    'Get Booker': [{ json: { id: 'rec0', fields: ME } }], 'All Bookers': [{ json: { fields: ME } }] }))[0].json.blocks;
  for (const [lbl, bl] of [['button', si], ['typed', mn]]) {
    const sec = id => bl.find(b => b.block_id === 'bk_' + id).text.text, act = id => bl.find(b => b.block_id === 'bka_' + id).elements;
    ok(/^\*NET-SHOW \/ SP\*\nWed, Dec 16 · 10:00 AM – 12:00 PM · Studio 4 • 🔁 Repeats until Wed, Jan 6$/.test(sec('e1')), lbl + ': "🔁 Repeats until Wed, Jan 6" on the date line', sec('e1'));
    ok(act('e1').map(e => e.action_id).join() === 'bk_change,bk_cancel,bk_cancel_s' && act('e1')[2].text.text === 'Cancel series', lbl + ': Change / Cancel / Cancel series', act('e1').map(e => e.action_id));
    const cf = act('e1')[2].confirm;
    ok(cf.title.text === 'Cancel the series?' && cf.text.text === '*NET-SHOW / SP*\nThis date (Wed, Dec 16) and every later date, until Wed, Jan 6. Earlier dates stay.' && cf.confirm.text === 'Cancel all later dates' && cf.deny.text === 'Keep them', lbl + ': Slack\'s pop-up says which dates', cf);
    const v = JSON.parse(act('e1')[2].value);
    ok(v.id === 'e1' && v.sr === SID && v.sl === '2027-01-06' && JSON.parse(act('e1')[1].value).sr === SID, lbl + ': the button carries the series id and last date', v);
    ok(!/🔁/.test(sec('solo')) && act('solo').length === 2, lbl + ': a single booking - as before');
  }
  ok(si.find(b => b.block_id === 'bk_e1').text.text === mn.find(b => b.block_id === 'bk_e1').text.text, 'typed and button: the same line');
  const sl = (await run(SI, 'Render My Bookings', [{ json: { items: [ELAST] } }], { 'My Window': [{ json: Object.assign({}, W, { start: '2027-01-04', end: '2027-01-11' }) }], 'Read Cache 4': cache }))[0].json.blocks;
  ok(/• 🔁 Last date of the series$/.test(sl.find(b => b.block_id === 'bk_e4').text.text) && sl.find(b => b.block_id === 'bka_e4').elements.length === 2, 'the last date: "Last date of the series", no Cancel series (Cancel does it)');
  const old = ev('old', '2026-12-16', { extendedProperties: { private: { jseries: 'NOT VALID' } } });
  const so = (await run(SI, 'Render My Bookings', [{ json: { items: [old] } }], { 'My Window': [{ json: W }], 'Read Cache 4': cache }))[0].json.blocks;
  ok(!/🔁/.test(so.find(b => b.block_id === 'bk_old').text.text) && so.find(b => b.block_id === 'bka_old').elements.length === 2, 'a bad tag (or none - series booked before) stays date by date');

  console.log('\nSlack Interactions v116 - Cancel series');
  const val = JSON.parse(si.find(b => b.block_id === 'bka_e1').elements[2].value);
  const pay = aid => ({ type: 'block_actions', user: { id: 'USER001' }, container: { channel_id: 'D1', message_ts: '9.9' }, actions: [{ action_id: aid, value: JSON.stringify(val) }] });
  const sig = async aid => (await run(SI, 'Check Signature', [{ json: { computed: 'abc' } }], { 'Read Request': [{ json: { sig: 'v0=abc', ts: String(Math.floor(Date.now() / 1000)), payload: pay(aid) } }] }))[0].json.route;
  ok(await sig('bk_cancel_s') === 9 && await sig('bk_cancel') === 9, 'Cancel series takes Cancel\'s route (9)');
  const RR = aid => ({ 'Read Request': [{ json: { payload: pay(aid) } }] });
  const ifx = nd(SI, 'Series Cancel?').parameters.conditions.conditions[0].leftValue;
  ok(expr(ifx, RR('bk_cancel_s')) === true && expr(ifx, RR('bk_cancel')) === false, 'Series Cancel?: only the Cancel series button');
  const q = (await run(SI, 'Series Query', [], RR('bk_cancel_s')))[0].json.url;
  ok(q.includes('privateExtendedProperty=' + encodeURIComponent('jseries=' + SID)) && q.includes('timeMin=' + encodeURIComponent('2026-12-16T00:00:00+08:00')) && q.includes('timeMax=' + encodeURIComponent('2027-01-08T00:00:00+08:00')) && q.includes('maxResults=250'), 'List Series reads the series by its id, from the date tapped to two days past its last date', q);
  const mk = (await run(SI, 'Mark Cancelling', [{ json: { messages: [{ ts: '9.9', text: 'x', blocks: si }] } }], RR('bk_cancel_s')))[0].json.blocks;
  ok(mk.find(b => b.block_id === 'bkw_e1').elements[0].text === '⏳ Cancelling this date and the later ones…' && !mk.some(b => b.block_id === 'bka_e1'), '"⏳ Cancelling this date and the later ones…"');
  const E3 = ev('e3', '2026-12-30', tag('2027-01-06')), OTHER = ev('x9', '2026-12-30', { extendedProperties: { private: { jseries: 'sother999' } } }), GONE = ev('e5', '2026-12-31', Object.assign({ status: 'cancelled' }, tag('2027-01-06')));
  const tcOuts = (list, aid) => Object.assign(RR(aid || 'bk_cancel_s'), { 'Check Signature': [{ json: { user: 'USER001' } }], 'Read Cache 5': cache, 'List Series': [{ json: list }] });
  const tc = (await run(SI, 'To Cancel', [], tcOuts({ items: [E1, E3, OTHER, ELAST, E2, GONE] }))).map(i => i.json);
  ok(tc.map(t => t.event_id).join() === 'e2,e3,e4,e1', 'the later dates in order (not another series, not a cancelled one), then the date tapped last', tc.map(t => t.event_id));
  ok(tc.slice(0, 3).every(t => t.quiet === true && t.confirmed === true && t.series === true) && tc[3].quiet === false, 'the later dates quiet; the tapped one tells people');
  ok(tc[3].series_more === '3 later dates (Wed, Dec 23 – Wed, Jan 6)' && tc[1].booking_date === '2026-12-30' && tc[1].booking_time === '10:00' && tc[1].title === 'NET-SHOW / SP' && tc[0].requester === 'USER001', 'each with its own date, time and title; the last says "3 later dates (…)"', tc);
  const t1 = (await run(SI, 'To Cancel', [], tcOuts({ items: [] }, 'bk_cancel'))).map(i => i.json);
  ok(t1.length === 1 && t1[0].event_id === 'e1' && t1[0].quiet === undefined && t1[0].series === undefined, 'a plain Cancel: one item, as v115');
  for (const [bad, lbl] of [[{ error: { message: '403' } }, 'the read failed'], [{ items: [E2], nextPageToken: 'p2' }, 'more than one page'], [null, 'List Series did not run']]) {
    const o = bad === null ? Object.assign(RR('bk_cancel_s'), { 'Check Signature': [{ json: { user: 'USER001' } }], 'Read Cache 5': cache }) : tcOuts(bad);
    const t = (await run(SI, 'To Cancel', [], o)).map(i => i.json);
    ok(t.length === 1 && t[0].confirmed === false && t[0].event_id === '' && t[0].series_fail === true, lbl + ': nothing cancelled (one refusing call)', t);
  }
  const only = (await run(SI, 'To Cancel', [], tcOuts({ items: [E1] }))).map(i => i.json);
  ok(only.length === 1 && only[0].event_id === 'e1' && only[0].series_more === '' && only[0].quiet === false, 'no later dates left: just the date tapped');

  // After Cancel: the message is the My bookings list with e1 and e2 (the week shows two dates of the series) + the single booking
  const two = (await run(SI, 'Render My Bookings', [{ json: { items: [E1, E2, SOLO] } }], { 'My Window': [{ json: Object.assign({}, W, { end: '2026-12-28' }) }], 'Read Cache 4': cache }))[0].json.blocks;
  const ac = async (res, list) => (await run(SI, 'After Cancel', [{ json: { ok: true, messages: [{ ts: '9.9', text: 'Your bookings', blocks: two }] } }],
    Object.assign(RR('bk_cancel_s'), { 'To Cancel': list.map(j => ({ json: j })), 'Cancel': res.map(j => ({ json: j })) })))[0].json;
  const okR = { status: 'CANCELLED' };
  let a = await ac([okR, okR, okR, okR], tc);
  const tx = id => (a.blocks.find(b => b.block_id === 'bk_' + id) || { text: {} }).text.text;
  ok(a.ok === true && /^❌ \*Cancelled\.\*/.test(tx('e1')) && /\n_Also cancelled: 3 later dates \(Wed, Dec 23 – Wed, Jan 6\)\._$/.test(tx('e1')), 'all cancelled: the tapped row says Cancelled + "Also cancelled: 3 later dates (…)"', tx('e1'));
  ok(!a.blocks.some(b => /e2$/.test(b.block_id || '')) && a.blocks.some(b => b.block_id === 'bka_solo') && !a.blocks.some(b => b.block_id === 'bka_e1'), 'the later date shown in the same list goes; other bookings stay', a.blocks.map(b => b.block_id));
  a = await ac([okR, { status: 'REJECTED', reason: 'NOT_YOURS' }, okR, okR], tc);
  ok(a.ok === true && /Also cancelled: 2 later dates/.test(tx('e1')) && a.blocks.some(b => b.block_id === 'bkw_e1' && /Not cancelled: Wed, Dec 30\. Check \*My bookings\*\./.test(b.elements[0].text)), 'one later date refused: named under the row', a.blocks.filter(b => /^bkw_/.test(b.block_id || '')));
  a = await ac([okR, okR, okR, { status: 'REJECTED', reason: 'NOT_ON_CALENDAR' }], tc);
  ok(a.ok === false && a.blocks.some(b => b.block_id === 'bkw_e1' && /This date wasn’t cancelled: it isn’t on the calendar any more\. 3 later dates were cancelled\./.test(b.elements[0].text)), 'the tapped date refused, the later ones done: both said');
  a = await ac([{ status: 'REJECTED', reason: 'NOT_CONFIRMED' }], [{ event_id: '', confirmed: false, series: true, series_fail: true }]);
  ok(a.ok === false && a.blocks.some(b => b.block_id === 'bkw_e1' && /The series couldn’t be read, so nothing was cancelled/.test(b.elements[0].text)) && a.blocks.some(b => b.block_id === 'bk_e2'), 'the series not read: nothing cancelled, said, every row kept');
  const a1 = (await run(SI, 'After Cancel', [{ json: { ok: true, messages: [{ ts: '9.9', text: 'Your bookings', blocks: two }] } }],
    Object.assign(RR('bk_cancel'), { 'To Cancel': [{ json: t1[0] }], 'Cancel': [{ json: okR }] })))[0].json;
  ok(a1.ok && /^❌ \*Cancelled\.\*/.test(a1.blocks.find(b => b.block_id === 'bk_e1').text.text) && !/Also/.test(a1.blocks.find(b => b.block_id === 'bk_e1').text.text) && a1.blocks.some(b => b.block_id === 'bk_e2'), 'a plain Cancel on a series date: only that date, as before');

  const tsOuts = list => ({ 'Check Signature': [{ json: { route: 9 } }], 'Read Request': [{ json: { receivedAt: Date.now() - 20000 } }], 'After Cancel': [{ json: { ok: true } }], 'To Cancel': list.map(j => ({ json: j })) });
  const tsS = (await run(SI, 'Timing Sample', [], tsOuts(tc)))[0].json, ts1 = (await run(SI, 'Timing Sample', [], tsOuts([t1[0]])))[0].json;
  ok(tsS.scenario === 'cancel-series' && tsS.n === 4 && tsS.per > 4 && tsS.per < 6 && ts1.scenario === 'cancel' && ts1.n === 1, 'timed: a series per date ("cancel-series"), a single cancel as before', [tsS, ts1]);

  console.log('\nMove v64 - a changed date stays in its series');
  const LIK = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com';
  const MREQ = { event_id: 'evm1', booking_date: '2026-12-16', title: 'NET-SHOW / SP', new_start_iso: '2026-12-16T14:00:00+08:00', new_end_iso: '2026-12-16T16:00:00+08:00',
    confirmed: true, requester: 'USER001', authority: 'Standard', department: 'Localization', requester_name: 'Series Person', new_summary: '', new_rooms: '', people: JSON.stringify({ e: {}, i: {} }) };
  const rv = (evx, o) => new Function('$', '$input', nd(MV, 'Resolve Booking').parameters.jsCode)(n => wrap(n === 'When Executed by Another Workflow' ? [{ json: Object.assign({}, MREQ, o) }] : n === 'Find By Title' ? [{ json: { items: [] } }] : []), wrap([{ json: { items: [evx] } }]))[0].json;
  const MEV = ev('evm1', '2026-12-16', Object.assign({ attendees: [{ email: ROOM4, resource: true, responseStatus: 'accepted' }] }, tag('2027-01-06')));
  let m = rv(MEV, {});
  ok(m.verdict === 'CLEAR' && m.gprops && m.gprops.private.jseries === SID && m.gprops.private.jslast === '2027-01-06', 'a series date changed: the new event gets its series id and last date', m.gprops);
  m = rv(MEV, { new_rooms: 'Studio M', new_summary: 'VAN - SHOOT / SP' });
  ok(m.gprops && m.gprops.private.jseries === SID && 'jline' in m.gprops.private, 'into Studio M: the hidden line and the series id together', m.gprops);
  m = rv(ev('evm1', '2026-12-16'), {});
  ok(m.verdict === 'CLEAR' && (m.gprops === null || m.gprops === undefined), 'a single booking: no private properties, as v63', m.gprops);
  const cr = nd(MV, 'Create Replacement').parameters.jsonBody;
  ok(/extendedProperties: \(\$\('Resolve Booking'\)\.first\(\)\.json\.gprops \|\| undefined\)/.test(cr), 'Create Replacement writes gprops (as since v53)');

  console.log('\nWiring');
  const C = SI.connections, o = k => ((C[k] || {}).main || []).map(x => (x || []).map(y => y.node));
  ok(JSON.stringify(o('Read Cache 5')) === '[["Series Cancel?"]]' && JSON.stringify(o('Series Cancel?')) === '[["Series Query"],["To Cancel"]]' && JSON.stringify(o('Series Query')) === '[["List Series"]]' && JSON.stringify(o('List Series')) === '[["To Cancel"]]', 'Read Cache 5 -> Series Cancel? -> Series Query -> List Series -> To Cancel (else To Cancel)');
  const ls = nd(SI, 'List Series');
  ok(ls.onError === 'continueRegularOutput' && ls.alwaysOutputData === true && ls.credentials.googleCalendarOAuth2Api && nd(SI, 'Get Message C2').executeOnce === true, 'List Series never stops the run; the message is read once after every date', { onError: ls.onError });
  ok(nd(CN, 'When Executed by Another Workflow').parameters.workflowInputs.values.filter(v => v.name === 'quiet' || v.name === 'series_more').length === 2, 'Cancel takes quiet and series_more');
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
