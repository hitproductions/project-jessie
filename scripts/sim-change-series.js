#!/usr/bin/env node
// PENDING 118 (15 Dec): change a whole repeating booking - this date and every later date. Slack Interactions v117's "Which
// dates?" on the Change form, Read Change (a series keeps its dates), the series path (Series Change? -> List Series C -> Later
// Moves -> Check Later -> Later Plan -> Move Later -> Later Done -> Move), the Changed card's "Also changed", Fix Message;
// Move v65's quiet / series_more and no room request for a quiet date.
//   node scripts/sim-change-series.js [si] [move] [move-before]
// Every name, email, Slack id and event id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const A = process.argv.slice(2);
const SI = L(A[0], 'workflows/slack-interactions-v117.json'), MV = L(A[1], 'workflows/move-booking-v65.json'), MV0 = L(A[2], 'workflows/move-booking-v64.json');
const FX = require('./sim-fixture-rooms.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const nd = (w, n) => { const x = w.nodes.find(y => y.name === n); if (!x) throw new Error('no node ' + n); return x; };
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const $f = outs => n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); };
const run = async (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + nd(w, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} }, $f(outs), wrap(input));
const j1 = async (...a) => ((await run(...a))[0] || {}).json;
const all = async (...a) => (await run(...a)).map(i => i.json);
const expr = (s, outs, json) => new Function('$', '$json', 'return (' + String(s).replace(/^=\{\{\s*/, '').replace(/\s*\}\}\s*$/, '') + ');')($f(outs), json || {});
const tmpl = (s, outs, json) => String(s).replace(/^=/, '').replace(/\{\{([\s\S]*?)\}\}/g, (m, e) => new Function('$', '$json', 'return (' + e + ');')($f(outs), json || {}));
const CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com';
const ME = { Name: 'Series Person', Initials: 'SP', 'Slack User ID': 'USER001', Email: 'series@example.com', Department: ['Localization'] };
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: FX.rooms, sessionTypes: FX.sessionTypes, bookers: FX.bookers.concat([{ id: 'rme', fields: ME }]) }) } }];
const SID = 'smj1abc2xyz9';
const ev = (id, day, o) => Object.assign({ id, status: 'confirmed', summary: 'NET-SHOW / SP', start: { dateTime: day + 'T10:00:00+08:00' }, end: { dateTime: day + 'T12:00:00+08:00' },
  organizer: { email: CAL, self: true }, description: 'Booked by: Series Person | ref: USER001', extendedProperties: { private: { jseries: SID, jslast: '2026-12-30' } } }, o || {});
const BK = { id: 'e1', d: '2026-12-16', s: '10:00', e: '12:00', r: 'Studio 4', t: 'NET-SHOW / SP', st: 'Localization Recording', sr: SID, sl: '2026-12-30' };

function stateOf(view, change) {   // the state Slack sends back: every input as drawn, with changes on top
  const values = {};
  for (const b of view.blocks || []) {
    if (b.type !== 'input' || !b.element) continue; const e = b.element, a = e.action_id, x = {};
    if (e.type === 'plain_text_input') x.value = e.initial_value != null ? e.initial_value : null;
    else if (e.type === 'datepicker') x.selected_date = e.initial_date || null;
    else if (e.type === 'static_select' || e.type === 'radio_buttons') x.selected_option = e.initial_option || null;
    else if (e.type === 'multi_static_select' || e.type === 'checkboxes') x.selected_options = e.initial_options || [];
    else continue;
    values[b.block_id] = { [a]: x };
  }
  for (const k of Object.keys(change || {})) { const [bl, a, f] = k.split('.'); values[bl] = values[bl] || {}; values[bl][a] = Object.assign({}, values[bl][a] || {}, { [f]: change[k] }); }
  return values;
}
const opt = v => ({ text: { type: 'plain_text', text: v }, value: v });
const BTN = { 'Check Signature': [{ json: { triggerId: 'T1', user: 'USER001' } }], 'Read Cache 6': cache };
const open = async b => (await j1(SI, 'Build Change', [], Object.assign({}, BTN, { 'Read Request': [{ json: { payload: { actions: [{ action_id: 'bk_change', value: JSON.stringify(b) }], container: { channel_id: 'D1', message_ts: '111.1' } } } }] }))).view;
const submit = async (vw, change) => { const st = stateOf(vw, change), eb = vw.blocks.find(b => b.block_id === 'det_engineer');   // the engineer picked, as a person would
  if (eb && !(st.det_engineer && ((st.det_engineer.det_engineer_pick || {}).selected_options || []).length)) { const e = eb.element, o0 = (e.options || ((e.option_groups || [])[0] || {}).options || [])[0];
    st.det_engineer = { det_engineer_pick: e.type === 'static_select' ? { selected_option: o0 } : { selected_options: [o0] } }; }
  return j1(SI, 'Read Change', [], { 'Check Signature': [{ json: { user: 'USER001' } }], 'Read Cache 10': cache, 'Timings 10': [],
    'Read Request': [{ json: { payload: { view: { id: 'V1', private_metadata: vw.private_metadata, state: { values: st } } } } }] }); };

