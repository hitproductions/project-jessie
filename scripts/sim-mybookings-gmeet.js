#!/usr/bin/env node
// My bookings: the Meet on the date line - "Thu, Dec 17 · 10:00 AM – 11:00 AM · Likha • 📞 GMeet" - and no GCal link (Slack
// Interactions v114's Render My Bookings, main v311's Mine Reply; replaces v113 / v310's small "🔗 GCal • Google Meet" line).
//   node scripts/sim-mybookings-gmeet.js [slack-interactions v114] [main v311]
// Every name, email, Slack id and event id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v114.json'), MAIN = L(process.argv[3], 'workflows/project-jessie-v311.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const node = (w, n) => w.nodes.find(x => x.name === n);
const code = (w, n) => node(w, n).parameters.jsCode;
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + code(w, name) + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', ROOM = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com', MEET = 'https://meet.google.com/abc-defg-hij';
const ME = { Name: 'Guest Person', Initials: 'GP', 'Slack User ID': 'UGUEST1', Email: 'guest@example.com', 'Alt email': 'guest.alt@example.com' };
const ev = (id, day, o) => Object.assign({ id, status: 'confirmed', summary: 'BOOKING ' + id, htmlLink: 'https://www.google.com/calendar/event?eid=abc', start: { dateTime: day + 'T10:00:00+08:00' }, end: { dateTime: day + 'T11:00:00+08:00' },
  organizer: { email: CAL, self: true }, location: 'KDC Plaza-Top Level-Likha (Big Room) (1)', description: 'Booked by: Guest Person | ref: UGUEST1\nSType: VO Recording', attendees: [{ email: ROOM, resource: true, displayName: 'KDC Plaza-Top Level-Likha (Big Room) (1)' }] }, o || {});
const STUDIO = ev('stu1', '2026-12-15');
const MYMEET = ev('mtg1', '2026-12-16', { hangoutLink: MEET, description: 'Booked by: Guest Person | ref: UGUEST1 | Type: Internal\nSType: Meeting\n\nNotes: bring the scripts',
  attendees: [{ email: ROOM, resource: true }, { email: 'guest@example.com', responseStatus: 'accepted' }] });
const INV = ev('inv1', '2026-12-17', { hangoutLink: MEET, description: 'Booked by: Other Person | ref: UOTHER1 | Type: Internal\nSType: Meeting',
  attendees: [{ email: ROOM, resource: true }, { email: 'guest.alt@example.com', responseStatus: 'accepted' }] });
const BADMEET = ev('bad1', '2026-12-18', { hangoutLink: 'https://example.com/meet' });
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: [], sessionTypes: [], bookers: [{ id: 'r1', fields: ME }] }) } }];
const rmb = async items => (await run(SI, 'Render My Bookings', [{ json: { items } }], { 'My Window': [{ json: { user: 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1' } }], 'Read Cache 4': cache }))[0].json;
const mine = async items => (await run(MAIN, 'Mine Reply', [{ json: { items } }], { 'Mine Check': [{ json: { mineCheck: { user: 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1', week: true } } }],
  'Get Booker': [{ json: { id: 'rec0', fields: ME } }], 'All Bookers': [{ json: { fields: ME } }] })).map(x => x.json);
const sec = (bl, id) => bl.find(b => b.block_id === 'bk_' + id).text.text;
const line2 = (bl, id) => sec(bl, id).split('\n')[1];

(async () => {
  for (const [label, get] of [['Slack Interactions v114 - the My bookings button', async it => (await rmb(it)).blocks], ['main v311 - typed "my bookings"', async it => (await mine(it))[0].blocks]]) {
    console.log(label);
    const bl = await get([STUDIO, MYMEET, INV, BADMEET]);
    ok(/ · 10:00 AM – 11:00 AM( · [^•]+)? • 📞 <https:\/\/meet\.google\.com\/abc-defg-hij\|GMeet>$/.test(line2(bl, 'mtg1')), 'a meeting with a Meet: "… • 📞 GMeet" at the end of the date line', line2(bl, 'mtg1'));
    ok(/ • 📞 <https:\/\/meet\.google\.com\/abc-defg-hij\|GMeet>$/.test(line2(bl, 'inv1')) && (/\n_You’re invited_$/.test(sec(bl, 'inv1')) || !/invited/.test(sec(bl, 'inv1'))), 'invited: the same (then "You’re invited" before SI v115 / main v312)', sec(bl, 'inv1'));
    ok(/^📝 bring the scripts$/.test(sec(bl, 'mtg1').split('\n')[2] || ''), 'the note stays on its own line under it', sec(bl, 'mtg1'));
    ok(!/📞|GMeet|GCal|🔗/.test(sec(bl, 'stu1')) && !/📞|GMeet/.test(sec(bl, 'bad1')), 'no Meet (or not a Google Meet link): nothing added', [sec(bl, 'stu1'), sec(bl, 'bad1')]);
    ok(!JSON.stringify(bl).includes('GCal') && !bl.some(b => /^bkn_/.test(b.block_id || '')) && !/Go to/.test(JSON.stringify(bl)), 'no GCal link, no small links line, no "Go to Google Meet" line');
  }
  const a = (await rmb([STUDIO, MYMEET, INV, BADMEET])).blocks, b = (await mine([STUDIO, MYMEET, INV, BADMEET]))[0].blocks;
  ok(['stu1', 'mtg1', 'inv1', 'bad1'].every(id => sec(a, id) === sec(b, id)), 'typed and button lists: the same text on every row');

  console.log('Slack\'s 50 blocks');
  const own = n => Array.from({ length: n }, (_, i) => ev('o' + i, '2026-12-' + (14 + (i % 7))));
  let r = (await rmb(own(20))).blocks;
  ok(r.filter(x => /^bk_/.test(x.block_id || '')).length === 20 && r.length <= 50, '20 bookings in the week: all 20 listed, ' + r.length + ' blocks', r.length);
  const inv = Array.from({ length: 20 }, (_, i) => ev('v' + i, '2026-12-' + (14 + (i % 7)), { description: 'Booked by: Other Person | ref: UOTHER1', attendees: [{ email: ROOM, resource: true }, { email: 'guest@example.com' }] }));
  r = (await rmb(inv)).blocks;
  ok(r.length <= 50 && /Showing the first 14 of 20/.test(JSON.stringify(r)), '20 invitations: 14 shown, "Showing the first 14 of 20" (v110-v112 sent 66 blocks)', r.length);
  const m = await mine(own(45));
  ok(m.map(x => x.blocks.filter(y => /^bk_/.test(y.block_id || '')).length).join() === '20,20,5' && m.every(x => x.blocks.length <= 50), 'typed: 20 a message again (as v303-v309)', m.map(x => x.blocks.length));
  ok(/unfurl_links: false, unfurl_media: false/.test(node(MAIN, 'Send Mine').parameters.jsonBody), 'typed list: still no link preview boxes');

  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
