// main v304: Build Reply turns Room Availability's day layout into a grid (Howard, 10 Dec). node scripts/sim-day-grid.js [main]
const fs = require('fs'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'workflows', fs.readdirSync(path.join(__dirname, '..', 'workflows')).filter(f => /^project-jessie-v\d+\.json$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]).pop());
const wf = JSON.parse(fs.readFileSync(file, 'utf8'));
const code = wf.nodes.find(n => n.name === 'Build Reply').parameters.jsCode;
function run(output, trig) {
  const nodes = { 'Guard Probe': { output }, 'Gate Context': { datesInMessage: '' }, 'Booked For': {}, 'Slack Trigger': { text: trig || 'is studio f free today' } };
  const $ = n => ({ first: () => ({ json: nodes[n] }) });
  const $input = { first: () => ({ json: { output } }) };
  return new Function('$', '$input', code)($, $input)[0].json;
}
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const day = '🗓️ December 10 (Thursday)\n\n✅ Free all day:\nStudios 3, 7, C, and M.\n\n'
  + ['Studio 1: booked 9:00 AM – 9:00 PM', 'Studio 2: booked 9:00 AM – 10:00 PM', 'Studio 4: booked 10:00 AM – 8:00 PM', 'Studio 5: booked 1:00 PM – 11:00 PM',
     'Studio 6: booked 1:00 PM – 8:00 PM', 'Studio 8: booked 10:00 AM – 1:00 PM', 'Studio A: booked 9:00 AM – 9:00 PM', 'Studio B: booked 9:00 AM – 10:00 PM',
     'Studio D: booked 1:00 PM – 8:00 PM', 'Studio E: booked 9:00 AM – 6:00 PM', 'Studio F: booked 9:00 AM – 12:00 PM and 5:00 PM – 9:00 PM', 'M2: booked 8:00 AM – 3:30 PM']
     .map(x => '⚠️ ' + x + ', free the rest of the day.').join('\n');
// 1. the screenshot's day
let r = run(day), b = r.reply.blocks;
ok(b[0].text.text === '🗓️ *Thursday, December 10*', 'day heading: ' + b[0].text.text);
ok(b[1].text.text === '✅ *Free all day*\nStudios 3, 7, C, and M.', 'free block: ' + JSON.stringify(b[1].text.text));
ok(b[2].text.text === '⚠️ *Booked* – free outside these times', 'booked heading');
const V305 = /v305: grouped by kind/.test(code);   // v305: Studios, then M booths, each labelled when both are there
const FB = b.filter(x => x.fields);
ok(V305 ? FB.map(x => x.fields.length).join() === '10,1,1' && b[3].type === 'context' && b[3].elements[0].text === 'Studios' && b.some(x => x.type === 'context' && x.elements[0].text === 'M booths')
  : FB.map(x => x.fields.length).join() === '10,2', 'fields: ' + FB.map(x => x.fields.length).join());
const cells = FB.flatMap(x => x.fields).map(f => f.text);
ok(cells[0] === '*Studio 1*\n9 AM – 9 PM', cells[0]);
ok(cells[3] === '*Studio 5*\n1 – 11 PM', cells[3]);
ok(cells[10] === '*Studio F*\n9 AM – 12 PM, 5 – 9 PM', cells[10]);
ok(cells[11] === '*M2*\n8 AM – 3:30 PM', cells[11]);
ok(b[b.length - 1].type === 'actions' && b.length === (V305 ? 9 : 6), 'buttons last, ' + b.length + ' blocks');
ok(r.reply.text === r.output && r.output === day, 'notification text unchanged');
ok(b.every(x => x.type !== 'section' || !x.fields || x.fields.every(f => f.text.length < 2000)), 'field size');
// 2. several days, a divider between them, a kept closing question
const two = day + '\n\n\n' + day.replace('December 10 (Thursday)', 'December 11 (Friday)') + '\n\nAnything else?';
b = run(two).reply.blocks;
ok(b.filter(x => x.type === 'divider').length === 1, 'one divider');
ok(b.filter(x => x.text && /^🗓️/.test(x.text.text)).map(x => x.text.text).join('|') === '🗓️ *Thursday, December 10*|🗓️ *Friday, December 11*', 'two headings');
ok(b[b.length - 2].text && b[b.length - 2].text.text === 'Anything else?', 'closing question kept after the grid');
// 3. a day with no free-all-day rooms, and nothing booked part-day -> unchanged
b = run('🗓️ December 10 (Thursday)\n\n⚠️ M2: booked 8:00 AM – 3:00 PM, free the rest of the day.').reply.blocks;
ok(b.length === 4 && b[2].fields.length === 1, 'only booked rooms');
const plain = '🗓️ December 10 (Thursday)\n\n✅ Free all day:\nStudios 3, 7, C, and M.';
b = run(plain).reply.blocks;
ok(b.length === 2 && b[0].text.text === plain, 'no part-day rooms -> as before');
// 4. other replies untouched
for (const t of ['⚠️ Studio 7 is booked 1:00 PM – 3:00 PM (X) - free the rest of the day.', 'Use *Book a room* or *My bookings* below.', '✅ Studio C is free all day.']) {
  b = run(t).reply.blocks; ok(b.length === 2 && b[0].text.text === t, 'untouched: ' + t);
}
// 5. too many blocks -> old layout
let many = ''; for (let i = 1; i <= 14; i++) many += (i > 1 ? '\n\n\n' : '') + day.replace('December 10', 'December ' + (i + 9));
b = run(many).reply.blocks; ok(!b.some(x => x.fields), 'over 45 blocks falls back');
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed  (' + path.basename(file) + ')');
process.exit(fail ? 1 : 0);
