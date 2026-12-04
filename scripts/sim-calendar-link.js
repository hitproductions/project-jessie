#!/usr/bin/env node
// Book Session v129 + Slack Interactions v76 (9 Nov, Howard): "Check your booking in Google Calendar" with the event's link on the
// Booked card (form and DM). Usage: node scripts/sim-calendar-link.js [book-session] [slack-interactions]
const fs = require('fs');
const bs = JSON.parse(fs.readFileSync(process.argv[2] || 'workflows/book-session-v129.json', 'utf8'));
const si = JSON.parse(fs.readFileSync(process.argv[3] || 'workflows/slack-interactions-v76.json', 'utf8'));
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok    ' + m); } else { fail++; console.log('  FAIL  ' + m + (d === undefined ? '' : '  :: ' + JSON.stringify(d).slice(0, 500))); } };
const jsOf = (wf, n) => wf.nodes.find(x => x.name === n).parameters.jsCode;
async function run(wf, name, input, outs) {
  const $ = n => { if (outs[n] === undefined) { const e = () => { throw new Error(n + ' not executed'); }; return { first: e, all: e }; }
    return { first: () => (outs[n] || [])[0], all: () => outs[n] || [] }; };
  const $input = { first: () => input[0], all: () => input };
  return new Function('$', '$input', 'return (async function(){' + jsOf(wf, name) + '\n}).call(this);').call({ helpers: {} }, $, $input);
}
const j1 = async (...a) => (await run(...a))[0].json;
const CAL = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com';
(async () => {
  console.log('Book Session v129: Verify passes the link on');
  const REQ = { start_iso: '2026-11-12T14:00:00+08:00', end_iso: '2026-11-12T16:00:00+08:00' };
  const CC = { final_start: REQ.start_iso, final_end: REQ.end_iso, duration_note: '' };
  const ev = { id: 'abc123def', summary: 'SONG / Jem Lim / MV', start: { dateTime: REQ.start_iso }, end: { dateTime: REQ.end_iso }, attendees: [],
    htmlLink: 'https://www.google.com/calendar/event?eid=YWJjMTIzZGVmIGNfcmU1bWNyZzlvbTBtYWNwOWRvcWhsc2k4M2dAZw' };
  const outs = { 'When Executed by Another Workflow': [{ json: REQ }], 'Check Conflicts': [{ json: CC }], 'Create Event': [{ json: ev }] };
  let v = await j1(bs, 'Verify', [{ json: ev }], outs);
  ok(v.status === 'CREATED' && v.html_link === ev.htmlLink && v.event_id === 'abc123def' && v.human === 'Booked.', 'CREATED carries Google\'s htmlLink as html_link (the rest as before)', v);
  const ev2 = Object.assign({}, ev); delete ev2.htmlLink;
  v = await j1(bs, 'Verify', [{ json: ev2 }], Object.assign({}, outs, { 'Create Event': [{ json: ev2 }] }));
  const want = 'https://www.google.com/calendar/event?eid=' + Buffer.from('abc123def ' + CAL).toString('base64').replace(/=+$/, '');
  ok(v.status === 'CREATED' && v.html_link === want, 'no htmlLink from Google -> the link built from the id and the KDC Bookings calendar', v.html_link);
  ok(Buffer.from(v.html_link.split('eid=')[1], 'base64').toString() === 'abc123def ' + CAL, '… which decodes to "<event id> <calendar>" (Google\'s eid)');
  v = await j1(bs, 'Verify', [{ json: Object.assign({}, ev, { attendees: [{ email: 'x@resource.calendar.google.com', displayName: 'Studio 7', responseStatus: 'declined' }] }) }], outs);
  ok(v.status === 'ROOM_DECLINED' && !v.html_link, 'a declined room -> no link (nothing is booked)');

  console.log('Slack Interactions v76: the Booked card');
  const ctx = { 'Read Step 2': [{ json: { s: { date: '2026-11-12', t0: '14:00', t1: '16:00', when: 'Thursday, November 12, 2026 · 2:00 PM – 4:00 PM', purpose: 'Music Recording', kind: 'studio' }, room: 'Studio 7', viewId: 'V1', channel: 'D1' } }],
    'After Prepare': [{ json: { F: { Room: 'Studio 7' }, book: { start_iso: REQ.start_iso, end_iso: REQ.end_iso } } }] };
  const ab = await j1(si, 'After Book', [{ json: { status: 'CREATED', event_id: 'abc123def', title: 'SONG / Jem Lim / MV', html_link: ev.htmlLink } }], ctx);
  const SIV = Number((si.name.match(/v(\d+)/) || [])[1]), V78 = SIV >= 78, V94 = SIV >= 94, V95 = SIV >= 95, LE = SIV >= 97 ? '🗓️' : '🔗';   // v95: "🔗 View booking: GCal • Patchbay"; v97: 🗓️   // v78: "🔗 Check your booking in GCal"; v94: GCal, then "🔗 View booking in Patchbay"
  const PB = 'https://hit-patchbay-859795997771.asia-southeast1.run.app';
  const line = SIV >= 99 ? '🗓️ View booking in <' + ev.htmlLink + '|GCal>' : V95 ? LE + ' View booking: <' + ev.htmlLink + '|GCal> • <' + PB + '|Patchbay>' : V94 ? '🔗 <' + ev.htmlLink + '|Check your booking in GCal>\n🔗 <' + PB + '|View booking in Patchbay>' : V78 ? '🔗 <' + ev.htmlLink + '|Check your booking in GCal>' : '<' + ev.htmlLink + '|Check your booking in Google Calendar>';
  const dmCard = ab.blocks.find(b => b.block_id === 'bk_abc123def'), formCard = ab.view.blocks[0];
  ok(dmCard && dmCard.text.text.endsWith('\n\n' + line) && /^✅ \*Booked\.\*\n\n\*SONG \/ Jem Lim \/ MV\*/.test(dmCard.text.text), 'the DM card ends with ' + (SIV >= 99 ? '"🗓️ View booking in GCal" (v99: GCal only)' : V95 ? '"' + LE + ' View booking: GCal • Patchbay" (each word its link)' : V94 ? '"🔗 Check your booking in GCal" then "🔗 View booking in Patchbay"' : V78 ? '"🔗 Check your booking in GCal"' : '"Check your booking in Google Calendar"') + ' (the link), after the details', dmCard && dmCard.text.text);
  ok(formCard.text.text === dmCard.text.text, 'the form\'s Booked screen shows the same');
  ok(!/google\.com|patchbay/.test(ab.text) && /^✅ \*Booked\.\*/.test(ab.text), 'the message\'s plain text (notifications, Booked Notices, what Jessie reads back) has no link', ab.text);
  ok(ab.blocks.map(b => b.block_id || b.type).join() === 'bk_abc123def,bka_abc123def,nav', 'the rest of the DM as before: Change / Cancel, Book another / My bookings');
  const ab0 = await j1(si, 'After Book', [{ json: { status: 'CREATED', event_id: 'abc123def', title: 'SONG / Jem Lim / MV' } }], ctx);
  ok(!/Google Calendar|GCal|Patchbay/.test(JSON.stringify(ab0.blocks)) && ab0.blocks[0].text.text === ab0.text, 'no link from Book Session (v128) -> the card exactly as before');
  const ab1 = await j1(si, 'After Book', [{ json: { status: 'CREATED', event_id: 'abc123def', title: 'X', html_link: 'https://evil.example/x|Click' } }], ctx);
  ok(!/evil|Google Calendar|GCal|Patchbay/.test(JSON.stringify(ab1.blocks)), 'anything not a Google Calendar event link is left out (no line at all)');
  if (/v7[7-9]|v[89]\d/.test(si.name.match(/v\d+/)[0])) {   // v77: no link preview under the Booked DM
    const jb = si.nodes.find(n => n.name === 'DM Booked').parameters.jsonBody.replace(/^=\{\{\s*/, '').replace(/\s*\}\}$/, '');
    const body = JSON.parse(new Function('$', 'return (' + jb + ');')(n => ({ first: () => ({ json: n === 'After Book' ? ab : {} }) })));
    ok(body.unfurl_links === false && body.unfurl_media === false && (body.blocks || []).length === ab.blocks.length && body.channel === 'D1',
      'v77: the Booked DM is posted with unfurl_links / unfurl_media false (no Google Workspace preview), the card as built', body);
  }
  if (SIV >= 96) {
    console.log('Slack Interactions v96: the Changed card');
    const RC = { viewId: 'V1', user: 'U1', meta: { ch: 'D1', ts: '5.5' }, b: { id: 'e1', d: '2026-12-29', s: '', e: '', r: 'M2', t: 'M2 - Howard TEST' },
      n: { d: '2026-12-30', s: '', e: '', r: 'M2' } };
    const FXr = require('./sim-fixture-rooms.js');
    const cacheR = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: FXr.rooms, sessionTypes: FXr.sessionTypes, bookers: FXr.bookers }) } }];
    const am = await j1(si, 'After Move', [{ json: { status: 'MOVED', event_id: 'newev123', description: '' } }], { 'Read Change': [{ json: RC }], 'To Move': [{ json: {} }], 'Read Cache 7': cacheR });
    const gl = 'https://www.google.com/calendar/event?eid=' + Buffer.from('newev123 ' + CAL).toString('base64').replace(/=+$/, '');
    const want = SIV >= 99 ? '\n\n🗓️ View booking in <' + gl + '|GCal>' : '\n\n' + LE + ' View booking: <' + gl + '|GCal> • <' + PB + '|Patchbay>';
    ok(am.ok && am.card.startsWith('✅ *Changed.*') && am.card.endsWith(want), 'the Changed card ends with "🗓️ View booking: GCal • Patchbay" - GCal the changed booking (built from its new id)', am.card);
    ok(am.view.blocks[0].text.text === am.card && am.dmBlocks[0].text.text === am.card, 'the same on the form and in the DM (and the original message, through Fix Message)');
    const ap = await j1(si, 'After Move', [{ json: { status: 'PARTIAL', event_id: 'newev123', description: '' } }], { 'Read Change': [{ json: RC }], 'To Move': [{ json: {} }], 'Read Cache 7': cacheR });
    ok(ap.card.indexOf(want) !== -1 && /could not be removed/.test(ap.card), 'PARTIAL (the new booking made, the old not removed): the links, then the warning', ap.card);
    const a0 = await j1(si, 'After Move', [{ json: { status: 'MOVED', event_id: '', description: '' } }], { 'Read Change': [{ json: RC }], 'To Move': [{ json: {} }], 'Read Cache 7': cacheR });
    ok(!/GCal|Patchbay/.test(a0.card), 'no event id back -> no links (as before)', a0.card);
    if (SIV >= 97) {   // v97: no link preview under the Changed DM (as the Booked DM since v77)
      const jb = si.nodes.find(n => n.name === 'DM Changed').parameters.jsonBody.replace(/^=\{\{\s*/, '').replace(/\s*\}\}$/, '');
      const body = JSON.parse(new Function('$', 'return (' + jb + ');')(n => ({ first: () => ({ json: n === 'After Move' ? am : {} }) })));
      ok(body.unfurl_links === false && body.unfurl_media === false && body.blocks === undefined ? false : body.unfurl_links === false && body.unfurl_media === false, 'v97: the Changed DM asks Slack for no link preview', body);
      ok(!/View booking/.test(body.text) && /^✅ \*Changed\.\*/.test(body.text), 'v97: its notification text is the card without the links line', body.text);
    }
  }
  if (SIV === 98) {
    console.log('Slack Interactions v98: Patchbay opens the booking (the share link kept in n8n only)');
    const SHARE = 'https://patchbay.example.test/studio/TESTTOKENabcdef0123456789';   // made up - the real share link is only in n8n
    const row = (k, v) => ({ json: { cache_key: k, payload: v, refreshed_at: '' } });
    const ref = row('jessie-reference', JSON.stringify({ rooms: [], sessionTypes: [], bookers: [] }));
    for (const k of ['Read Cache 3', 'Read Cache 7']) {
      const p = si.nodes.find(n => n.name === k).parameters;
      ok((p.matchType === 'anyCondition' || p.matchType === undefined /* n8n drops it: the default (gotcha 37) */) && p.filters.conditions.map(c => c.keyValue).join() === 'jessie-reference,patchbay-link', k + ': fetches the "patchbay-link" row too', p.filters);
    }
    const abP = await j1(si, 'After Book', [{ json: { status: 'CREATED', event_id: 'abc123def', title: 'SONG / Jem Lim / MV', html_link: ev.htmlLink } }], Object.assign({}, ctx, { 'Read Cache 3': [ref, row('patchbay-link', SHARE + '/')] }));
    ok(abP.blocks[0].text.text.endsWith('\n\n' + LE + ' View booking: <' + ev.htmlLink + '|GCal> • <' + SHARE + '?booking=abc123def|Patchbay>'), 'Booked card: "Patchbay" -> <share link>?booking=<event id> (a trailing / dropped)', abP.blocks[0].text.text);
    const abN = await j1(si, 'After Book', [{ json: { status: 'CREATED', event_id: 'abc123def', title: 'X', html_link: ev.htmlLink } }], Object.assign({}, ctx, { 'Read Cache 3': [ref] }));
    ok(abN.blocks[0].text.text.endsWith('|Patchbay>') && abN.blocks[0].text.text.indexOf('<' + PB + '|Patchbay>') !== -1, 'no "patchbay-link" row -> the board\'s address as in v97', abN.blocks[0].text.text);
    const abX = await j1(si, 'After Book', [{ json: { status: 'CREATED', event_id: 'abc123def', title: 'X', html_link: ev.htmlLink } }], Object.assign({}, ctx, { 'Read Cache 3': [ref, row('patchbay-link', 'javascript:alert(1)')] }));
    ok(abX.blocks[0].text.text.indexOf('<' + PB + '|Patchbay>') !== -1 && !/javascript/.test(JSON.stringify(abX.blocks)), 'a row that is not an https link is ignored', abX.blocks[0].text.text);
    for (const bad of ['https://hit-patchbay-...run.app/studio/', 'https://hit-patchbay-123.example/studio/abc', SHARE + '?day=2026-12-04', 'https://patchbay.example.test/board/TESTTOKENabcdef0123456789']) {
      const abB = await j1(si, 'After Book', [{ json: { status: 'CREATED', event_id: 'abc123def', title: 'X', html_link: ev.htmlLink } }], Object.assign({}, ctx, { 'Read Cache 3': [ref, row('patchbay-link', bad)] }));
      ok(abB.blocks[0].text.text.indexOf('<' + PB + '|Patchbay>') !== -1, 'not a complete share link ("' + bad.slice(0, 45) + '") -> the board\'s address, never a broken link', abB.blocks[0].text.text.slice(-120));
    }
    const RC = { viewId: 'V1', user: 'U1', meta: { ch: 'D1', ts: '5.5' }, b: { id: 'e1', d: '2026-12-29', s: '', e: '', r: 'M2', t: 'M2 - Howard TEST' }, n: { d: '2026-12-30', s: '', e: '', r: 'M2' } };
    const FXr = require('./sim-fixture-rooms.js');
    const cacheR = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: FXr.rooms, sessionTypes: FXr.sessionTypes, bookers: FXr.bookers }) } }];
    const amP = await j1(si, 'After Move', [{ json: { status: 'MOVED', event_id: 'newev_20261230T000000Z', description: '' } }], { 'Read Change': [{ json: RC }], 'To Move': [{ json: {} }], 'Read Cache 7': cacheR.concat([row('patchbay-link', SHARE)]) });
    ok(amP.card.endsWith('|GCal> • <' + SHARE + '?booking=newev_20261230T000000Z|Patchbay>'), 'Changed card: "Patchbay" -> the changed booking (its new event id)', amP.card);
    ok(amP.ok && /^✅ \*Changed\.\*/.test(amP.card), 'the rest of the Changed card as in v97 (the extra row does not disturb the cache read)');
  }
  if (SIV >= 99) {
    console.log('Slack Interactions v99: the GCal link only');
    ok(!/atchbay/.test(JSON.stringify(si.nodes)), 'nothing Patchbay left in the workflow (link, share-link code, board address)');
    for (const k of ['Read Cache 3', 'Read Cache 7']) { const p = si.nodes.find(n => n.name === k).parameters;
      ok(p.filters.conditions.map(c => c.keyValue).join() === 'jessie-reference' && p.matchType !== 'anyCondition', k + ': the reference row only again (as in v97)', p); }
  }
  console.log('\n' + pass + ' ok, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('  FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
