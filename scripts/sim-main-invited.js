#!/usr/bin/env node
// Typed "my bookings" (main v309's Mine Reply) lists the meetings you are invited to, as the My bookings button does (Slack
// Interactions' Render My Bookings): "You're invited", your RSVP, Attending / Not attending / Maybe; the Meet line; Change
// buttons that carry mt / o / g; never more than Slack's 50 blocks a message.
//   node scripts/sim-main-invited.js [main v309] [slack-interactions v112]
// Every name, email, Slack id and event id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const MAIN = L(process.argv[2], 'workflows/project-jessie-v309.json'), SI = L(process.argv[3], 'workflows/imported/slack-interactions-v112-imported.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + node(w, name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const LINK = 'https://meet.google.com/abc-defg-hij', CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', LIKHA = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com';
const ME = { Name: 'Guest Person', Initials: 'GP', 'Slack User ID': 'UGUEST1', Email: 'guest@example.com', 'Alt email': 'guest.alt@example.com' };
const ev = (id, day, o) => Object.assign({ id, status: 'confirmed', summary: 'LIKHA - ' + id, start: { dateTime: day + 'T10:00:00+08:00' }, end: { dateTime: day + 'T11:00:00+08:00' },
  organizer: { email: CAL, self: true }, description: 'Booked by: Other Person | ref: UOTHER1 | Type: Internal\nSType: Meeting', attendees: [{ email: LIKHA, resource: true, displayName: 'KDC Plaza-Top Level-Likha (Big Room) (1)' }] }, o || {});
const INV = ev('inv1', '2026-12-17', { hangoutLink: LINK, attendees: [{ email: LIKHA, resource: true, displayName: 'KDC Plaza-Top Level-Likha (Big Room) (1)' }, { email: 'other@example.com', responseStatus: 'accepted' }, { email: 'guest@example.com' }] });
const INVA = ev('inv2', '2026-12-18', { attendees: [{ email: LIKHA, resource: true }, { email: 'guest.alt@example.com', responseStatus: 'accepted' }] });
const MINE = ev('mine1', '2026-12-16', { description: 'Booked by: Guest Person | ref: UGUEST1 | Type: Internal\nSType: Meeting', hangoutLink: LINK,
  attendees: [{ email: LIKHA, resource: true }, { email: 'guest@example.com', responseStatus: 'accepted' }, { email: 'ana@example.com' }] });
