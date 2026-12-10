// Slack Interactions v103 (Howard, 10 Dec): My bookings ends with its own Book a room row. node scripts/sim-my-book-button.js [si]
const fs = require('fs'), path = require('path');
const W = path.join(__dirname, '..', 'workflows');
const file = process.argv[2] || path.join(W, fs.readdirSync(W).filter(f => /^slack-interactions-v\d+\.json$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]).pop());
const code = JSON.parse(fs.readFileSync(file, 'utf8')).nodes.find(n => n.name === 'Render My Bookings').parameters.jsCode;
const ME = 'UTEST0001';
function run(items) {
  const nodes = { 'My Window': { user: ME, channel: 'D1', ts: '1.1', page: false, start: '2026-12-10', end: '2026-12-17' }, 'Read Cache 4': null };
  const $ = n => ({ first: () => ({ json: nodes[n] || {} }), all: () => [] });
  const $input = { first: () => ({ json: { items } }) };
  return new Function('$', '$input', code)($, $input)[0].json;
}
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const ev = (id, d, title) => ({ id, summary: title, start: { dateTime: d + 'T09:00:00+08:00' }, end: { dateTime: d + 'T12:00:00+08:00' },
  description: 'Booked by: Test Person | ref: ' + ME + ' | Dept: Music', attendees: [{ email: 'x@resource.calendar.google.com', resource: true, displayName: 'KDC Plaza-Top Level-Studio F (12)', responseStatus: 'accepted' }] });
for (const [label, items] of [['two bookings', [ev('a1', '2026-12-10', 'PROJ / HL'), ev('a2', '2026-12-11', 'PROJ2 / HL')]], ['an empty week', []]]) {
  const r = run(items), b = r.blocks, last = b[b.length - 1];
  ok(last.type === 'actions' && last.block_id === 'my_book', label + ': last block is my_book');
  ok(last.elements.length === 1 && last.elements[0].action_id === 'open_book' && last.elements[0].style === 'primary' && last.elements[0].value === 'menu'
     && last.elements[0].text.text === 'Book a room', label + ': green Book a room, value menu');
  const nav = b.findIndex(x => x.block_id === 'my_nav'); ok(nav !== -1 && nav < b.length - 1, label + ': below the date navigation');
  ok(b.every(x => { const ids = (x.elements || []).map(e => e.action_id).filter(Boolean); return new Set(ids).size === ids.length; }), label + ': no action_id twice in a block (gotcha 42)');
  ok(b.flatMap(x => x.elements || []).filter(e => e.action_id === 'open_book').length === 1, label + ': one Book a room');
  ok(b.length <= 50, label + ': under 50 blocks');
}
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed  (' + path.basename(file) + ')');
process.exit(fail ? 1 : 0);