(async () => {
  console.log('Slack Interactions v117 - the Change form asks which dates');
  const vw = await open(BK);
  const sc = vw.blocks.find(b => b.block_id === 'chg_scope');
  ok(sc && sc.element.type === 'radio_buttons' && sc.element.options.length === 2 && sc.element.initial_option.value === 'one', 'a series date with later dates: "Which dates?" - Just this date (picked) / This date and every later date', sc);
  ok(sc && sc.element.options[0].text.text === 'Just this date (Wed, Dec 16)' && sc.element.options[1].text.text === 'This date and every later date (until Wed, Dec 30)', 'the dates named', sc && sc.element.options.map(o => o.text.text));
  ok(vw.blocks.findIndex(b => b.block_id === 'chg_scope') < vw.blocks.findIndex(b => b.block_id === 'date'), 'above the Date');
  ok(!(await open(Object.assign({}, BK, { d: '2026-12-30' }))).blocks.some(b => b.block_id === 'chg_scope'), 'the last date of a series: no question');
  const plain = Object.assign({}, BK); delete plain.sr; delete plain.sl;
  ok(!(await open(plain)).blocks.some(b => /^chg_scope/.test(b.block_id || '')), 'a single booking (or a series booked before the tag): the form as before');
  ok(!(await open(Object.assign({}, BK, { sr: 'BAD ID!' }))).blocks.some(b => b.block_id === 'chg_scope'), 'a malformed id: no question');
  const six = SI.nodes.filter(n => /block_id: 'chg_scope', label: pt\('Which dates\?'\)/.test(n.parameters.jsCode || ''));
  ok(six.length === 7 && ['Build Change', 'Read Change', 'To Move', 'After Move', 'Note Toggle', 'Build Change C', 'Later Plan'].every(k => six.some(n => n.name === k)), 'every copy of the form (7, Later Plan\'s form back too) draws it - a redraw keeps it', six.map(n => n.name));

  console.log('\nRead Change - a series keeps its dates');
  let r = await submit(vw, { 'start.start_pick.selected_option': opt('14:00'), 'end.end_pick.selected_option': opt('16:00'), 'chg_scope.chg_scope_pick.selected_option': opt('later') });
  ok(r.valid && r.series === true && r.meta.scope === 'later', 'later dates + a new time: valid, a series change', { valid: r.valid, series: r.series, answer: r.answer && r.answer.errors });
  ok(/Changing this date and the later ones/.test(JSON.stringify(r.answer.view)), 'the working screen says so');
  r = await submit(vw, { 'date.date_pick.selected_date': '2026-12-17', 'chg_scope.chg_scope_pick.selected_option': opt('later') });
  ok(!r.valid && /keeps its date/.test(r.answer.errors.date), 'later dates + a new date: refused on the form ("pick Just this date")', r.answer);
  r = await submit(vw, { 'date.date_pick.selected_date': '2026-12-17' });
  ok(r.valid && r.series === false && r.meta.scope === 'one', 'Just this date + a new date: a single change, as before');
  const r0 = await submit(await open(plain), { 'start.start_pick.selected_option': opt('14:00'), 'end.end_pick.selected_option': opt('16:00') });
  ok(r0.valid && r0.series === false, 'a single booking: as before');

  console.log('\nTo Move -> Series Change?');
  const RC = await submit(vw, { 'start.start_pick.selected_option': opt('14:00'), 'end.end_pick.selected_option': opt('16:00'), 'chg_scope.chg_scope_pick.selected_option': opt('later') });
  const CTX = { 'Read Change': [{ json: RC }], 'Read Cache 7': cache, 'Check Signature': [{ json: { user: 'USER001' } }], 'Client Names': [{ json: {} }] };
  let TM = null; try { TM = await j1(SI, 'To Move', [], CTX); } catch (e) { TM = { err: e.message }; }
  ok(TM && TM.go === true && TM.series === true && TM.new_start_iso === '2026-12-16T14:00:00+08:00' && TM.event_id === 'e1', 'To Move: the date tapped, series on it', TM);
  const scx = nd(SI, 'Series Change?').parameters.conditions.conditions[0].leftValue;
  ok(expr(scx, {}, TM) === true && expr(scx, {}, Object.assign({}, TM, { series: false })) === false && expr(scx, {}, { go: false, series: true }) === false, 'Series Change?: only a series change that can go ahead');
  const gm = nd(SI, 'Go Move?').parameters.conditions.conditions[0].leftValue;
  ok(expr(gm, {}, { go: true }) === true && expr(gm, {}, { go: false }) === false, 'Go Move? reads the item it is given (To Move\'s, or the series path\'s)');
  const q = await j1(SI, 'Series Query C', [], { 'Read Change': [{ json: RC }] });
  ok(q.url.includes(encodeURIComponent(CAL)) && q.url.includes('privateExtendedProperty=' + encodeURIComponent('jseries=' + SID)) && q.url.includes('timeMin=' + encodeURIComponent('2026-12-16T00:00:00+08:00'))
    && q.url.includes('timeMax=' + encodeURIComponent('2027-01-01T00:00:00+08:00')) && q.url.includes('singleEvents=true') && q.url.includes('maxResults=250'), 'Series Query C: the series by its id, the tapped date to its last date', q.url);

  console.log('\nLater Moves - every date, check only');
  const LIST = { items: [ev('e0', '2026-12-09'), ev('e1', '2026-12-16'), ev('e3', '2026-12-30'), ev('e2', '2026-12-23'), ev('x9', '2026-12-23', { extendedProperties: { private: { jseries: 'otherid1' } } }), ev('e4', '2026-12-25', { status: 'cancelled' })] };
  const LM = await all(SI, 'Later Moves', [], Object.assign({}, CTX, { 'To Move': [{ json: TM }], 'List Series C': [{ json: LIST }] }));
  ok(LM.length === 3 && LM[0]._tap && LM[0].event_id === 'e1' && LM.slice(1).map(x => x.event_id).join() === 'e2,e3', 'the date tapped first, then the later dates in order (not earlier dates, another series or a cancelled one)', LM.map(x => x.event_id));
  ok(LM.every(x => x.confirmed === false && x.quiet === true && x.request_ok === false), 'every one check only (confirmed: false), quiet, never a room request');
  ok(LM[1].new_start_iso === '2026-12-23T14:00:00+08:00' && LM[1].new_end_iso === '2026-12-23T16:00:00+08:00' && LM[1].booking_date === '2026-12-23' && LM[1].booking_time === '10:00', 'a later date: its own date at the new time', LM[1]);
  ok(LM.every(x => x.new_rooms === '') , 'the room not changed -> no room sent (each keeps its own)');
  const RCr = await submit(vw, { 'room.room_pick.selected_option': opt('Studio 7'), 'chg_scope.chg_scope_pick.selected_option': opt('later') });
  const TMr = await j1(SI, 'To Move', [], Object.assign({}, CTX, { 'Read Change': [{ json: RCr }] }));
  const LMr = await all(SI, 'Later Moves', [], Object.assign({}, CTX, { 'Read Change': [{ json: RCr }], 'To Move': [{ json: TMr }], 'List Series C': [{ json: { items: [ev('e1', '2026-12-16'), ev('e2', '2026-12-23', { start: { dateTime: '2026-12-23T09:00:00+08:00' }, end: { dateTime: '2026-12-23T13:00:00+08:00' } })] } }] }));
  ok(LMr.length === 2 && LMr[1].new_rooms === TMr.new_rooms && /Studio 7/.test(TMr.new_rooms) && LMr[1].new_start_iso === '2026-12-23T09:00:00+08:00' && LMr[1].new_end_iso === '2026-12-23T13:00:00+08:00',
    'only the room changed: every date to the new room, each at its own times', LMr[1]);
  for (const [lab, bad] of [['a failed read', { error: { message: 'x' } }], ['more than one page', { items: [ev('e2', '2026-12-23')], nextPageToken: 'p2' }], ['nothing read', {}]]) {
    const o = await all(SI, 'Later Moves', [], Object.assign({}, CTX, { 'To Move': [{ json: TM }], 'List Series C': [{ json: bad }] }));
    ok(o.length === 1 && o[0]._fail === true && o[0].confirmed === false, lab + ': one check-only call, marked failed', o);
  }

  console.log('\nLater Plan - all or nothing');
  const FINE = { status: 'REJECTED', reason: 'NOT_CONFIRMED' }, TAKEN = s => ({ status: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: [{ summary: s }] });
  const plan = async (ck, lm) => all(SI, 'Later Plan', [], Object.assign({}, CTX, { 'To Move': [{ json: TM }], 'Later Moves': (lm || LM).map(j => ({ json: j })), 'Check Later': ck.map(j => ({ json: j })) }));
  let P = await plan([FINE, FINE, FINE]);
  ok(P.length === 2 && P.every(x => x.later === true && x.confirmed === true && x.quiet === true) && P.map(x => x.event_id).join() === 'e2,e3', 'every date free: the later dates, confirmed and quiet', P);
  ok(expr(nd(SI, 'Later OK?').parameters.conditions.conditions[0].leftValue, {}, P[0]) === true, 'Later OK? -> Move Later');
  P = await plan([FINE, TAKEN('OTHER / XY'), FINE]);
  ok(P.length === 1 && P[0].go === false && /Nothing was changed\. Taken then: Wed, Dec 23 \(OTHER \/ XY\)\./.test(P[0].warn) && P[0].view && P[0].view.callback_id === 'change_booking' && P[0].view_id === 'V1',
    'a later date taken: nothing changed, the form back naming it', P[0] && P[0].warn);
  ok(P[0].view.blocks.find(b => b.block_id === 'chg_scope').element.initial_option.value === 'later', 'the form back keeps "This date and every later date"');
  ok(expr(nd(SI, 'Later OK?').parameters.conditions.conditions[0].leftValue, {}, P[0]) === false, '… which goes to Go Move? -> Ask Again');
  P = await plan([FINE, { status: 'REJECTED', reason: 'NOT_YOURS' }, FINE]);
  ok(P.length === 1 && P[0].go === false && /Can’t change: Wed, Dec 23 – not yours to change/.test(P[0].warn), 'a later date not theirs: named, nothing changed', P[0].warn);
  P = await plan([TAKEN('ANOTHER / AB'), FINE, FINE]);
  ok(P.length === 1 && P[0].go === true && P[0].quiet === false && P[0].event_id === 'e1' && !P[0].series_more, 'the date tapped itself taken: the usual change of that date (the free rooms), no later date touched', P[0]);
  P = await all(SI, 'Later Plan', [], Object.assign({}, CTX, { 'To Move': [{ json: TM }], 'Later Moves': [{ json: Object.assign({}, LM[0], { _fail: true }) }], 'Check Later': [{ json: FINE }] }));
  ok(P.length === 1 && P[0].go === false && /couldn’t be read, so nothing was changed/.test(P[0].warn), 'the series not read: nothing changed, said on the form', P[0].warn);
  P = await plan([FINE], [LM[0]]);
  ok(P.length === 1 && P[0].go === true && P[0].event_id === 'e1', 'no later dates found: just the date tapped');

  console.log('\nLater Done - then the date tapped, with the notices');
  const PL = (await plan([FINE, FINE, FINE]));
  let D = await j1(SI, 'Later Done', [], { 'Later Plan': PL.map(j => ({ json: j })), 'Move Later': [{ json: { status: 'MOVED' } }, { json: { status: 'MOVED' } }], 'To Move': [{ json: TM }] });
  ok(D.go === true && D.event_id === 'e1' && D.quiet === false && D.series_more === '2 later dates (Wed, Dec 23 – Wed, Dec 30)' && D.series_ids.join() === 'e2,e3', 'the date tapped, "2 later dates (Wed, Dec 23 – Wed, Dec 30)"', D);
  D = await j1(SI, 'Later Done', [], { 'Later Plan': PL.map(j => ({ json: j })), 'Move Later': [{ json: { status: 'MOVED' } }, { json: { status: 'REJECTED', reason: 'LOOKUP_FAILED' } }], 'To Move': [{ json: TM }] });
  ok(D.series_more === '1 later date (Wed, Dec 23)' && D.series_left.join() === '2026-12-30', 'one failed between the check and the change: only the changed one counted, the other kept for the card', D);

  console.log('\nAfter Move / Fix Message - the Changed card');
  const MOVED = { status: 'MOVED', event_id: 'e1', description: 'Booked by: Series Person | ref: USER001' };
  const AM = (ld, rc) => Object.assign({}, CTX, { 'Read Change': [{ json: rc || RC }], 'Move': [{ json: MOVED }], 'To Move': [{ json: TM }] }, ld ? { 'Later Done': [{ json: ld }] } : {});
  const D2 = await j1(SI, 'Later Done', [], { 'Later Plan': PL.map(j => ({ json: j })), 'Move Later': [{ json: { status: 'MOVED' } }, { json: { status: 'MOVED' } }], 'To Move': [{ json: TM }] });
  let am = await j1(SI, 'After Move', [], AM(D2));
  ok(am.ok && /✅ \*Changed\.\*/.test(am.card) && /\n_Also changed: 2 later dates \(Wed, Dec 23 – Wed, Dec 30\)\._/.test(am.card), 'the Changed card: "Also changed: 2 later dates (…)"', am.card);
  ok(am.nb.sr === SID && am.nb.sl === '2026-12-30', 'the changed row is still a date of its series (its buttons keep the id)', am.nb);
  am = await j1(SI, 'After Move', [], AM(D));
  ok(/Also changed: 1 later date \(Wed, Dec 23\)/.test(am.card) && /⚠️ Not changed: Wed, Dec 30 – change it on its own in \*My bookings\*\./.test(am.card), 'a date that did not change: named on the card', am.card);
  const am0 = await j1(SI, 'After Move', [], AM(null, r0));
  ok(am0.ok && !/Also changed|Not changed/.test(am0.card), 'a single change: the card as before', am0.card);
  const row = id => [{ type: 'section', block_id: 'bk_' + id, text: { type: 'mrkdwn', text: id } }, { type: 'actions', block_id: 'bka_' + id, elements: [] }];
  const msg = { messages: [{ ts: '111.1', text: 'My bookings', blocks: [].concat(row('e1'), row('e2'), row('e3'), row('solo')) }] };
  const AMs = await j1(SI, 'After Move', [], AM(D2));
  const fx = await j1(SI, 'Fix Message', [{ json: msg }], { 'After Move': [{ json: Object.assign({}, AMs, { ts: '111.1', ch: 'D1' }) }], 'Later Done': [{ json: D2 }] });
  const ids = fx.blocks.map(b => b.block_id);
  ok(ids.includes('bk_e1') && ids.includes('bk_solo') && !ids.some(x => /_(e2|e3)$/.test(x)), 'Fix Message: the later dates\' rows leave the list (old ids), the tapped one shows Changed, others stay', ids);
  const fx0 = await j1(SI, 'Fix Message', [{ json: msg }], { 'After Move': [{ json: Object.assign({}, am0, { ts: '111.1', ch: 'D1' }) }] });
  ok(fx0.blocks.filter(b => /^bk_/.test(b.block_id)).length === 4, 'a single change: every other row stays');

  console.log('\nAsk DM / Timing Sample');
  const ad = SI.nodes.find(n => n.name === 'Ask DM').parameters.jsCode;
  ok(/\$\('Later Plan'\)\.first\(\)\.json; if \(P && P\.go === false && P\.warn\) return P\.warn;/.test(ad), 'Ask DM: a closed window gets the series\' problem with Continue changing');
  const ts = SI.nodes.find(n => n.name === 'Timing Sample').parameters.jsCode;
  ok(/scenario = 'change-series'; n = 1 \+ _L\.series_done\.length;/.test(ts), 'Timing Sample: "change-series", per date');

  console.log('\nWiring');
  const C = SI.connections, o = n => (C[n] && C[n].main || []).map(x => (x || []).map(y => y.node));
  ok(JSON.stringify(o('To Move')) === '[["Series Change?"]]' && JSON.stringify(o('Series Change?')) === '[["Series Query C"],["Go Move?"]]' && JSON.stringify(o('Series Query C')) === '[["List Series C"]]'
    && JSON.stringify(o('List Series C')) === '[["Later Moves"]]' && JSON.stringify(o('Later Moves')) === '[["Check Later"]]' && JSON.stringify(o('Check Later')) === '[["Later Plan"]]'
    && JSON.stringify(o('Later Plan')) === '[["Later OK?"]]' && JSON.stringify(o('Later OK?')) === '[["Move Later"],["Go Move?"]]' && JSON.stringify(o('Move Later')) === '[["Later Done"]]'
    && JSON.stringify(o('Later Done')) === '[["Go Move?"]]', 'To Move -> Series Change? -> Series Query C -> List Series C -> Later Moves -> Check Later -> Later Plan -> Later OK? -> Move Later -> Later Done -> Go Move?');
  ok(JSON.stringify(o('Go Move?')) === JSON.stringify([['Move'], ['Ask Again']]), 'Go Move? -> Move / Ask Again, as before');
  for (const k of ['Check Later', 'Move Later']) { const x = nd(SI, k); ok(x.type === nd(SI, 'Move').type && x.parameters.workflowId.value === 't7lwR2km4tfN8DbM' && x.parameters.mode === 'each' && x.onError === 'continueRegularOutput', k + ': Move Booking, once per item, carries on after an error'); }
  const ls = nd(SI, 'List Series C');
  ok(ls.credentials && ls.credentials.googleCalendarOAuth2Api && ls.onError === 'continueRegularOutput' && ls.alwaysOutputData === true, 'List Series C: Google Calendar credential; a failed read carries on (Later Moves fails it closed)');

  console.log('\nMove v65 - quiet dates');
  const TR = q => ({ 'When Executed by Another Workflow': [{ json: q }], 'Resolve Booking': [{ json: { notify: true, studio_m: true, in_place: false, original_id: 'e2' } }] });
  const ny = nd(MV, 'Notify?').parameters.conditions.conditions[0].leftValue, sy = nd(MV, 'Studio M?').parameters.conditions.conditions[0].leftValue;
  ok(expr(ny, TR({ quiet: true })) === false && expr(sy, TR({ quiet: 'true' })) === false, 'a quiet date: no Slack notices, no #studio-m post');
  ok(expr(ny, TR({})) === true && expr(sy, TR({ quiet: false })) === true, 'otherwise as before');
  for (const k of ['Create Replacement', 'Delete Original']) {
    const u = nd(MV, k).parameters.url, u0 = nd(MV0, k).parameters.url;
    const J = { in_place: false, original_id: 'e2' };
    ok(/sendUpdates=none/.test(tmpl(u, TR({ quiet: true }), J)) && tmpl(u, TR({}), J) === tmpl(u0, TR({}), J), k + ': sendUpdates=none when quiet; otherwise the v64 URL exactly');
  }
  ok(nd(MV, 'When Executed by Another Workflow').parameters.workflowInputs.values.filter(v => v.name === 'quiet' || v.name === 'series_more').length === 2, 'inputs quiet and series_more');
  const Rb = { title: 'NET-SHOW / SP', original_id: 'e2', new_start: '2026-12-23T14:00:00+08:00', new_end: '2026-12-23T16:00:00+08:00', bookerRef: 'USER001', bookerName: 'Series Person', description: 'Booked by: Series Person | ref: USER001\nSType: Localization Recording' };
  const cnw = { verdict: 'REJECTED', reason: 'ROOM_OCCUPIED', conflicts: [{ id: 'x1', summary: 'LOW / XY', description: 'Booked by: Other | ref: UOTH01\nSType: Internal Meeting' }] };
  const dpo = (w, q) => j1(w, 'Decide Preempt', [{ json: cnw }], { 'Resolve Booking': [{ json: Rb }], 'When Executed by Another Workflow': [{ json: Object.assign({ new_rooms: 'Studio 4', booking_date: '2026-12-23', authority: '', reference_data: '' }, q) }] });
  const dq = await dpo(MV, { quiet: true });
  ok(dq.offer === false && dq.reason === 'ROOM_OCCUPIED' && dq.preemptReason === 'QUIET', 'Decide Preempt: a quiet date never opens a room request - the room stays taken', dq);
  ok(JSON.stringify(await dpo(MV, {})) === JSON.stringify(await dpo(MV0, {})), 'not quiet: exactly v64\'s answer');
  const brec = (w, more) => new Function('$', nd(w, 'Build Recipients').parameters.jsCode)(n => wrap(n === 'Resolve Booking' ? [{ json: { title: 'NET-SHOW / SP', bookerRef: 'USER001', bookerName: 'Series Person', team: ['UENG001'],
      old_start: '2026-12-16T10:00:00+08:00', old_end: '2026-12-16T12:00:00+08:00', new_start: '2026-12-16T14:00:00+08:00', new_end: '2026-12-16T16:00:00+08:00', location: 'Studio 4', description: 'Booked by: Series Person | ref: USER001' } }]
    : n === 'When Executed by Another Workflow' ? [{ json: { requester: 'UCOORD1', requester_name: 'Coord Person', booking_date: '2026-12-16', series_more: more } }] : n === 'Create Replacement' ? [{ json: { id: 'e1' } }] : [{ json: {} }])).map(i => i.json);
  const n1 = brec(MV, '2 later dates (Wed, Dec 23 – Wed, Dec 30)');
  ok(n1.length >= 1 && n1.every(x => /\*Also changed:\* 2 later dates \(Wed, Dec 23 – Wed, Dec 30\)/.test(JSON.stringify(x.blocks))), 'the notices of the date tapped: "Also changed: 2 later dates (…)"', n1.map(x => x.blocks && x.blocks[0].text.text));
  ok(JSON.stringify(brec(MV, '')) === JSON.stringify(brec(MV0, '')), 'a single change: v64\'s notices exactly');
  const smn = (w, more) => run(w, 'Studio M Notice', [], { 'When Executed by Another Workflow': [{ json: { requester_name: 'Coord Person', series_more: more } }],
    'Resolve Booking': [{ json: { title: 'VAN - SHOOT / SP', old_start: '2026-12-16T08:00:00+08:00', old_end: '2026-12-16T17:00:00+08:00', new_start: '2026-12-16T09:00:00+08:00', new_end: '2026-12-16T17:00:00+08:00', description: 'Booked by: Series Person' } }] }).then(x => x[0].json.blocks[0].text.text);
  ok(/\nAlso changed: 2 later dates \(Wed, Dec 23 – Wed, Dec 30\)\nChanged by: Coord Person/.test(await smn(MV, '2 later dates (Wed, Dec 23 – Wed, Dec 30)')), '#studio-m: one post, with the later dates', await smn(MV, '2 later dates (Wed, Dec 23 – Wed, Dec 30)'));
  ok(await smn(MV, '') === await smn(MV0, ''), 'a single change: v64\'s post exactly');

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
