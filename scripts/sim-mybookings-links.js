#!/usr/bin/env node
// My bookings: a booking's links, small, under its details - "🔗 GCal • Google Meet" (Slack Interactions v113's Render My Bookings,
// main v310's Mine Reply). GCal = your own copy when you are on the guest list, else the booking's link; the line is block bkn_<id>,
// which cancel / change take off with the booking; Slack's 50 blocks never passed.
//   node scripts/sim-mybookings-links.js [slack-interactions v113] [main v310]
// Every name, email, Slack id and event id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v113.json'), MAIN = L(process.argv[3], 'workflows/project-jessie-v310.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const code = (w, n) => node(w, n).parameters.jsCode;
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + code(w, name) + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', ROOM = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com', MEET = 'https://meet.google.com/abc-defg-hij';
const eid = (id, em) => 'https://www.google.com/calendar/event?eid=' + Buffer.from(id + ' ' + em).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const HTML = id => eid(id, CAL).replace(/$/, '&ctz=Asia/Manila');
const ME = { Name: 'Guest Person', Initials: 'GP', 'Slack User ID': 'UGUEST1', Email: 'guest@example.com', 'Alt email': 'guest.alt@example.com' };
const ev = (id, day, o) => Object.assign({ id, status: 'confirmed', summary: 'BOOKING ' + id, htmlLink: HTML(id), start: { dateTime: day + 'T10:00:00+08:00' }, end: { dateTime: day + 'T11:00:00+08:00' },
  organizer: { email: CAL, self: true }, description: 'Booked by: Guest Person | ref: UGUEST1\nSType: VO Recording', attendees: [{ email: ROOM, resource: true }] }, o || {});
const STUDIO = ev('stu1', '2026-12-15');
const MYMEET = ev('mtg1', '2026-12-16', { hangoutLink: MEET, description: 'Booked by: Guest Person | ref: UGUEST1 | Type: Internal\nSType: Meeting',
  attendees: [{ email: ROOM, resource: true }, { email: 'Guest@Example.com', responseStatus: 'accepted' }, { email: 'ana@example.com' }] });
const INV = ev('inv1', '2026-12-17', { hangoutLink: MEET, description: 'Booked by: Other Person | ref: UOTHER1 | Type: Internal\nSType: Meeting',
  attendees: [{ email: ROOM, resource: true }, { email: 'other@example.com', responseStatus: 'accepted' }, { email: 'guest.alt@example.com', responseStatus: 'tentative' }] });
