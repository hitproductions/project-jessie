#!/usr/bin/env node
// My bookings: an invitation has no "You're invited" line - its RSVP line and buttons say it (Slack Interactions v115's Render
// My Bookings, main v312's Mine Reply; Howard, 14 Dec).
//   node scripts/sim-no-invited-label.js [slack-interactions v115] [main v312]
// Every name, email, Slack id and event id here is made up.
const fs = require('fs');
const L = (p, d) => JSON.parse(fs.readFileSync(p || d, 'utf8'));
const SI = L(process.argv[2], 'workflows/slack-interactions-v115.json'), MAIN = L(process.argv[3], 'workflows/project-jessie-v312.json');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 600))); } };
const code = (w, n) => w.nodes.find(x => x.name === n).parameters.jsCode;
const wrap = a => ({ first: () => a[0] || { json: {} }, all: () => a });
const run = (w, name, input, outs) => new Function('$', '$input', 'return (async function(){' + code(w, name) + '\n}).call(this);').call({ helpers: {} },
  n => { if (!(n in outs)) throw new Error('not run: ' + n); return wrap(outs[n]); }, wrap(input));
const CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com', ROOM = 'c_1886t6cjgrq0ihgpime01uibcqsg6@resource.calendar.google.com', MEET = 'https://meet.google.com/abc-defg-hij';
const ME = { Name: 'Guest Person', Initials: 'GP', 'Slack User ID': 'UGUEST1', Email: 'guest@example.com' };
const ev = (id, day, o) => Object.assign({ id, status: 'confirmed', summary: 'LIKHA - ' + id, start: { dateTime: day + 'T10:00:00+08:00' }, end: { dateTime: day + 'T13:00:00+08:00' },
  organizer: { email: CAL, self: true }, location: 'KDC Plaza-Top Level-Likha (Big Room) (1)', attendees: [{ email: ROOM, resource: true, displayName: 'KDC Plaza-Top Level-Likha (Big Room) (1)' }] }, o || {});
const INV = ev('inv1', '2026-12-17', { hangoutLink: MEET, description: 'Booked by: Other Person | ref: UOTHER1 | Type: Internal\nSType: Meeting',
  attendees: [{ email: ROOM, resource: true }, { email: 'guest@example.com', responseStatus: 'accepted' }] });
const MINE = ev('mine1', '2026-12-16', { description: 'Booked by: Guest Person | ref: UGUEST1\nSType: VO Recording' });
const ENG = ev('eng1', '2026-12-18', { description: 'Booked by: Other Person | ref: UOTHER1 | Engineer: Guest Person | team: UGUEST1\nSType: VO Recording' });
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: [], sessionTypes: [], bookers: [{ id: 'r1', fields: ME }] }) } }];
(async () => {
  const si = (await run(SI, 'Render My Bookings', [{ json: { items: [MINE, INV, ENG] } }], { 'My Window': [{ json: { user: 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1' } }], 'Read Cache 4': cache }))[0].json.blocks;
  const mn = (await run(MAIN, 'Mine Reply', [{ json: { items: [MINE, INV, ENG] } }], { 'Mine Check': [{ json: { mineCheck: { user: 'UGUEST1', start: '2026-12-14', end: '2026-12-21', channel: 'D1', week: true } } }],
    'Get Booker': [{ json: { id: 'rec0', fields: ME } }], 'All Bookers': [{ json: { fields: ME } }] }))[0].json.blocks;
  for (const [label, bl] of [['Slack Interactions v115 - the My bookings button', si], ['main v312 - typed "my bookings"', mn]]) {
    console.log(label);
    const sec = id => bl.find(b => b.block_id === 'bk_' + id).text.text;
    ok(!/invited/i.test(sec('inv1')) && /^\*LIKHA - inv1\*\nThu, Dec 17 · 10:00 AM – 1:00 PM · Likha • 📞 <https:\/\/meet\.google\.com\/abc-defg-hij\|GMeet>$/.test(sec('inv1')), 'an invitation: the title and the date line only - no "You’re invited"', sec('inv1'));
    const ids = bl.map(b => b.block_id || '').filter(x => /inv1$/.test(x));
    ok(ids.join() === 'bk_inv1,rsvp_q~inv1,rsvp~inv1' && bl.find(b => b.block_id === 'rsvp_q~inv1').elements[0].text === '*RSVP:* ✅ Attending', 'its RSVP line and buttons right under it', ids);
    if (bl === si) ok(/_You’re engineering_/.test(sec('eng1')) || /_You’re on the team_/.test(sec('eng1')), 'the other row notes stay ("You’re engineering" - the button\'s list only, as before)', sec('eng1'));
  }
  ok(['inv1', 'mine1'].every(id => si.find(b => b.block_id === 'bk_' + id).text.text === mn.find(b => b.block_id === 'bk_' + id).text.text), 'typed and button lists: the same text on your booking and the invitation');
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