const OTHER = ev('oth1', '2026-12-16');
const mineReply = async (items, user) => (await run(MAIN, 'Mine Reply', [{ json: { items } }], { 'Mine Check': [{ json: { mineCheck: { user: user || 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1', week: true } } }],
  'Get Booker': [{ json: { id: 'rec0', fields: ME } }], 'All Bookers': [{ json: { fields: ME } }] })).map(x => x.json);
const btnOf = (bl, aid) => [].concat(bl || []).reduce((a, b) => a.concat(b.elements || []), []).filter(e => e.action_id === aid);

(async () => {
  console.log('main v309: typed "my bookings" - the meetings you are invited to');
  let out = await mineReply([OTHER, INV, MINE, INVA]);
  const bl = out[0].blocks, ids = bl.map(b => b.block_id).filter(Boolean);
  ok(ids.includes('bk_inv1') && ids.includes('bk_inv2') && ids.includes('bk_mine1') && !ids.includes('bk_oth1'), 'yours and the two you are invited to (Email, Alt email); not someone else\'s', ids);
  const sec = id => bl.find(b => b.block_id === 'bk_' + id).text.text;
  const lk = id => (bl.find(b => b.block_id === 'bkn_' + id) || { elements: [{ text: '' }] }).elements[0].text;   // main v310: the links line
  ok(/(\n_You’re invited_|\n[^\n]* • 📞 <[^\n]*\|GMeet>)(\n📞 Go to <https:\/\/meet\.google\.com\/abc-defg-hij\|Google Meet>)?$/.test(sec('inv1')) && (/📞 Go to/.test(sec('inv1')) || /<https:\/\/meet\.google\.com\/abc-defg-hij\|Google Meet>/.test(lk('inv1')) || / • 📞 <https:\/\/meet\.google\.com\/abc-defg-hij\|GMeet>(\n|$)/.test(sec('inv1'))), 'an invited row: "You’re invited", then the Meet line (v310: on the links line; v311: "• 📞 GMeet" on the date line)', [sec('inv1'), lk('inv1')]);
  ok((/\n📞 Go to <https:\/\/meet\.google\.com\/abc-defg-hij\|Google Meet>$/.test(sec('mine1')) || /<https:\/\/meet\.google\.com\/abc-defg-hij\|Google Meet>/.test(lk('mine1')) || / • 📞 <https:\/\/meet\.google\.com\/abc-defg-hij\|GMeet>$/.test(sec('mine1'))) && !/invited/.test(sec('mine1')), 'your own meeting with a Meet: the Meet line, not "invited"', [sec('mine1'), lk('mine1')]);
  const q = bl.find(b => b.block_id === 'rsvp_q~inv1'), a = bl.find(b => b.block_id === 'rsvp~inv1');
  ok(q && q.type === 'context' && q.elements[0].text === '*RSVP:* not answered yet' && a && a.elements.map(e => e.action_id).join() === 'rsvp_yes,rsvp_no,rsvp_maybe' && !a.elements.some(e => e.style),
     'not answered: "RSVP: not answered yet", Attending / Not attending / Maybe, none highlighted', [q, a]);
  ok(JSON.stringify(JSON.parse(a.elements[0].value)) === JSON.stringify({ i: ['inv1'], e: 'guest@example.com', u: 'UGUEST1' }), 'the buttons carry the event, your email on it, you (RSVP Plan checks it is you)', a.elements[0].value);
  const a2 = bl.find(b => b.block_id === 'rsvp~inv2');
  ok(bl.find(b => b.block_id === 'rsvp_q~inv2').elements[0].text === '*RSVP:* ✅ Attending' && a2.elements.find(e => e.action_id === 'rsvp_yes').style === 'primary' && JSON.parse(a2.elements[0].value).e === 'guest.alt@example.com',
     'answered (by Alt email): "✅ Attending", that button green; the Alt email in the value', a2);
  ok(!bl.some(b => b.block_id === 'bka_inv1') && !bl.some(b => b.block_id === 'bka_inv2') && bl.some(b => b.block_id === 'bka_mine1'), 'no Change / Cancel on an invitation; yours keep them');
  const ch = JSON.parse(btnOf(bl, 'bk_change')[0].value);
  ok(ch.mt === 1 && ch.o === 'UGUEST1' && ch.g === 'guest@example.com,ana@example.com' && ch.st === 'Meeting', 'your Change button carries mt / o / g, as the My bookings button\'s (the Change form knows the Meet and the guests)', ch);

  console.log('the same rows as the My bookings button');
  const W = { user: 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1' };
  const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: require('./sim-fixture-rooms.js').rooms, sessionTypes: require('./sim-fixture-rooms.js').sessionTypes, bookers: [{ id: 'r1', fields: ME }] }) } }];
  const si = (await run(SI, 'Render My Bookings', [{ json: { items: [OTHER, INV, MINE, INVA] } }], { 'My Window': [{ json: W }], 'Read Cache 4': cache })).map(x => x.json)[0];
  const rowIds = b => b.map(x => x.block_id).filter(x => /^(bk_|bka_|rsvp)/.test(x || ''));
  ok(JSON.stringify(rowIds(bl)) === JSON.stringify(rowIds(si.blocks)), 'typed and button lists: the same rows, RSVP rows and buttons, in the same order', [rowIds(bl), rowIds(si.blocks)]);
  const txt = (b, id) => b.find(x => x.block_id === id).text.text;
  ok(['bk_inv1', 'bk_mine1', 'bk_inv2'].every(id => txt(bl, id) === txt(si.blocks, id)), 'and the same row text', ['bk_inv1', 'bk_mine1', 'bk_inv2'].map(id => [txt(bl, id), txt(si.blocks, id)]));
  ok(JSON.stringify(btnOf(bl, 'rsvp_yes')) === JSON.stringify(btnOf(si.blocks, 'rsvp_yes')), 'the same RSVP buttons (the RSVP route answers on either)');

  console.log('Slack\'s limits');
  const many = Array.from({ length: 40 }, (_, i) => ev('i' + i, '2026-12-' + (14 + (i % 7)), { attendees: [{ email: LIKHA, resource: true }, { email: 'guest@example.com' }] }));
  out = await mineReply(many);
  ok(out.every(m => m.blocks.length <= 50) && out.reduce((s, m) => s + m.blocks.filter(b => /^bk_/.test(b.block_id || '')).length, 0) === 40, '40 invitations: every message within 50 blocks, all 40 listed', out.map(m => m.blocks.length));
  const mine40 = Array.from({ length: 45 }, (_, i) => ev('m' + i, '2026-12-' + (14 + (i % 7)), { description: 'Booked by: Guest Person | ref: UGUEST1' }));
  out = await mineReply(mine40);
  { const per = out.map(m => m.blocks.filter(b => /^bk_/.test(b.block_id || '')).length).join();   // main v310: a row is 3 blocks with its links line
    ok((per === '20,20,5' || per === '15,15,15') && out.every(m => m.blocks.length <= 50), 'your own bookings: 20 a message as v303 (15 since v310, the links line), within 50 blocks', per); }
  out = await mineReply([OTHER, MINE], 'UGUEST1');
  ok(out[0].blocks.filter(b => /^rsvp/.test(b.block_id || '')).length === 0, 'nothing you are invited to: no RSVP rows (as before)');

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
