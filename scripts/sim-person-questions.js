#!/usr/bin/env node
// main v306 (10 Dec), through the real Gate Context, Menu Check, Booked For, Form Offer, Change Offer, Mine Check, Schedule Check,
// Schedule Reply and Facts Check (sim-schedule.js's harness and calendar, sim-room-facts.js's rooms):
//  PENDING 167 - "does Lito have any bookings today?" -> that person's bookings in code, read-only: made (ref:), on (team:),
//                engineer / arranger, made by hand (creator), initials on a hand-made title; never the note; follow-ups; who is
//                which when a first name is shared; booking requests / rooms / groups / my bookings unchanged.
//  usage report - "change my booking to whole-day in M7" -> the new time is all day (not a title word);
//                 "Meron bang apogee sa studio F?" / "is there a symphony in studio 8?" -> Facts Check's one-room answer.
//   node scripts/sim-person-questions.js [main v306] [main v305]
const fs = require('fs'), path = require('path');
const MAINF = process.argv[2] || 'workflows/project-jessie-v306.json', OLDF = process.argv[3] || 'workflows/imported/project-jessie-v305-imported.json';
const load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
if (!/PENDING 167/.test(JSON.stringify(load(MAINF).nodes))) { console.log('0 ok, 0 failed (older build: main v306 not in it)'); process.exit(0); }
// sim-schedule.js's harness (turn), for any build
const harness = f => { let src = fs.readFileSync(path.join(__dirname, 'sim-schedule.js'), 'utf8');
  src = src.replace(/^#!.*\n/, '').slice(0, src.indexOf('\n(async') - (src.startsWith('#!') ? src.indexOf('\n') + 1 : 0));
  return new Function('require', 'process', src + '\nreturn { turn, STAFF, MAIN };')(m => require(m.startsWith('./') ? path.join(__dirname, m) : m), { argv: ['', '', f], exit: () => {} }); };
const factsOf = f => { let src = fs.readFileSync(path.join(__dirname, 'sim-room-facts.js'), 'utf8');
  src = src.replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf("console.log('Facts Check"));
  return new Function('require', 'process', src + '\nreturn facts;')(require, { argv: ['', '', f], exit: () => {} }); };
const H = harness(MAINF), H0 = harness(OLDF), facts = factsOf(MAINF), facts0 = factsOf(OLDF);
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 700))); } };
const bot = (bid, ts) => ({ ts: ts || '1796099990.1', bot_id: 'B1', text: 'list', blocks: [{ type: 'section', block_id: bid, text: { type: 'mrkdwn', text: 'x' } }] });

