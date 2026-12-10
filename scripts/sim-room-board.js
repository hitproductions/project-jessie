#!/usr/bin/env node
// main v305 (Howard, 10 Dec): the room board. An availability question naming rooms or a group - "what m booths are free today?
// i'd like to bok one", "is m2 available today", "what studios are free today", "any conference room free tomorrow?", "vocal booths
// free?" - is answered in code with only those rooms: Free all day, Booked (two across, with who), every room of the group (all-day
// holds too), a room booked outside KDC Bookings (free/busy) as booked; a group with a time adds "Free 2 – 5 PM"; "tomorrow?" next
// shows the board again; named rooms with a time stay with Room Availability; the all-rooms grid (Build Reply) grouped by kind.
//   node scripts/sim-room-board.js [main v305]
const fs = require('fs');
const MAIN = JSON.parse(fs.readFileSync(process.argv[2] || 'workflows/project-jessie-v305.json', 'utf8'));
if (!/v305 \(Howard/.test(JSON.stringify(MAIN.nodes))) { console.log('0 ok, 0 failed (older build: main v305 not in it)'); process.exit(0); }
const FX = require('./sim-fixture-rooms.js');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 1200))); } };
const jsOf = n => MAIN.nodes.find(x => x.name === n).parameters.jsCode;
const $f = O => n => ({ first: () => { if (!(n in O)) throw new Error('not run: ' + n); return O[n][0]; }, all: () => O[n] || [] });
const ROOMS = FX.rooms.concat([{ id: 'r4', fields: { 'Room Name': 'Studio 4', 'Room Type': ['Recording Control Room'] } }],
  ['M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map(m => ({ id: 'x' + m, fields: { 'Room Name': m, 'Room Type': ['M Booth'] } })));
const STAFF = FX.bookers.map(b => b.fields).concat([
  { Name: 'Juan Test', Initials: 'JX', 'Slack User ID': 'U1X', Email: 'juan@example.com', Department: ['Localization'], Info: 'Localization coordinator' },
  { Name: 'Mara Test', Initials: 'MA', 'Slack User ID': 'U5', Email: 'mara@example.com', Department: ['Marketing'], Info: 'Marketing, Goes by Mara.' },
  { Name: 'Lito Test', Initials: 'LT', 'Slack User ID': 'U6', Email: 'lito@example.com', Department: ['Audio Post'], Info: 'Post Engineer' }]);
const ME = STAFF.find(s => s.Name === 'Juan Test');
const NOW = '2026-12-10T05:46:00Z';   // Thu 10 Dec, 1:46 PM PHT
const RES = (nm, st) => ({ displayName: 'KDC Plaza-Top Level-' + nm + ' (5)', email: nm.replace(/\W/g, '').toLowerCase() + '@resource.calendar.google.com', resource: true, responseStatus: st || 'accepted' });
const EV = (id, sum, s, e, rooms, desc, extra) => Object.assign({ id, status: 'confirmed', summary: sum, description: desc || '', start: { dateTime: s }, end: { dateTime: e }, attendees: rooms.map(r => typeof r === 'string' ? RES(r) : r) }, extra || {});
const AD = (id, sum, d1, d2, room, desc) => ({ id, status: 'confirmed', summary: sum, description: desc || '', start: { date: d1 }, end: { date: d2 }, attendees: [RES(room)] });
const CAL = [
  AD('m1', 'M1 - LITO', '2026-12-10', '2026-12-11', 'M1', 'Booked by: Lito Test | ref: U6'),
  EV('m2', 'M2 - TESTER', '2026-12-10T08:00:00+08:00', '2026-12-10T15:00:00+08:00', ['M2'], ''),
  AD('m3', 'M3 - MARA', '2026-12-10', '2026-12-12', 'M3', 'ref: U5'),
  AD('m5', 'M5 - JUAN', '2026-12-10', '2026-12-11', 'M5', 'Booked by: Juan Test | ref: U1X'),
  EV('m6d', 'M6 - declined', '2026-12-10T09:00:00+08:00', '2026-12-10T10:00:00+08:00', [RES('M6', 'declined')], 'ref: U5'),
  EV('s1', 'PROJ / Client / LT', '2026-12-10T09:00:00+08:00', '2026-12-10T21:00:00+08:00', ['Studio 1', 'Studio A'], 'Engineer: Lito Test | Booked by: Juan Test | ref: U1X'),
  EV('sf1', 'MUSIC / MA', '2026-12-10T09:00:00+08:00', '2026-12-10T12:00:00+08:00', ['Studio F'], 'Booked by: Mara Test | ref: U5'),
  EV('sf2', 'MUSIC 2 / MA', '2026-12-10T17:00:00+08:00', '2026-12-10T21:00:00+08:00', ['Studio F'], 'Booked by: Mara Test (for Lito Test) | ref: U5'),
  EV('lk', 'LIKHA - Team meeting', '2026-12-11T15:00:00+08:00', '2026-12-11T17:00:00+08:00', ['Likha'], 'Booked by: Mara Test | ref: U5'),
  EV('m4t', 'M4 - TOMORROW', '2026-12-11T13:00:00+08:00', '2026-12-11T14:30:00+08:00', ['M4'], 'Booked by: Mara Test | ref: U5')];
const CALIDS = (() => { const c = jsOf('Schedule Check'); const i = c.indexOf('const _BOARD_CAL = {'); return new Function(c.slice(i, c.indexOf('};', i) + 2) + '; return _BOARD_CAL;')(); })();
let FB_FAIL = false, FB_EXTRA = {};
// free/busy: each room's KDC bookings, plus anything put in FB_EXTRA (a room booked from someone's own calendar)
const FB = sc => { const cals = {};
  for (const [nm, id] of Object.entries(sc.fbIds || {})) {
    const busy = CAL.filter(e => e.attendees.some(a => a.displayName.indexOf('-' + nm + ' (') !== -1 && a.responseStatus !== 'declined'))
      .map(e => ({ start: e.start.dateTime || e.start.date + 'T00:00:00+08:00', end: e.end.dateTime || e.end.date + 'T00:00:00+08:00' })).concat(FB_EXTRA[nm] || []);
    cals[id] = { busy }; }
  return { kind: 'calendar#freeBusy', calendars: cals }; };
const evalBody = sc => { const n = MAIN.nodes.find(x => x.name === 'Board Free Busy'); const expr = n.parameters.jsonBody.replace(/^=\{\{\s*|\s*\}\}$/g, '');
  return new Function('$', 'return ' + expr)(nm => ({ first: () => ({ json: { scheduleCheck: sc } }) })); };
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
    out.fbReq = JSON.parse(evalBody(sc));
    base['List Schedule'] = [{ json: { items } }];   // v305: Schedule Reply reads it by name (Board Free Busy comes between)
    out.msgs = new Function('$', '$input', jsOf('Schedule Reply'))($f(base), { first: () => ({ json: FB_FAIL ? { error: 'x' } : FB(sc) }) }).map(i => i.json);
    out.all = out.msgs.map(m => m.blocks.map(b => (b.text && b.text.text) || (b.elements || []).map(e => (e.text && e.text.text) || e.text || '').join(' ')).join('\n')).join('\n=====\n');
    return out;
  }
  out.path = 'later (facts / agent)';
  return out;
}
const asBot = (msg, ts) => Object.assign({ ts: ts || '1796099990.1', bot_id: 'B1', text: msg.text, blocks: msg.blocks });
const fieldsOf = m => m.blocks.flatMap(b => (b.fields || []).map(f => f.text));
const textOf = m => m.blocks.map(b => (b.text && b.text.text) || (b.elements || []).map(e => (e.text && e.text.text) || e.text || '').join(' ') || (b.fields || []).map(f => f.text).join(' | ')).join('\n');

