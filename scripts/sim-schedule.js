#!/usr/bin/env node
// main v302 (PENDING 162): room schedules in code. Through the real Gate Context, Menu Check, Booked For, Form Offer, Change Offer,
// Mine Check, Schedule Check, then Mine Reply / Schedule Reply on a fake calendar:
// - "show all bookings" (no room, no group, no one else) is the person's own bookings; "who is booked at M6 per day this week",
//   "what's booked in studio 4 tomorrow", "all rooms today", "the m booths this week" are schedules, written in code;
// - "today until 3 weeks from now" / "next 2 weeks" / "until dec 20"; a new date range after a list updates that list;
// - Form Offer no longer offers a booking for any of these; booking requests, availability and room setup questions unchanged.
//   node scripts/sim-schedule.js [main v302]
const fs = require('fs');
const MAIN = JSON.parse(fs.readFileSync(process.argv[2] || 'workflows/project-jessie-v302.json', 'utf8'));
if (!/PENDING 162/.test(JSON.stringify(MAIN.nodes))) { console.log('0 ok, 0 failed (older build: main v302 not in it)'); process.exit(0); }
const FX = require('./sim-fixture-rooms.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 900))); } };
const jsOf = n => MAIN.nodes.find(x => x.name === n).parameters.jsCode;
const $f = O => n => ({ first: () => { if (!(n in O)) throw new Error('not run: ' + n); return O[n][0]; }, all: () => O[n] || [] });
const ROOMS = FX.rooms.concat([{ id: 'r4', fields: { 'Room Name': 'Studio 4', 'Room Type': ['Recording Control Room'] } }],
  ['M3', 'M4', 'M5', 'M6'].map(m => ({ id: 'x' + m, fields: { 'Room Name': m, 'Room Type': ['M Booth'] } })));
const STAFF = FX.bookers.map(b => b.fields).concat([
  { Name: 'Juan Test', Initials: 'JX', 'Slack User ID': 'U1X', Email: 'juan@example.com', Department: ['Localization'], Info: 'Localization coordinator' },
  { Name: 'Mara Test', Initials: 'MA', 'Slack User ID': 'U5', Email: 'mara@example.com', Department: ['Marketing'], Info: 'Marketing, Goes by Mara.' },
  { Name: 'Lito Test', Initials: 'LT', 'Slack User ID': 'U6', Email: 'lito@example.com', 'Alt email': 'lito.alt@example.com', Department: ['Audio Post'], Info: 'Post Engineer' }]);
const ME = STAFF.find(s => s.Name === 'Juan Test');
const NOW = '2026-12-01T05:50:00Z';   // Tue 1 Dec, 1:50 PM PHT
const RES = (nm, st) => ({ displayName: 'KDC Plaza-Top Level-' + nm + ' (5)', email: nm.replace(/\W/g, '').toLowerCase() + '@resource.calendar.google.com', resource: true, responseStatus: st || 'accepted' });
const EV = (id, sum, s, e, rooms, desc, extra) => Object.assign({ id, status: 'confirmed', summary: sum, description: desc || '', start: { dateTime: s }, end: { dateTime: e }, attendees: rooms.map(r => typeof r === 'string' ? RES(r) : r) }, extra || {});
const CAL = [
  EV('m6a', 'M6 - Marketing', '2026-12-01T00:00:00+08:00', '2026-12-02T00:00:00+08:00', ['M6'], 'ref: U5'),
  EV('m6b', 'M6 - Marketing', '2026-12-02T00:00:00+08:00', '2026-12-03T00:00:00+08:00', ['M6'], 'ref: U5'),
  EV('m6c', 'M6 - Marketing', '2026-12-03T00:00:00+08:00', '2026-12-04T00:00:00+08:00', ['M6'], 'ref: U5'),
  EV('m6d', 'M6 - Marketing', '2026-12-04T00:00:00+08:00', '2026-12-05T00:00:00+08:00', ['M6'], 'ref: U5'),
  EV('m2', 'M2 - Lito', '2026-12-01T00:00:00+08:00', '2026-12-02T00:00:00+08:00', ['M2'], 'Booked by: Lito Test | ref: U6 | Type: Internal'),
  EV('s4', 'NET | PANDA | JX', '2026-12-02T10:00:00+08:00', '2026-12-02T20:00:00+08:00', ['Studio 4'], 'Engineer: Lito Test | Booked by: Juan Test | ref: U1X | Dept: Localization\nSType: Localization Dubbing\n\nNotes: secret note words'),
  EV('s2b', 'NETDS-BAHA / LT', '2026-12-01T09:00:00+08:00', '2026-12-01T21:00:00+08:00', ['Studio B', 'Studio 2'], 'Engineer: Lito Test | Rooms: Studio 2, Studio B | Booked by: Juan Test | ref: U1X | team: U6 | Dept: Localization'),
  EV('hand', 'EDIT - LT', '2026-12-02T09:00:00+08:00', '2026-12-02T12:00:00+08:00', ['Studio 4'], '', { creator: { email: 'lito.alt@example.com' } }),
  EV('decl', 'Declined room', '2026-12-02T13:00:00+08:00', '2026-12-02T14:00:00+08:00', [RES('Studio 4', 'declined')], 'Booked by: Mara Test | ref: U5'),
  EV('noroom', 'New Event', '2026-12-02T09:00:00+08:00', '2026-12-02T10:00:00+08:00', [], '', { location: 'Studio 4' }),
  EV('lk', 'LIKHA - Team meeting', '2026-12-01T15:00:00+08:00', '2026-12-01T17:00:00+08:00', [RES('Likha', 'needsAction')], 'Booked by: Mara Test | ref: U5 | Type: Internal\nSType: Meeting'),
  EV('cx', 'Cancelled one', '2026-12-02T15:00:00+08:00', '2026-12-02T16:00:00+08:00', ['Studio 4'], 'Booked by: Mara Test | ref: U5', { status: 'cancelled' }),
  { id: 'ad', status: 'confirmed', summary: 'All-day thing', description: 'Booked by: Mara Test | ref: U5', start: { date: '2026-12-03' }, end: { date: '2026-12-05' }, attendees: [RES('Studio 7')] },
  EV('s4own', 'MY OWN / JX', '2026-12-04T13:00:00+08:00', '2026-12-04T15:00:00+08:00', ['Studio 4'], 'Booked by: Juan Test | ref: U1X | Dept: Localization')];

async function turn(text, hist) {
  Date.now = () => Date.parse(NOW);
  const base = { 'Slack Trigger': [{ json: { text, user: 'U1X', ts: '1796100000.1', channel: 'D1' } }],
    'Get Recent Messages': [{ ts: '1796100000.1', text, user: 'U1X' }].concat(hist || []).map(m => ({ json: m })),
    'Get Booker': [{ json: { fields: ME } }], 'All Bookers': STAFF.map(f => ({ json: { fields: f } })),
    'All Rooms': ROOMS.map(r => ({ json: r })), 'All Session Types': FX.sessionTypes.map(t => ({ json: t })) };
  const run = (n, extra) => new Function('$', '$input', '$getWorkflowStaticData', jsOf(n))($f(base), extra || { first: () => ({ json: {} }), all: () => [] }, () => ({}));
  const out = { path: '' };
  base['Gate Context'] = [{ json: run('Gate Context')[0].json }];
  const menu = run('Menu Check', { first: () => ({ json: {} }), all: () => [] })[0].json;
  if ((menu.menuCheck || menu.menu || {}).go === true || menu.menu === true) { out.path = 'menu'; out.menu = menu; return out; }
  base['Booked For'] = [{ json: run('Booked For')[0].json }];
  const fo = (await new Function('$', '$input', 'return (async function(){' + jsOf('Form Offer') + '\n})();')($f(base), { first: () => ({ json: { keep: 1 } }), all: () => [{ json: { keep: 1 } }] }))[0].json.formOffer;
  out.fo = fo;
  if (fo && fo.offer) { out.path = 'form offer'; return out; }
  const co = run('Change Offer', { first: () => ({ json: {} }), all: () => [] })[0].json.changeOffer || {};
  if (co.go || co.offer || co.menu) { out.path = 'change offer'; out.co = co; return out; }
  const mc = run('Mine Check', { first: () => ({ json: {} }), all: () => [] })[0].json.mineCheck;
  out.mc = mc; base['Mine Check'] = [{ json: { mineCheck: mc } }];
  if (mc.go) {
    out.path = 'mine';
    const items = CAL.filter(e => (e.start.dateTime || e.start.date) < mc.timeMax && (e.end.dateTime || e.end.date) > mc.timeMin);
    out.replyAll = new Function('$', '$input', jsOf('Mine Reply'))($f(base), { first: () => ({ json: { items } }) }).map(i => i.json); out.reply = out.replyAll[0];
    return out;
  }
  const sc = run('Schedule Check', { first: () => ({ json: {} }), all: () => [] })[0].json.scheduleCheck;
  out.sc = sc; base['Schedule Check'] = [{ json: { scheduleCheck: sc } }];
  if (sc.go) {
    out.path = 'schedule';
    const items = CAL.filter(e => (e.start.dateTime || e.start.date + 'T00:00:00+08:00') < sc.timeMax && (e.end.dateTime || e.end.date + 'T00:00:00+08:00') > sc.timeMin);
    base['List Schedule'] = [{ json: { items } }];   // v305: Schedule Reply reads it by name (Board Free Busy comes between)
    out.msgs = new Function('$', '$input', jsOf('Schedule Reply'))($f(base), { first: () => ({ json: /v305 \(Howard/.test(JSON.stringify(MAIN.nodes)) ? {} : { items } }) }).map(i => i.json);
    out.all = out.msgs.map(m => m.blocks.map(b => (b.text && b.text.text) || (b.elements || []).map(e => (e.text && e.text.text) || e.text || '').join(' ')).join('\n')).join('\n=====\n');
    return out;
  }
  out.path = 'later (facts / agent)';
  return out;
}
const asBot = (msg, ts) => Object.assign({ ts: ts || '1796099990.1', bot_id: 'B1', text: msg.text, blocks: msg.blocks });

(async () => {
  console.log('Howard 1 Dec: "show all bookings" is mine');
  for (const t of ['Can you show all bookings', 'can you show all bookings', 'Show all bookings today', 'show bookings', 'list all my bookings next week', 'all bookings', 'show all bookings for the next 2 weeks']) {
    const o = await turn(t);
    ok(o.path === 'mine', '"' + t + '" -> My bookings (code)', { path: o.path, fo: o.fo && o.fo.why, mc: o.mc && o.mc.why, sc: o.sc && o.sc.why });
  }
  let o = await turn('Show all bookings today');
  ok(o.mc && o.mc.start === '2026-12-01' && o.mc.end === '2026-12-02', '"Show all bookings today" -> today only', o.mc);
  ok(o.fo && o.fo.why === 'a list or schedule asked for', 'Form Offer: not a booking request (was: "Your booking details so far")', o.fo && o.fo.why);
  o = await turn('show all bookings for the next 2 weeks');
  ok(o.mc.start === '2026-12-01' && o.mc.end === '2026-12-15', '"for the next 2 weeks" -> 1-14 Dec', o.mc);
  o = await turn('can you show all bookings');
  ok(o.reply && /Your bookings/.test(o.reply.blocks[0].text.text) && o.reply.blocks.some(b => /NET \| PANDA/.test((b.text || {}).text || '')) && !o.reply.blocks.some(b => /M6 - Marketing/.test((b.text || {}).text || '')),
    'the list is the requester\'s own bookings (not the M6 hold)', o.reply && o.reply.blocks.map(b => (b.text || {}).text));

  if (/v303 \(Howard, 1 Dec\)/.test(JSON.stringify(MAIN.nodes))) {
    console.log('v303: "show ALL bookings" with no dates -> a month; a long list split');
    o = await turn('can you show all bookings');
    ok(o.mc.start === '2026-12-01' && o.mc.end === '2027-01-01' && !o.mc.week, '"can you show all bookings" -> 1-31 Dec (was 7 days)', o.mc);
    o = await turn('show bookings');
    ok(o.mc.end === '2026-12-08' && o.mc.week, '"show bookings" (no "all") -> 7 days with Previous / Next', o.mc);
    o = await turn('show all bookings today');
    ok(o.mc.end === '2026-12-02', '"show all bookings today" -> today', o.mc);
    o = await turn('show all bookings next week');
    ok(o.mc.start === '2026-12-08' && o.mc.end === '2026-12-15', '"show all bookings next week" -> next week', o.mc);
    o = await turn('my bookings');
    ok(o.mc.end === '2026-12-08', '"my bookings" -> 7 days as before', o.mc);
    const many = [];
    for (let d = 1; d <= 31; d++) for (const h of [9, 14]) many.push(EV('y' + d + '-' + h, 'SERIES ' + d + '-' + h + ' / JX', '2026-12-' + String(d).padStart(2, '0') + 'T' + String(h).padStart(2, '0') + ':00:00+08:00', '2026-12-' + String(d).padStart(2, '0') + 'T' + String(h + 2).padStart(2, '0') + ':00:00+08:00', ['Studio 3'], 'Booked by: Juan Test | ref: U1X'));
    CAL.push(...many);
    o = await turn('show all bookings');
    const outs = Array.isArray(o.replyAll) ? o.replyAll : [];
    const titles = outs.flatMap(m => m.blocks.filter(b => /^bk_/.test(b.block_id || '')).map(b => b.text.text));
    ok((outs.length === 4 || (outs.length === 5 && outs.some(m => m.blocks.some(b => /^bkn_/.test(b.block_id || ''))))) && outs.every(m => m.blocks.length <= 50), outs.length + ' messages, each 50 blocks or fewer (was: the first 20; 5 since main v310 - the links line)', outs.map(m => m.blocks.length));
    ok(titles.length === 62 + 4 - 0 || titles.filter(x => /SERIES/.test(x)).length === 62, 'every booking of the month listed (62 series + the others)', titles.length);
    ok(/Your bookings/.test(outs[0].blocks[0].text.text) && outs[outs.length - 1].blocks.some(b => b.block_id === 'menu_nav') && !outs[0].blocks.some(b => b.block_id === 'menu_nav'), 'the header on the first, Book a room on the last', outs.map(m => m.blocks.map(b => b.block_id || b.type).slice(0, 2)));
    CAL.splice(CAL.length - many.length, many.length);
  }
  console.log('A new date range after a list');
  const mine1 = (await turn('show all bookings')).reply;
  o = await turn('today until 3 weeks from now', [asBot(mine1)]);
  ok(o.path === 'mine' && o.mc.start === '2026-12-01' && o.mc.end === '2026-12-23', '"today until 3 weeks from now" after My bookings -> 1-22 Dec (was: a booking offer for 1 Dec)', { path: o.path, mc: o.mc, fo: o.fo && o.fo.why });
  o = await turn('next week', [asBot(mine1)]);
  ok(o.path === 'mine' && o.mc.start === '2026-12-08', '"next week" after My bookings -> my next week', { path: o.path, mc: o.mc });
  const agentAsk = { ts: '1796099990.1', bot_id: 'B1', text: 'I need a timeframe and a scope before I can list bookings. Which period should I check (for example, this week or a specific date range), and do you want Studios, M Booths, Conference Rooms, Lobby, or all of them?' };
  o = await turn('today until 3 weeks from now', [agentAsk]);
  ok(o.path === 'mine' && o.mc.end === '2026-12-23', 'the same after the AI asked for a timeframe (Howard\'s 13:52-13:53 turns) -> my bookings, 1-22 Dec', { path: o.path, mc: o.mc, fo: o.fo && o.fo.why });
  o = await turn('studio 7 dec 9 2-4pm', [asBot(mine1)]);
  ok(o.path === 'form offer', 'a booking typed after My bookings is still a booking offer', { path: o.path, fo: o.fo && o.fo.why });

  console.log('Schedules (Nicole 30 Nov, and the like)');
  o = await turn('Can you see who specifically is booked at M6 per day this week?');
  ok(o.path === 'schedule' && o.sc.rooms.join() === 'M6' && o.sc.start === '2026-12-01' && o.sc.end === '2026-12-07', 'M6, Tue 1 - Sun 6 Dec', { path: o.path, sc: o.sc, mc: o.mc && o.mc.why, fo: o.fo && o.fo.why });
  ok(o.all && /Tue, Dec 1\*\n• All day · \*M6\* · M6 - Marketing\n\s+Booked by Mara Test/.test(o.all), 'each day: All day · M6 · M6 - Marketing · Booked by Mara Test (from its ref:) - was "doesn\'t show a named individual"', o.all);
  ok(o.all && /Sat, Dec 5\*\n_Nothing booked_/.test(o.all) && /Sun, Dec 6\*\n_Nothing booked_/.test(o.all), 'Sat / Sun: Nothing booked', o.all);
  ok(o.all && !/M2 - Lito/.test(o.all), 'other booths left out', o.all);
  o = await turn("what's booked in studio 4 tomorrow?");
  ok(o.path === 'schedule' && o.sc.rooms.join() === 'Studio 4' && o.sc.start === '2026-12-02' && o.sc.end === '2026-12-03', '"what\'s booked in studio 4 tomorrow?" -> Studio 4, 2 Dec', { path: o.path, sc: o.sc });
  ok(o.all && /• 9 AM – 12 PM · \*Studio 4\* · EDIT - LT\n\s+Booked by Lito Test/.test(o.all), 'a booking made by hand: Booked by its creator (Alt email in Bookers)', o.all);
  ok(o.all && /• 10 AM – 8 PM · \*Studio 4\* · NET \| PANDA \| JX\n\s+Booked by Juan Test · Engineer: Lito Test/.test(o.all), 'Booked by + Engineer from the first line', o.all);
  ok(o.all && !/secret note/.test(o.all), 'the note is never shown', o.all);
  ok(o.all && !/Declined room/.test(o.all) && !/New Event/.test(o.all) && !/Cancelled one/.test(o.all), 'a declined room, a room only in the location, a cancelled event: left out (PENDING 159)', o.all);
  o = await turn('show studio 2 and b bookings today');
  ok(o.path === 'schedule' && o.sc.rooms.join() === 'Studio 2,Studio B' && /\*Studio B \+ Studio 2\* · NETDS-BAHA \/ LT/.test(o.all || ''), '"studio 2 and b" -> both rooms, the booking once', { sc: o.sc, all: o.all });
  o = await turn('who is in likha today');
  ok(o.path === 'schedule' && /3 PM – 5 PM · \*Likha\* · LIKHA - Team meeting/.test(o.all || ''), 'Likha (room not yet answered = still held)', { path: o.path, sc: o.sc, all: o.all });
  o = await turn('all rooms today');
  ok(o.path === 'schedule' && o.sc.scope === 'all' && /M6 - Marketing/.test(o.all) && /M2 - Lito/.test(o.all) && /LIKHA/.test(o.all) && /NETDS-BAHA/.test(o.all), '"all rooms today" -> every room', { path: o.path, fo: o.fo && o.fo.why, mc: o.mc && o.mc.why, sc: o.sc, all: o.all });
  o = await turn('show the m booths this week');
  ok(o.path === 'schedule' && o.sc.scope === 'mbooths' && /M2 - Lito/.test(o.all) && !/NETDS/.test(o.all), '"the m booths this week" -> M booths only', { path: o.path, fo: o.fo && o.fo.why, mc: o.mc && o.mc.why, sc: o.sc, all: o.all });
  o = await turn('studios schedule this week');
  ok(o.path === 'schedule' && o.sc.scope === 'studios' && /NETDS/.test(o.all) && !/M6 - Marketing/.test(o.all) && /All day · \*Studio 7\* · All-day thing/.test(o.all), '"studios schedule this week" -> studios; an all-day event on each of its days', { path: o.path, sc: o.sc, fo: o.fo && o.fo.why, all: o.all });
  ok((o.all.match(/All-day thing/g) || []).length === 2, 'the 2-day all-day event on 3 and 4 Dec', o.all);
  o = await turn('show bookings in all rooms today until 3 weeks from now');
  ok(o.path === 'schedule' && o.sc.start === '2026-12-01' && o.sc.end === '2026-12-23', 'every room, 1-22 Dec', o.sc);
  o = await turn('studio 4 bookings dec 1 to jan 15');
  ok(o.path === 'schedule' && o.sc.capped && o.sc.end === '2027-01-01' && /first 31 days/.test(o.all), 'more than 31 days -> the first 31, said', o.sc);
  o = await turn('who is booked in studio 4');
  ok(o.path === 'schedule' && o.sc.defaulted && o.sc.end === '2026-12-07' && /rest of this week/.test(o.all), 'no dates -> the rest of this week, said', o.sc);
  const sched1 = (await turn('who is booked at M6 per day this week?')).msgs[0];
  o = await turn('next week', [asBot(sched1)]);
  ok(o.path === 'schedule' && o.sc.followUp && o.sc.rooms.join() === 'M6' && o.sc.start === '2026-12-07' && o.sc.end === '2026-12-14', '"next week" after the M6 schedule -> M6 next week', { path: o.path, sc: o.sc, mc: o.mc && o.mc.why, fo: o.fo && o.fo.why });
  o = await turn('my bookings next week', [asBot(sched1)]);
  ok(o.path === 'mine', '"my bookings next week" after a schedule -> my bookings', o.path);

  console.log('Long lists split over messages');
  { const many = [];
    for (let d = 1; d <= 31; d++) for (let h = 8; h < 20; h += 1) many.push(EV('x' + d + '-' + h, 'PROJECT ' + d + '-' + h + ' / LT', '2026-12-' + String(d).padStart(2, '0') + 'T' + String(h).padStart(2, '0') + ':00:00+08:00', '2026-12-' + String(d).padStart(2, '0') + 'T' + String(h).padStart(2, '0') + ':30:00+08:00', ['Studio ' + ((h % 8) + 1)], 'Booked by: Lito Test | ref: U6'));
    CAL.push(...many);
    o = await turn('show bookings in all rooms this month');
    const sizes = o.msgs.map(m => m.blocks.reduce((n, b) => n + JSON.stringify(b).length, 0));
    ok(o.msgs.length > 1 && o.msgs.every(m => m.blocks.length <= 50) && o.msgs.every(m => m.blocks.every(b => !b.text || b.text.text.length <= 3000)), o.msgs.length + ' messages, each under Slack\'s 50 blocks and 3,000 characters a section', sizes);
    ok(o.msgs[0].blocks[0].block_id === 'schq||all' && o.msgs[o.msgs.length - 1].blocks.some(b => b.block_id === 'menu_nav') && !o.msgs[0].blocks.some(b => b.block_id === 'menu_nav'), 'the header on the first, Book a room / My bookings on the last', o.msgs.map(m => m.blocks.map(b => b.block_id || b.type)));
    ok((o.all.match(/PROJECT /g) || []).length === 31 * 12, 'every booking listed once (' + 31 * 12 + ')', (o.all.match(/PROJECT /g) || []).length);
    CAL.splice(CAL.length - many.length, many.length); }

  console.log('Left as they were');
  for (const [t, want] of [['book studio 7 tomorrow 2-4pm', 'form offer'], ['studio 7 dec 9 2-4pm', 'form offer'], ['is studio 4 free tomorrow?', /v305 \(Howard/.test(JSON.stringify(MAIN.nodes)) ? 'schedule' : 'later (facts / agent)'],   // v305: the room board
    ['is studio 4 free tomorrow at 3pm?', 'later (facts / agent)'],
    ['what rooms have symphony?', 'later (facts / agent)'], ["what's in studio f", 'later (facts / agent)'], ['what do i have tomorrow', 'mine'], ['do i have studio 8 bookings', 'mine'],
    ['cancel my booking tomorrow', null], ['schedule a session in studio 7 tomorrow 2-4pm', 'form offer'], ['hi', 'menu']]) {
    o = await turn(t);
    ok(want === null ? o.path !== 'schedule' && o.path !== 'mine' : o.path === want, '"' + t + '" -> ' + (want || 'not a list'), { path: o.path, fo: o.fo && o.fo.why, mc: o.mc && o.mc.why, sc: o.sc && o.sc.why });
  }
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