(async () => {
  console.log('PENDING 167 - a person\'s bookings');
  let o = await H.turn('Does Lito have any bookings today?');
  ok(o.path === 'schedule' && o.sc.mode === 'person' && o.sc.people.length === 1 && o.sc.people[0].name === 'Lito Test' && o.sc.start === '2026-12-01' && o.sc.end === '2026-12-02',
    'Howard\'s question shape: Lito, today', o.sc);
  ok(/🗓️ \*Lito Test – Tuesday, December 1\*/.test(o.all) && /• All day · \*M2\* · M2 - Lito/.test(o.all) && /• 9 AM – 9 PM · \*Studio B \+ Studio 2\* · NETDS-BAHA \/ LT · engineer/.test(o.all),
    'his M2 (booked by him) and the dubbing he engineers (team:), each one line', o.all);
  ok(!/Likha|Marketing|PANDA/.test(o.all), 'nobody else\'s bookings that day', o.all);
  ok(o.msgs[0].blocks[0].block_id === 'schp|U6|2026-12-01|2026-12-02' && /open_book/.test(JSON.stringify(o.msgs[o.msgs.length - 1].blocks)), 'header keeps who and the day; Book a room / My bookings at the end', o.msgs[0].blocks[0].block_id);
  o = await H.turn('does lito have bookings tomorrow?');
  ok(/• 9 AM – 12 PM · \*Studio 4\* · EDIT - LT\n/.test(o.all + '\n') && /NET \| PANDA \| JX · engineer/.test(o.all), 'tomorrow: the one he made by hand (creator, alt email) and one he engineers', o.all);
  ok(!/secret note words/.test(o.all) && !/Declined room|New Event/.test(o.all), 'never the note; nobody else\'s, no room-less events', o.all);
  o = await H.turn('what does mara have this week?');
  ok(o.sc.mode === 'person' && o.sc.people[0].name === 'Mara Test' && /\*Tue, Dec 1\*/.test(o.all) && /LIKHA - Team meeting/.test(o.all) && /\*Fri, Dec 4\*/.test(o.all),
    '"Goes by Mara", this week, day by day', o.all);
  o = await H.turn('what does mara have?');
  ok(o.sc.mode === 'person' && o.sc.defaulted && /The rest of this week/.test(JSON.stringify(o.msgs)), 'no dates: the rest of this week, said under it', o.sc);
  o = await H.turn('is LT booked tomorrow?');
  ok(o.sc.mode === 'person' && o.sc.people[0].name === 'Lito Test', 'initials typed in capitals (LT)', o.sc);
  o = await H.turn('is lt booked tomorrow?');
  ok(o.sc.mode !== 'person', 'lowercase "lt" is not taken as initials', o.sc);
  o = await H.turn('may booking ba si lito bukas?');
  ok(o.sc.mode === 'person' && o.sc.start === '2026-12-02' && o.sc.end === '2026-12-03', 'Taglish: "may booking ba si lito bukas" - Lito, tomorrow (not the month of May)', o.sc);
  o = await H.turn('nasaan si lito ngayon? may sched ba siya');
  ok(o.sc.mode === 'person' && o.sc.start === '2026-12-01', '"ngayon" = today', o.sc);
  o = await H.turn('where is lito tomorrow?');
  ok(o.sc.mode === 'person' && o.sc.start === '2026-12-02', '"where is Lito tomorrow"', o.sc);
  o = await H.turn('do lito and mara have bookings today?');
  ok(o.sc.people.map(p => p.name).join() === 'Lito Test,Mara Test' && /\*Lito Test\*\n/.test(o.all) && /\*Mara Test\*\n/.test(o.all), 'two people: a part each, named', o.all);
  o = await H.turn('does mara have bookings on dec 5?');
  ok(/Nothing booked for Mara that day\./.test(o.all), 'nothing that day: said in one line', o.all);

  console.log('PENDING 167 - follow-ups');
  o = await H.turn('tomorrow?', [bot('schp|U6|2026-12-01|2026-12-02')]);
  ok(o.sc.mode === 'person' && o.sc.people[0].name === 'Lito Test' && o.sc.start === '2026-12-02', '"tomorrow?" after Lito\'s list -> Lito tomorrow', o.sc);
  o = await H.turn('what about mara?', [bot('schp|U6|2026-12-02|2026-12-03')]);
  ok(o.sc.mode === 'person' && o.sc.people[0].name === 'Mara Test' && o.sc.start === '2026-12-02' && o.sc.end === '2026-12-03', '"what about Mara?" -> Mara, the same day', o.sc);
  o = await H.turn('next week please', [bot('schq|M6|')]); const o0 = await H0.turn('next week please', [bot('schq|M6|')]);
  ok(o.path === o0.path && (!o.sc || (o.sc.mode !== 'person' && o.sc.rooms.join() === (o0.sc || {}).rooms.join())), 'after a room schedule, a date goes where it did in v305', [o.path, o0.path]);

  console.log('PENDING 167 - who, when it is not clear');
  H.STAFF.push({ Name: 'Nilo Alpha', Initials: 'NA', 'Slack User ID': 'UN1', Department: ['Music'] }, { Name: 'Nilo Beta', Initials: 'NB', 'Slack User ID': 'UN2', Department: ['Music'] },
    { Name: 'May Gamma', Initials: 'MG', 'Slack User ID': 'UM1', Department: ['Marketing'] });
  o = await H.turn('does nilo have bookings today?');
  ok(o.sc.mode === 'person' && o.sc.ambiguous && /Which Nilo\?/.test(o.all) && /\*Nilo Alpha\*, \*Nilo Beta\*/.test(o.all) && !/Nothing booked/.test(o.all), 'a shared first name -> "Which Nilo?" with both full names', o.all);
  o = await H.turn('does nilo beta have bookings today?');
  ok(o.sc.people.length === 1 && o.sc.people[0].name === 'Nilo Beta', 'the full name settles it', o.sc);
  o = await H.turn('may booking ba si lito bukas?');
  ok(o.sc.people.map(p => p.name).join() === 'Lito Test', 'lowercase "may" is not May Gamma', o.sc.people);
  o = await H.turn('does May have bookings today?');
  ok(o.sc.mode === 'person' && o.sc.people[0].name === 'May Gamma', '"May" typed with a capital is her', o.sc);
  H.STAFF.splice(-3, 3);

  console.log('PENDING 167 - unchanged');
  o = await H.turn('book studio 4 for lito tomorrow 2-5pm'); ok(o.path === 'form offer', 'a booking for Lito -> the form, as before', o.path);
  o = await H.turn('who is booked at m6 this week'); ok(o.path === 'schedule' && o.sc.mode !== 'person' && o.sc.rooms.join() === 'M6', 'a room\'s schedule, as before', o.sc);
  o = await H.turn('is studio F free tomorrow?'); ok(o.sc && o.sc.mode === 'board', 'a room\'s availability -> the room board', o.sc);
  o = await H.turn('do I have bookings today?'); ok(o.path === 'mine', 'my bookings, as before', o.path);
  o = await H.turn('change lito\'s booking to 3pm'); ok(o.path !== 'schedule', 'a change naming someone is not a person list', o.path);
  o = await H0.turn('Does Lito have any bookings today?'); ok(o.path === 'later (facts / agent)', 'v305: to the AI (the 4 Dec answer)', o.path);

  console.log('Usage report - "whole day" on a typed change');
  o = await H.turn('Can you change my booking to whole-day in M7?');
  ok(o.path === 'change offer' && o.co.words.length === 0 && o.co.n.s === '00:00' && o.co.n.e === '00:00' && o.co.n.r === 'M7', '"whole-day in M7" -> all day in M7, no title words', o.co);
  o = await H.turn('can you change my booking to whole day in M7');
  ok(o.co.words.length === 0 && o.co.n.s === '00:00' && o.co.n.e === '00:00', '"whole day" too', o.co);
  o = await H.turn('change my m7 booking to full day'); ok(o.co.n.s === '00:00' && o.co.n.e === '00:00', '"full day"', o.co);
  o = await H.turn('move my booking to 3pm'); ok(o.co.n.s === '15:00' && o.co.n.e === undefined, 'a time typed: as before', o.co);
  o = await H0.turn('Can you change my booking to whole-day in M7?'); ok(o.co.words.join() === 'whole-day', 'v305: "whole-day" searched as a title (the miss)', o.co.words);

  console.log('Usage report - gear questions in Taglish');
  let f = facts('Meron bang apogee sa studio F?');
  ok(f.factsCheck.go && f.factsCheck.term === 'apogee' && /^Airtable doesn’t list \*apogee\* for \*Studio F\*\./.test(f.factsCheck.text), 'the 3 Nov question: answered first, from Airtable', f.factsCheck);
  f = facts('may symphony ba sa studio 8?');
  ok(f.factsCheck.go && /^\*Studio 8\* has symphony:/.test(f.factsCheck.text), '"may symphony ba sa studio 8" -> has it', f.factsCheck.text);
  f = facts('is there a symphony in studio 8?');
  ok(f.factsCheck.go && /^\*Studio 8\* has symphony:/.test(f.factsCheck.text), '"is there a symphony in studio 8"', f.factsCheck.text);
  f = facts('meron bang mac studio sa studio 7 po');
  ok(f.factsCheck.go && /^\*Studio 7\* has mac studio:/.test(f.factsCheck.text), '"meron bang mac studio sa studio 7 po"', f.factsCheck.text);
  f = facts('may i record in studio F?');
  ok(!f.factsCheck.go || !f.factsCheck.term, '"may I record in studio F" is not a gear question', f.factsCheck);
  f = facts('does studio F have an apogee?');
  ok(f.factsCheck.go && f.factsCheck.term === 'apogee', 'English, as before', f.factsCheck);
  f = facts0('Meron bang apogee sa studio F?');
  ok(!f.factsCheck.go, 'v305: to the AI (the miss)', f.factsCheck);

  console.log('\n' + pass + ' ok, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