(async () => {
  console.log('Howard\'s two messages');
  let o = await turn('what m booths are free today? i’d like to bok one');
  ok(o.path === 'schedule' && o.sc.mode === 'board' && o.sc.scope === 'mbooths', 'M booths, today -> the board (not the AI, not Room Availability)', o.sc);
  ok(o.sc.start === '2026-12-10' && o.sc.end === '2026-12-11', 'no date -> today only', o.sc);
  let m = o.msgs[0], T = textOf(m), F = fieldsOf(m);
  ok(/^🗓️ \*M booths – Thursday, December 10\*$/.test(m.blocks[0].text.text), 'heading: M booths – Thursday, December 10', m.blocks[0].text.text);
  ok(/✅ \*Free all day\*\nM4 · M6 · M7 · M8/.test(T), 'free all day: M4, M6 (its booking declined), M7, M8', T);
  ok(!/Studio|Likha|Salin/.test(T), 'only M booths - no studios or rooms', T);
  ok(F.indexOf('*M1*\nAll day · Lito Test') !== -1, 'M1 held all day, with who', F);
  ok(F.indexOf('*M2*\n8 AM – 3 PM · M2 - TESTER') !== -1, 'M2 8 AM – 3 PM, the title when no booker is written', F);
  ok(F.indexOf('*M3*\nAll day · Mara Test') !== -1 && F.indexOf('*M5*\nAll day · Juan Test') !== -1, 'M3 (from ref:) and M5 all day, with who', F);
  ok(F.join().indexOf('M1') < F.join().indexOf('M2') && F.join().indexOf('M3') < F.join().indexOf('M5'), 'in order M1, M2, M3, M5', F);
  ok(!m.blocks.some(b => b.type === 'context' && /Studios|M booths/.test(JSON.stringify(b))), 'one kind -> no group labels', m.blocks);
  const btn = m.blocks[m.blocks.length - 1].elements;
  ok(btn[0].action_id === 'open_book' && btn[0].value === '{"d":"2026-12-10"}' && btn[1].action_id === 'my_bookings', 'Book a room opens the form on Dec 10', btn);
  ok(/^schq\|\|mbooths\|board\|2026-12-10\|2026-12-11$/.test(m.blocks[0].block_id), 'header block_id keeps the board', m.blocks[0].block_id);
  ok(o.fbReq.items.length === 8 && o.fbReq.items.every(x => /@resource\.calendar\.google\.com$/.test(x.id)) && o.fbReq.timeMin === '2026-12-10T00:00:00+08:00', 'free/busy asks the 8 M booth calendars for the day', o.fbReq);
  ok(m.blocks.length <= 50 && m.blocks.every(b => !b.fields || (b.fields.length <= 10 && b.fields.every(f => f.text.length <= 2000))), 'Slack limits: ≤50 blocks, ≤10 fields, ≤2000 chars', m.blocks.length);
  const bf = m.blocks.find(b => b.fields); ok(bf && !m.blocks.some(b => b.text && /\n\s*$/.test(b.text.text)), 'no trailing blank lines', null);

  o = await turn('is m2 available today');
  m = o.msgs[0]; T = textOf(m); F = fieldsOf(m);
  ok(o.sc.mode === 'board' && o.sc.boardRooms.join() === 'M2', '"is m2 available today" -> the board for M2 only', o.sc);
  ok(/^🗓️ \*M2 – Thursday, December 10\*/.test(T) && F.join() === '*M2*\n8 AM – 3 PM · M2 - TESTER' && !/Studio|M1/.test(T), 'only M2: 8 AM – 3 PM', T);
  ok(m.blocks[m.blocks.length - 1].elements[0].value === '{"d":"2026-12-10","r":"M2"}', 'Book a room opens M2 on Dec 10', m.blocks[m.blocks.length - 1].elements[0].value);

  console.log('other groups');
  o = await turn('what studios are free today?');
  m = o.msgs[0]; T = textOf(m); F = fieldsOf(m);
  ok(o.sc.mode === 'board' && o.sc.scope === 'studios' && !/M\d|Likha|Lobby/.test(T), 'studios only', T);
  ok(F.indexOf('*Studio F*\n9 AM – 12 PM · Mara Test\n5 – 9 PM · Mara Test') !== -1, 'Studio F: two bookings, "(for …)" left off', F);
  ok(F.indexOf('*Studio 1*\n9 AM – 9 PM · Juan Test') !== -1 && F.indexOf('*Studio A*\n9 AM – 9 PM · Juan Test') !== -1, 'one booking on two studios shows on each', F);
  ok(/Free all day\*\nStudio 2 · Studio 3 · Studio 4 · Studio 5 · Studio 6 · Studio 7 · Studio 8 · Studio B · Studio C · Studio D · Studio E/.test(T), 'free studios in order (numbers, then letters)', T);
  o = await turn('any conference room free tomorrow?');
  T = textOf(o.msgs[0]); F = fieldsOf(o.msgs[0]);
  ok(o.sc.scope === 'conference' && o.sc.start === '2026-12-11' && /Conference rooms – Friday, December 11/.test(T), '"any conference room free tomorrow?" -> conference rooms, Fri', T);
  ok(/Free all day\*\nKatha · Salin/.test(T) && F.join() === '*Likha*\n3 – 5 PM · Mara Test' && !/Lobby/.test(T), 'Katha, Salin free; Likha 3 – 5 PM; no Lobby', T);
  o = await turn('are the vocal booths available today?');
  T = textOf(o.msgs[0]);
  ok(o.sc.scope === 'vocal' && /Vocal booths/.test(T) && /Free all day\*\nStudio B · Studio D/.test(T) && fieldsOf(o.msgs[0]).join() === '*Studio A*\n9 AM – 9 PM · Juan Test', 'vocal booths: A booked, B and D free', T);
  o = await turn('is booth b free today?');
  ok(o.sc.mode === 'board' && o.sc.boardRooms.join() === 'Studio B', '"booth b" = Studio B', o.sc);

  console.log('times, days, follow-ups');
  o = await turn('which m booths are free tomorrow 1-3pm?');
  T = textOf(o.msgs[0]);
  ok(o.sc.win && o.sc.win.s === 780 && o.sc.win.e === 900, 'the time read: 1 – 3 PM', o.sc.win);
  ok(/✅ \*Free 1 – 3 PM\* – and all day\nM1 · M2 · M5 · M6 · M7 · M8/.test(T) && !/\*Free all day\*/.test(T), 'Free 1 – 3 PM: not M3 (all day) or M4 (1 – 2:30 PM); the same list not repeated', T);
  ok(fieldsOf(o.msgs[0]).indexOf('*M4*\n1 – 2:30 PM · Mara Test') !== -1, 'M4 1 – 2:30 PM', fieldsOf(o.msgs[0]));
  ok(o.msgs[0].blocks[o.msgs[0].blocks.length - 1].elements[0].value === '{"d":"2026-12-11","s":"13:00","e":"15:00"}', 'Book a room with the day and times', o.msgs[0].blocks.slice(-1)[0].elements[0].value);
  o = await turn('which m booths are free today 9-10am?'); T = textOf(o.msgs[0]);
  ok(/✅ \*Free 9 – 10 AM\*\nM4 · M6 · M7 · M8\n\n\*Free all day\*\nM4 · M6 · M7 · M8/.test(T) === false && /✅ \*Free 9 – 10 AM\* – and all day\nM4 · M6 · M7 · M8/.test(T), 'today 9 – 10 AM: M2 busy, same as all day', T);
  o = await turn('which m booths are free today 4-5pm?'); T = textOf(o.msgs[0]);
  ok(/✅ \*Free 4 – 5 PM\*\nM2 · M4 · M6 · M7 · M8\n\n\*Free all day\*\nM4 · M6 · M7 · M8/.test(T), 'today 4 – 5 PM: M2 free then, not all day - both lists', T);
  o = await turn('is studio 7 free at 3pm today?');
  ok(o.path !== 'schedule', 'a named room with a time stays with Room Availability', { path: o.path, sc: o.sc && o.sc.why });
  o = await turn('are m booths free this week?');
  ok(o.sc.mode === 'board' && o.sc.start === '2026-12-10' && o.sc.end === '2026-12-14', 'this week -> Thu to Sun', o.sc);
  T = o.msgs.map(textOf).join('\n');
  ok(/M booths – Dec 10 to Dec 13/.test(T) && /\*Thursday, December 10\*/.test(T) && /\*Sunday, December 13\*/.test(T) && o.msgs[0].blocks.some(b => b.type === 'divider'), 'one heading, each day, dividers', T);
  ok(/\*Friday, December 11\*\n?[\s\S]*?M3\*\nAll day · Mara Test/.test(T), 'M3\'s two-day hold on Friday too', T);
  o = await turn('are m booths free next month?');
  ok(o.sc.end === '2027-01-08' && o.sc.capped7 && /Showing 7 days/.test(o.msgs.map(textOf).join('\n')), 'at most 7 days', o.sc);
  const prev = (await turn('what m booths are free today?')).msgs[0];
  o = await turn('tomorrow?', [asBot(prev)]);
  ok(o.sc.mode === 'board' && o.sc.scope === 'mbooths' && o.sc.start === '2026-12-11', '"tomorrow?" after the board -> M booths tomorrow', o.sc);
  o = await turn('what about studios', [asBot(prev)]);
  ok(o.sc.mode === 'board' && o.sc.scope === 'studios' && o.sc.start === '2026-12-10', '"what about studios" after the board -> studios, the same day', o.sc);
  const prevT = (await turn('what m booths are free tomorrow?')).msgs[0];
  o = await turn('and studios?', [asBot(prevT)]);
  ok(o.sc.mode === 'board' && o.sc.start === '2026-12-11', '"and studios?" after a board for tomorrow keeps tomorrow', o.sc);

  console.log('outside KDC Bookings, a failed read');
  FB_EXTRA = { M7: [{ start: '2026-12-10T10:00:00+08:00', end: '2026-12-10T11:00:00+08:00' }], M2: [{ start: '2026-12-10T09:00:00+08:00', end: '2026-12-10T10:00:00+08:00' }] };
  o = await turn('what m booths are free today?'); F = fieldsOf(o.msgs[0]); T = textOf(o.msgs[0]);
  ok(F.indexOf('*M7*\n10 – 11 AM · booked outside KDC Bookings') !== -1 && !/M4 · M6 · M7/.test(T), 'M7 booked from someone\'s own calendar -> booked', F);
  ok(F.indexOf('*M2*\n8 AM – 3 PM · M2 - TESTER') !== -1, 'free/busy inside a KDC booking is not shown twice', F);
  FB_EXTRA = {}; FB_FAIL = true;
  o = await turn('what m booths are free today?'); T = textOf(o.msgs[0]);
  ok(/Rooms booked outside KDC Bookings may be missing/.test(T) && /M4 · M6 · M7 · M8/.test(T), 'free/busy failed -> the board from KDC Bookings, with a note', T);
  FB_FAIL = false;

  console.log('unchanged');
  for (const [t, want] of [['what\'s free today?', 'later (facts / agent)'], ['who is booked at m6 this week', 'schedule'], ['book m4 tomorrow', 'form offer'],
    ['what do i have tomorrow', 'mine'], ['cancel my m4 booking', null], ['what rooms have symphony?', 'later (facts / agent)']]) {
    o = await turn(t);
    ok(want === null ? o.path !== 'schedule' : o.path === want && (o.path !== 'schedule' || o.sc.mode !== 'board'), '"' + t + '" -> ' + (want || 'not a board'), { path: o.path, sc: o.sc && o.sc.why, mode: o.sc && o.sc.mode });
  }

  console.log('Build Reply: the all-rooms grid grouped by kind');
  const br = jsOf('Build Reply');
  const day = ['🗓️ December 10 (Thursday)', '✅ Free all day:', 'Studios 3, 7, C, and M.', '',
    ...['1', '2', '4', '5', '6', '8', 'A', 'B', 'D', 'E', 'F'].map(x => '⚠️ Studio ' + x + ': booked 9:00 AM – 9:00 PM, free the rest of the day.'),
    '⚠️ M2: booked 8:00 AM – 3:00 PM, free the rest of the day.', '⚠️ Likha: booked 3:00 PM – 5:00 PM, free the rest of the day.'].join('\n');
  const B = { 'Gate Context': [{ json: {} }], 'Booked For': [{ json: {} }], 'Slack Trigger': [{ json: { text: 'what is free today' } }] };
  const rb = new Function('$', '$input', br)($f(B), { first: () => ({ json: { output: day } }) })[0].json.reply.blocks;
  const labels = rb.filter(b => b.type === 'context').map(b => b.elements[0].text);
  ok(labels.join() === 'Studios,M booths,Rooms', 'labels Studios, M booths, Rooms', labels);
  const fs2 = rb.filter(b => b.fields).map(b => b.fields.map(f => f.text.split('\n')[0]).join(','));
  ok(fs2.length === 4 && fs2[2] === '*M2*' && fs2[3] === '*Likha*' && fs2[0].split(',').length === 10, 'studios (10 + 1), then M2, then Likha', fs2);
  const one = new Function('$', '$input', br)($f(B), { first: () => ({ json: { output: day.split('\n').filter(l => !/M2|Likha/.test(l)).join('\n') } }) })[0].json.reply.blocks;
  ok(!one.some(b => b.type === 'context'), 'studios only -> no labels (as v304)', one);

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