const NOHTML = ev('noh1', '2026-12-18', { htmlLink: undefined });
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: [], sessionTypes: [], bookers: [{ id: 'r1', fields: ME }] }) } }];
const rmb = async items => (await run(SI, 'Render My Bookings', [{ json: { items } }], { 'My Window': [{ json: { user: 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1' } }], 'Read Cache 4': cache }))[0].json;
const mine = async items => (await run(MAIN, 'Mine Reply', [{ json: { items } }], { 'Mine Check': [{ json: { mineCheck: { user: 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1', week: true } } }],
  'Get Booker': [{ json: { id: 'rec0', fields: ME } }], 'All Bookers': [{ json: { fields: ME } }] })).map(x => x.json);
const lineOf = (bl, id) => (bl.find(b => b.block_id === 'bkn_' + id) || { elements: [{}] }).elements[0].text;
const secOf = (bl, id) => bl.find(b => b.block_id === 'bk_' + id).text.text;
const order = (bl, id) => bl.map(b => b.block_id || '').filter(x => x.endsWith(id)).map(x => x.replace(/[_~].*/, '')).join(',');

(async () => {
  for (const [label, get] of [['Slack Interactions v113 - the My bookings button', async it => (await rmb(it)).blocks], ['main v310 - typed "my bookings"', async it => (await mine(it))[0].blocks]]) {
    console.log(label);
    const bl = await get([STUDIO, MYMEET, INV, NOHTML]);
    ok(lineOf(bl, 'stu1') === '🔗 <' + HTML('stu1') + '|GCal>', 'a studio session: "🔗 GCal" - the booking\'s own link, no Meet', lineOf(bl, 'stu1'));
    ok(lineOf(bl, 'mtg1') === '🔗 <' + eid('mtg1', 'guest@example.com') + '|GCal> • <' + MEET + '|Google Meet>', 'your meeting, you on its guest list: your own copy, then Google Meet', lineOf(bl, 'mtg1'));
    ok(lineOf(bl, 'inv1') === '🔗 <' + eid('inv1', 'guest.alt@example.com') + '|GCal> • <' + MEET + '|Google Meet>', 'invited (by Alt email): your own copy, then Google Meet', lineOf(bl, 'inv1'));
    ok(lineOf(bl, 'noh1') === '🔗 <' + eid('noh1', CAL) + '|GCal>', 'no link from Google: the booking\'s link built from its id', lineOf(bl, 'noh1'));
    ok(['stu1', 'mtg1', 'inv1', 'noh1'].every(id => !/📞|Google Meet|GCal/.test(secOf(bl, id))), 'the details carry no links any more (no "📞 Go to Google Meet" line)', ['mtg1', 'inv1'].map(id => secOf(bl, id)));
    ok(order(bl, 'stu1') === 'bk,bkn,bka' && order(bl, 'inv1') === 'bk,bkn,rsvp,rsvp', 'the line under the details, above the buttons / the RSVP', [order(bl, 'stu1'), order(bl, 'inv1')]);
    ok(bl.filter(b => /^bkn_/.test(b.block_id || '')).every(b => b.type === 'context'), 'a context block (Slack\'s small text)');
  }
  const a = (await rmb([STUDIO, MYMEET, INV, NOHTML])).blocks, b = (await mine([STUDIO, MYMEET, INV, NOHTML]))[0].blocks;
  ok(['stu1', 'mtg1', 'inv1', 'noh1'].every(id => lineOf(a, id) === lineOf(b, id) && secOf(a, id) === secOf(b, id)), 'typed and button lists: the same details and the same links line');
  ok(/unfurl_links: false, unfurl_media: false/.test(node(MAIN, 'Send Mine').parameters.jsonBody) && /unfurl_links: false/.test(node(SI, 'Post List').parameters.jsonBody), 'no link preview boxes under either list');

  console.log('Slack\'s 50 blocks - every booking still listed');
  const own = n => Array.from({ length: n }, (_, i) => ev('o' + i, '2026-12-' + (14 + (i % 7))));
  let r = (await rmb(own(14))).blocks;
  ok(r.filter(x => /^bkn_/.test(x.block_id || '')).length === 14 && r.length <= 50, '14 bookings in the week: each with its small line, ' + r.length + ' blocks', r.length);
  r = (await rmb(own(20))).blocks;
  ok(r.filter(x => /^bk_/.test(x.block_id || '')).length === 20 && !r.some(x => /^bkn_/.test(x.block_id || '')) && /\n🔗 <[^|]+\|GCal>$/.test(secOf(r, 'o0')) && r.length <= 50,
     '20 bookings: all 20 listed, the links in the text instead (would be 60+ blocks), ' + r.length + ' blocks', [r.length, secOf(r, 'o0')]);
  const inv = Array.from({ length: 20 }, (_, i) => ev('v' + i, '2026-12-' + (14 + (i % 7)), { description: 'Booked by: Other Person | ref: UOTHER1', attendees: [{ email: ROOM, resource: true }, { email: 'guest@example.com' }] }));
  r = (await rmb(inv)).blocks;
  ok(r.length <= 50 && r.some(x => x.type === 'context' && /Showing the first 14 of 20/.test(JSON.stringify(x))), '20 invitations (3 blocks each even without the line): 14 shown and "Showing the first 14 of 20" - v112 sent 66 blocks, which Slack refuses', r.length);
  const m = await mine(own(45));
  ok(m.every(x => x.blocks.length <= 50) && m.reduce((s, x) => s + x.blocks.filter(y => /^bkn_/.test(y.block_id || '')).length, 0) === 45, 'typed: 45 bookings over ' + m.length + ' messages, every one with its line, each within 50', m.map(x => x.blocks.length));

  console.log('the line goes with its booking (block bkn_<id>, as the Booked card\'s length note)');
  ok(/x\.block_id !== 'bka_' \+ b\.id && x\.block_id !== 'bkn_' \+ b\.id/.test(code(SI, 'After Cancel')), 'cancelled: After Cancel takes bkn_ off with the buttons');
  ok(/blocks\.findIndex\(x => x\.block_id === 'bkn_' \+ old\); if \(k !== -1\) blocks\.splice\(k, 1\)/.test(code(SI, 'Fix Message')), 'changed: Fix Message takes the old line off (the Changed card has its own GCal / Meet lines)');
  for (const n of ['Restore Message', 'Restore Asked']) {
    const restoreRow = new Function(code(SI, n).match(/function restoreRow\(now, orig, id\) \{[\s\S]*?return out; \}/)[0] + '\nreturn restoreRow;')();
    const orig = [{ block_id: 'bk_x' }, { block_id: 'bkn_x' }, { block_id: 'bka_x' }], now = [{ block_id: 'bk_x' }, { block_id: 'bkw_x' }, { block_id: 'bkn_x' }];
    ok(JSON.stringify(restoreRow(now, orig, 'x')) === JSON.stringify(orig), n + ': a change that did not go through puts the row back with its line');
  }
  const processing = new Function(code(SI, 'Mark Changing').match(/function processing\(blocks, id, line\) \{[\s\S]*?\n  return out;\n\}/)[0] + '\nreturn processing;')();
  ok(JSON.stringify(processing(a, 'stu1', 'Changing…').map(x => x.block_id).filter(x => /stu1$/.test(x || ''))) === '["bk_stu1","bkw_stu1","bkn_stu1"]', 'while it is being changed: the details, "⏳ …", the links line (buttons hidden)');

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
