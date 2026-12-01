#!/usr/bin/env python3
"""Builds workflows/project-jessie-v302.json - Project Jessie — v302 (room schedules in code), 1 Dec (PENDING 162).

Three live turns, 30 Nov - 1 Dec:
- "Can you see who specifically is booked at M6 per day this week?" (30 Nov) - the AI read the calendar itself and said the M6
  hold "doesn't show a named individual"; the hold carries a ref: that names its holder, which the AI does not look up;
- "Can you show all bookings" (twice, 1 Dec) - the AI asked for a timeframe and a scope in a long question;
- the answers to it ("Show all bookings today", "today until 3 weeks from now") - Form Offer read a date and no question as a
  booking request: "Your booking details so far: Tuesday, December 1, 2026" with Book a room.

v302, every answer written by code (the AI never sees these):
1. **"show all bookings"** with no room, no group of rooms and no one else named is the person's own bookings (Howard, 1 Dec):
   Mine Check takes it ("show bookings", "list all bookings today", "all bookings next week").
2. **Schedule Check -> Schedule? -> List Schedule -> Schedule Reply -> Send Schedule -> Schedule Sent** (after Mine?, before
   Facts Check): a question about a room's or a group of rooms' bookings - "who is booked at M6 this week", "what's booked in
   Studio 4 tomorrow", "show studio 1 and A bookings next week", "all rooms today", "the M booths this week" - read from the
   KDC Bookings calendar in one call and written day by day: time, room(s), title, Booked by (the description's line, else
   its ref: or the event's creator looked up in Bookers), engineer / arranger. A room counts only when its resource is on the
   event and has not declined (PENDING 159). No dates named = the rest of this week (to Sunday; from Saturday on, through
   next Sunday); at most 31 days, a long list split over several messages. Free / available questions still go to Room
   Availability; a room's setup ("what's in Studio F") to Facts Check.
3. **Date ranges** in both: "today until 3 weeks from now", "the next 2 weeks", "for the next 10 days", "until dec 20", besides
   the written spans, weeks and months Mine Check already read.
4. **A new date range after a list** ("next week", "today until 3 weeks from now", sent right after My bookings / a schedule
   or after Jessie asked for a timeframe) updates that list; Form Offer no longer offers a booking for it, nor for "show all
   bookings today" / "studio 4 schedule tomorrow" (a list asked for, no book / reserve).
5. Turn Log Row: Path "schedule".
Built on workflows/imported/project-jessie-v301-imported.json (the live download).
"""
import copy
import json
import os
import uuid

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "project-jessie-v301-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
C = wf["connections"]
OUT = os.path.join(ROOT, "workflows", "project-jessie-v302.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:120])
    return js.replace(a, b)


# ---- shared: the date range typed (Mine Check and Schedule Check; Code nodes cannot share code - keep the copies the same)
WIN = r"""// v302 (PENDING 162): a date range typed relative to today - "today until 3 weeks from now", "the next 2 weeks", "for the next
// 10 days", "until dec 20" (one date with until / till / through / by). Returns [start, end) or null.
function _relWin(t, today, ds) {
  const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const nOf = x => NUM[x] || +x, U = { day: 1, week: 7, month: 30 };
  const N = '(\\d{1,2}|an?|one|two|three|four|five|six|seven|eight|nine|ten)';
  let m = t.match(new RegExp('\\b' + N + '\\s+(day|week|month)s?\\s+(?:from\\s+(?:now|today)|ahead|out)\\b'));
  if (m) return [/\btomorrow\b/.test(t) ? add(today, 1) : today, add(today, nOf(m[1]) * U[m[2]] + 1)];
  m = t.match(new RegExp('\\b(?:next|coming|following|within)\\s+(?:the\\s+)?(?:next\\s+)?' + N + '\\s+(day|week|month)s?\\b'));
  if (m) return [today, add(today, nOf(m[1]) * U[m[2]])];
  if ((ds || []).length === 1 && ds[0] >= today && /\b(?:until|till|til|thru|through|up to|by|before)\b/.test(t)
      && !/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?\s*(?:-|\u2013|to|thru|through|until|till)\s*(?:[a-z]+\.?\s+)?\d/.test(t))
    return [today, add(ds[0], 1)];
  return null;
}
"""

# ---- 1 + 3 + 4. Mine Check: "show all bookings" is mine; relative ranges; a new range after a list
mc = by["Mine Check"]["parameters"]["jsCode"]
mc = sub(mc, "const item = Object.assign({}, $input.first().json);", WIN + "const item = Object.assign({}, $input.first().json);")
mc = sub(mc, """  if (!mine) mc.why = 'not a my-bookings question';""",
         """  // v302 (PENDING 162, Howard 1 Dec: "show all bookings" means mine): a list asked for with no room, no group of rooms and no one
  // else named; and a new date range right after a My bookings list (or Jessie asking which dates)
  const _roomish = /\\bstudios?\\b|\\bm[\\s-]?[1-8]\\b|\\bm[\\s-]?booths?\\b|\\bbooths?\\b|\\b(?:likha|katha|salin|lobby)\\b|\\bconference\\b|\\bmeeting rooms?\\b|\\brooms?\\b|\\bevery(?:one|body)s?\\b|\\bwho\\b|\\bwhos\\b|\\bteams?\\b|\\bdepartments?\\b|\\bdept\\b/.test(t)
    || /\\b(?:for|of|by)\\s+(?!(?:me|myself|today|tomorrow|tonight|this|next|the|a|an|now|all|whole|rest|entire|coming|until|till|[0-9]|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun)\\b|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun)[a-z]*\\b)[a-z]+/.test(t)
    || /\\b(?!(?:my|all|the|any|upcoming|current|future|todays|tomorrows|weeks|months|days|tonights|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays|sundays|weekends|nexts|ones)\\b)[a-z]+s (?:bookings|sessions|schedule|sched)\\b/.test(t);
  const _listAsk = /\\b(?:show|list|see|view|check|give|display|pull up|get)\\b[^?.!]{0,25}?\\b(?:bookings?|sessions?|reservations?|schedule|sched)\\b/.test(t)
    || /^(?:(?:hi|hey|hello|jessie)\\b[\\s,!]*)?(?:can you |could you |pls |please )?(?:all )?(?:(?:the|my|upcoming|current) )?(?:bookings|sessions|reservations)\\b/.test(t);
  if (!mine && _listAsk && !_roomish && !/\\b(?:free|available|availability|vacant|open)\\b/.test(t)) { mine = true; mc.ask = 'list'; }
  let _lb = null; try { const _tts = String(trig.ts || '');
    for (const m of $('Get Recent Messages').all().map(i => (i && i.json) || {})) { if (_tts && String(m.ts || '') === _tts) continue;
      if (m.bot_id || (m.message && m.message.bot_id) || m.subtype === 'bot_message') { _lb = m; break; } } } catch (e) {}
  const _lbFirst = String(((((_lb && _lb.blocks) || [])[0] || {}).text || {}).text || '');
  const _lbAsk = /\\b(?:timeframe|time frame|date range|which (?:period|dates|days|week))\\b/i.test(String((_lb && _lb.text) || '')) && /\\bbookings?\\b/i.test(String((_lb && _lb.text) || ''))
    && !/\\b(?:studios?\\s+[0-9a-z]\\b|m[1-8])\\b/i.test(String((_lb && _lb.text) || '').split(/\\n/)[0] || '');
  const _tsDates = String((($('Gate Context').first().json) || {}).datesInMessage || '').split(',').filter(x => /^\\d{4}-\\d{2}-\\d{2}$/.test(x.trim()));
  const _winWord = !!_tsDates.length || /\\b(?:today|tonight|tomorrow|tom|tmrw|this week|next week|this month|next month|weekend|weeks?|days?|months?|now)\\b/.test(t)
    || /\\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\b/.test(t);
  const _winOnly = _winWord && t.split(/\\s+/).length <= 10 && !_roomish && !/\\b(?:book|rebook|reserve|cancel|move|change|resched\\w*|delete|remove|free|available)\\b/.test(t);
  if (!mine && _winOnly && (/^🗓️ \\*Your bookings/.test(_lbFirst) || _lbAsk)) { mine = true; mc.ask = 'new range'; }
  if (!mine) mc.why = 'not a my-bookings question';""")
assert "let mine" not in mc
mc = sub(mc, "  const mine = /\\bwhat (?:do|have) i", "  let mine = /\\bwhat (?:do|have) i")
mc = sub(mc, """    let start = today, end = add(today, 7), week = true;""",
         """    let start = today, end = add(today, 7), week = true;
    const _rw = _relWin(t, today, ds);   // v302""")
mc = sub(mc, """    if (_span) { start = _span[0]; end = _span[1]; week = false; }""",
         """    if (_rw) { start = _rw[0]; end = _rw[1]; week = false; }   // v302: "today until 3 weeks from now", "next 2 weeks", "until dec 20"
    else if (_span) { start = _span[0]; end = _span[1]; week = false; }""")
mc = sub(mc, """    else if (ds.length === 1 && !/\\b(?:this|next) week\\b|\\bweek\\b/.test(t)) { start = ds[0]; end = add(ds[0], 1); week = false; }""",
         """    else if (ds.length === 1 && !/\\b(?:this|next) week\\b|\\bweek\\b/.test(t)) { start = ds[0]; end = add(ds[0], 1); week = false; }
    else if (!ds.length && /\\b(?:today|tonight)\\b/.test(t) && !/\\b(?:until|till|to|thru|through)\\b/.test(t)) { start = today; end = add(today, 1); week = false; }   // v302: "all bookings today"
    else if (!ds.length && /\\b(?:tomorrow|tmrw)\\b/.test(t)) { start = add(today, 1); end = add(today, 2); week = false; }""")
by["Mine Check"]["parameters"]["jsCode"] = mc

# ---- 4. Form Offer: a list asked for, or a new range after a list, is not a booking request
fo = by["Form Offer"]["parameters"]["jsCode"]
fo = sub(fo, """  else if (!intent && !prev) skip('not a booking request');""",
         """  // v302 (PENDING 162, 1 Dec: "Show all bookings today", "today until 3 weeks from now" got "Your booking details so far"):
  // a list or a schedule asked for, with no book / reserve, and a new date range right after a list, are not booking requests
  else if (!/\\b(?:book|rebook|reserve)\\b/i.test(t) && (/\\b(?:show|list|see|view|display|pull up)\\b[^?.!]{0,30}?\\b(?:bookings?|sessions?|reservations?|schedule|sched|calendar)\\b/i.test(t)
    || /\\b(?:bookings|reservations)\\b/i.test(t)
    || (/\\b(?:schedule|sched|calendar)\\b/i.test(t) && !/^\\s*(?:(?:pls|please|can you|could you|kindly)\\s+)?(?:schedule|sched)\\b/i.test(t) && !/\\b(?:schedule|sched)\\s+(?:a|an|me|us|it|my|the session|session)\\b/i.test(t))
    || /\\b(?:who|whos|who’s|who's)\\b[^?.!]{0,30}\\b(?:booked|in|using|at|on)\\b/i.test(t)
    || /^\\s*(?:(?:pls|please|can you|could you|kindly)\\s+)?(?:show|list|view|display|see)\\b/i.test(t)
    || /\\b(?:all|every)\\s+(?:the\\s+)?(?:rooms|studios|booths)\\b|\\bm[\\s-]?booths\\b/i.test(t))) skip('a list or schedule asked for');
  else if (!intent && !prev) skip('not a booking request');
  else if (!/\\b(?:book|rebook|reserve)\\b/i.test(t) && (/^🗓️ \\*(?:Your bookings|Bookings)/.test(String(((((lastBot && lastBot.blocks) || [])[0] || {}).text || {}).text || ''))
    || (/\\b(?:timeframe|time frame|date range|which (?:period|dates|days|week))\\b/i.test(String((lastBot && lastBot.text) || '')) && /\\bbookings?\\b/i.test(String((lastBot && lastBot.text) || ''))))
    && t.split(/\\s+/).length <= 10 && !/\\bstudio\\s*[0-9a-z]\\b|\\bm[\\s-]?[1-8]\\b|\\b(?:likha|salin|katha|lobby)\\b|\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|nn)\\b/i.test(t)) skip('a new date range for the list');""")
by["Form Offer"]["parameters"]["jsCode"] = fo

# ---- 2. Schedule Check
SCHEDULE_CHECK = WIN + r"""// Schedule Check (main v302, PENDING 162): a question about a room's or a group of rooms' bookings - "who is booked at M6 this
// week", "what's booked in Studio 4 tomorrow", "show studio 1 and A bookings next week", "all rooms today", "the M booths this
// week" - answered in code from the KDC Bookings calendar (Schedule Reply), never by the AI. Works out the rooms and the dates;
// never throws (on any doubt, the AI as before). Free / available -> Room Availability; a room's setup -> Facts Check.
const item = Object.assign({}, $input.first().json);
const sc = { go: false, why: '', rooms: [], scope: '', label: '', start: '', end: '', timeMin: '', timeMax: '', capped: false, followUp: false, channel: '', user: '' };
try {
  const g = $('Gate Context').first().json || {}, gate = g.gate || {};
  const trig = $('Slack Trigger').first().json || {};
  sc.channel = String(trig.channel || ''); sc.user = String(trig.user || '');
  const t = String(trig.text || '').replace(/\*sent using\*[\s\S]*$/i, '').replace(/<[^>]+>/g, ' ').toLowerCase().replace(/[’']/g, '')
    .replace(/[^a-z0-9:+&,\/\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  const today = /^\d{4}-\d{2}-\d{2}$/.test(String(g.todayIso || '')) ? g.todayIso : new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const ds = String(g.datesInMessage || '').split(',').map(x => x.trim()).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
  // the rooms Jessie knows (Airtable, via the reference cache)
  const R = [];
  for (const it of $('All Rooms').all()) { const f = ((it && it.json) || {}).fields || {}; const nm = String(f['Room Name'] || '').trim();
    if (nm) R.push({ name: nm, type: [].concat(f['Room Type'] || []).map(x => String((x && x.name) || x)).join(', ') }); }
  const known = nm => R.find(r => r.name.toLowerCase() === String(nm).toLowerCase());
  // the rooms named: "studio 4", "studio 1 and a", "studios 2, b", "m6", "m booth 6", "likha"
  const named = [];
  const put = nm => { const r = known(nm); if (r && named.indexOf(r.name) === -1) named.push(r.name); };
  const NOUNISH = /^\s*(?:booth|room|meeting|session|week|day|while|lot|bit|few|time|month)\b/;
  for (const m of t.matchAll(/\bstudios?\s+((?:[0-9]{1,2}|[a-z])\b(?:\s*(?:,|and|or|&|\/|\+)\s*(?:studio\s+)?(?:[0-9]{1,2}|[a-z])\b)*)/g)) {
    const rest = t.slice(m.index + m[0].length);
    const toks = m[1].split(/\s*(?:,|and|or|&|\/|\+)\s*/).map(x => x.replace(/^studio\s+/, '').trim()).filter(Boolean);
    toks.forEach((x, i) => { if (/^[a-z]$/.test(x) && i === toks.length - 1 && NOUNISH.test(rest)) return; put('Studio ' + x.toUpperCase()); });
  }
  for (const m of t.matchAll(/\bm[\s-]?(?:booth\s*)?([1-8])\b/g)) put('M' + m[1]);
  for (const r of R) if (!/^(?:studio\s|m\d)/i.test(r.name) && new RegExp('\\b' + r.name.toLowerCase().split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t)) put(r.name);
  // a group of rooms
  let scope = '';
  if (/\b(?:all|every|each)\s+(?:the\s+)?(?:rooms|room|spaces|studios and rooms)\b|\bevery(?:one|body)s?\b|\bthe whole (?:studio|office|place|calendar)\b|\ball of (?:the )?rooms\b/.test(t)) scope = 'all';
  else if (/\bm[\s-]?booths\b|\b(?:all|the|every)\s+(?:the\s+)?(?:m[\s-]?)?booths?\b/.test(t) && !named.some(n => /^M\d/.test(n))) scope = 'mbooths';
  else if (/\b(?:conference|conf|meeting)\s+rooms\b/.test(t)) scope = 'conference';
  else if (/\bstudios\b(?!\s+(?:[0-9]{1,2}|[a-z])\b)|\b(?:all|every)\s+(?:the\s+)?studios?\b/.test(t) && !named.length) scope = 'studios';
  // the last message of Jessie's: a schedule (its header block_id keeps what it listed - "schq|<rooms>|<group>")
  let lb = null; try { const tts = String(trig.ts || '');
    for (const m of $('Get Recent Messages').all().map(i => (i && i.json) || {})) { if (tts && String(m.ts || '') === tts) continue;
      if (m.bot_id || (m.message && m.message.bot_id) || m.subtype === 'bot_message') { lb = m; break; } } } catch (e) {}
  const lq = String(((((lb && lb.blocks) || [])[0]) || {}).block_id || '').match(/^schq\|([^|]*)\|([^|]*)/);
  const winWord = !!ds.length || !!_relWin(t, today, ds) || /\b(?:today|tonight|tomorrow|tom|tmrw|this week|next week|this month|next month|weekend|weeks?|days?|months?|now)\b/.test(t)
    || /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/.test(t);
  const cue = /\bwho\b|\bwhos\b|\bbooked\b|\bbookings?\b|\bsessions?\b|\bschedules?\b|\bsched\b|\bcalendar\b|\breservations?\b|\bhappening\b|\bgoing on\b|\busing\b|\bin use\b|\bshow\b|\blist\b|\bview\b/.test(t)
    || (/\bwhats?\b|\bwhat (?:is|are)\b/.test(t) && winWord)
    || (scope && winWord);   // a group of rooms and dates: "all rooms today"
  const notThis = /\b(?:book|rebook|reserve)\b/.test(t) ? 'a booking' : /\b(?:free|available|availability|vacant|open)\b/.test(t) ? 'an availability question (Room Availability)'
    : /\b(?:cancel|move|resched\w*|change|delete|remove|extend|shorten)\b/.test(t) ? 'a change or cancel' : '';
  const winOnly = winWord && !named.length && !scope && t.split(/\s+/).length <= 10;
  if (g.confirmed || g.confirmedCancel || g.confirmedMove || gate.presentedBook || gate.presentedCancel || gate.presentedMove) sc.why = 'answering a chat card';
  else if (notThis) sc.why = notThis;
  else if ((named.length || scope) && cue) { sc.rooms = named; sc.scope = named.length ? '' : scope; }
  else if (lq && winOnly && !/\b(?:my|mine|i|me)\b/.test(t)) { sc.rooms = lq[1] ? lq[1].split(',').filter(Boolean) : []; sc.scope = lq[2] || ''; sc.followUp = true; }
  else sc.why = (named.length || scope) ? 'a room named, but not its bookings' : 'no room or group of rooms named';
  if (!sc.why && !sc.rooms.length && !sc.scope) sc.why = 'nothing to list';
  if (!sc.why) {
    // the dates: relative, a written span, a week, a month, the days named; none = the rest of this week
    const dow = d => new Date(d + 'T12:00:00Z').getUTCDay();
    const sunday = d => add(d, (7 - dow(d)) % 7);
    let start = '', end = '';
    const rw = _relWin(t, today, ds);
    const _M = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?', _D = '(\\d{1,2})(?:st|nd|rd|th)?', _TO = '\\s*(?:-|\u2013|\u2014|to|thru|through|until|till)\\s*';
    const s1 = t.match(new RegExp('\\b' + _M + '\\s+' + _D + _TO + '(?:' + _M + '\\s+)?' + _D + '\\b(?!\\s*(?::|am\\b|pm\\b|nn\\b))'));
    const s2 = !s1 && t.match(new RegExp('\\b' + _D + _TO + _D + '\\s+(?:of\\s+)?' + _M + '\\b'));
    const MI = x => ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(String(x).slice(0, 3));
    const iso = (y, m, d) => { const x = new Date(Date.UTC(y, m, d)); return x.getUTCMonth() === m && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : ''; };
    const mm = t.match(/\b(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b(?!\s*\d{1,2}(?:st|nd|rd|th)?\b)/);
    if (rw) { start = rw[0]; end = rw[1]; }
    else if (s1 || s2) {
      const m1 = s1 ? MI(s1[1]) : MI(s2[3]), d1 = +(s1 ? s1[2] : s2[1]), m2 = s1 ? (s1[3] ? MI(s1[3]) : m1) : m1, d2 = +(s1 ? s1[4] : s2[2]);
      const y0 = +today.slice(0, 4), mo0 = +today.slice(5, 7) - 1, y1 = m1 < mo0 ? y0 + 1 : y0, y2 = m2 < m1 ? y1 + 1 : y1;
      const a = iso(y1, m1, d1), b = iso(y2, m2, d2);
      if (a && b && b >= a) { start = a; end = add(b, 1); }
    }
    if (!start && /\bnext week\b/.test(t)) { start = add(sunday(today), 1); end = add(start, 7); }
    else if (!start && /\bthis week\b|\bper day\b|\beach day\b|\bthe week\b/.test(t) && !ds.length) { start = today; end = add(sunday(dow(today) === 6 || dow(today) === 0 ? add(today, 1) : today), 1); }
    else if (!start && /\bnext month\b/.test(t)) { const y = +today.slice(0, 4), m = +today.slice(5, 7); start = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10); end = new Date(Date.UTC(y, m + 1, 1)).toISOString().slice(0, 10); }
    else if (!start && (/\bthis month\b/.test(t) || mm)) {
      const y0 = +today.slice(0, 4), mo0 = +today.slice(5, 7) - 1, mo = mm ? MI(mm[1]) : mo0, y = mo < mo0 ? y0 + 1 : y0;
      start = iso(y, mo, 1); end = new Date(Date.UTC(y, mo + 1, 1)).toISOString().slice(0, 10); if (start < today && mo === mo0) start = today;
    }
    else if (!start && ds.length) { start = ds[0]; end = add(ds[ds.length - 1], 1); }
    else if (!start && /\b(?:today|tonight|now)\b/.test(t)) { start = today; end = add(today, 1); }
    else if (!start && /\b(?:tomorrow|tom|tmrw)\b/.test(t)) { start = add(today, 1); end = add(today, 2); }
    if (!start) { start = today; end = add(sunday(dow(today) === 6 || dow(today) === 0 ? add(today, 1) : today), 1); sc.defaulted = true; }
    if ((Date.parse(end) - Date.parse(start)) / 86400000 > 31) { end = add(start, 31); sc.capped = true; }
    const GROUP = { all: 'every room', studios: 'the studios', mbooths: 'the M booths', conference: 'the conference rooms' };
    sc.label = sc.rooms.length ? sc.rooms.join(' + ') : GROUP[sc.scope] || '';
    Object.assign(sc, { go: !!sc.channel, why: sc.followUp ? 'a new date range for the schedule' : 'a room schedule', start, end,
      timeMin: start + 'T00:00:00+08:00', timeMax: end + 'T00:00:00+08:00' });
  }
} catch (e) { sc.go = false; sc.why = 'error: ' + ((e && e.message) || e); }
item.scheduleCheck = sc;
return [{ json: item }];
"""

SCHEDULE_REPLY = r"""// Schedule Reply (main v302, PENDING 162): the bookings of the rooms asked about, day by day - time, room(s), title, who booked it,
// the engineer / arranger - written in code from the calendar (one read, List Schedule). A room counts only when its resource is
// on the event and has not declined (PENDING 159). One message per ~40 blocks; the header's block_id keeps what was listed, so a
// new date range sent next ("next week") lists the same rooms again (Schedule Check).
const sc = ($('Schedule Check').first().json || {}).scheduleCheck || {};
const res = $input.first().json || {};
const _DS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], _MS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const md = x => ({ type: 'mrkdwn', text: x });
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const dayLong = d => { const x = new Date(d + 'T12:00:00Z'); return _DS[x.getUTCDay()] + ', ' + _MS[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
const _md = d => { const x = new Date(d + 'T12:00:00Z'); return _MS[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
function t12(hm) { let [h, m] = String(hm).split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + ap; }
const roomName = x => String(x || '').replace(/^KDC Plaza-Top Level-/i, '').replace(/(?:\s*\([^)]*\))+\s*$/, '').trim();
// who: the description's first line (never the note), else its ref: or the event's creator looked up in Bookers
const B = []; try { for (const it of $('All Bookers').all()) { const f = ((it && it.json) || {}).fields || {}; if (f.Name) B.push(f); } } catch (e) {}
const byId = id => B.find(f => String(f['Slack User ID'] || '').split(/[\s,]+/).indexOf(id) !== -1);
const byEm = em => B.find(f => [f.Email, f['Alt email']].some(x => String(x || '').trim().toLowerCase() === String(em || '').trim().toLowerCase() && /@/.test(String(x || ''))));
function people(e) {
  const d = String(e.description || '').split(/\n|<br\s*\/?>/i)[0].replace(/(?:^|\|)\s*Notes?:.*$/i, '');
  const f = k => ((d.match(new RegExp('(?:^|\\|)\\s*' + k + ':\\s*([^|]+)', 'i')) || [])[1] || '').trim();
  let by = f('Booked by');
  if (!by) { const ref = (d.match(/ref:\s*([A-Za-z0-9]+)/) || [])[1]; const p = ref && byId(ref); if (p) by = p.Name; }
  if (!by && e.creator) { const p = byEm(e.creator.email); by = p ? p.Name : String(e.creator.displayName || '').trim(); }
  return { by, en: f('Engineer'), ar: f('Arranger') };
}
const items = Array.isArray(res.items) ? res.items : null;
const want = (sc.rooms || []).map(x => String(x).toLowerCase());
const inGroup = nm => sc.scope === 'all' ? true : sc.scope === 'studios' ? /^Studio\s/i.test(nm) : sc.scope === 'mbooths' ? /^M\d/i.test(nm)
  : sc.scope === 'conference' ? (() => { try { return $('All Rooms').all().some(i => { const f = (i.json || {}).fields || {};
      return String(f['Room Name'] || '').toLowerCase() === nm.toLowerCase() && /conference/i.test([].concat(f['Room Type'] || []).map(x => String((x && x.name) || x)).join(' ')); }); } catch (e) { return false; } })()
  : false;
const days = {};
for (let d = sc.start; d < sc.end; d = add(d, 1)) days[d] = [];
if (items) for (const e of items) {
  if (!e || e.status === 'cancelled') continue;
  const rooms = (e.attendees || []).filter(a => (a.resource || /@resource\.calendar\.google\.com$/i.test(String(a.email || ''))) && a.responseStatus !== 'declined')
    .map(a => roomName(a.displayName)).filter(Boolean);
  if (!rooms.length) continue;
  if (!(want.length ? rooms.some(r => want.indexOf(r.toLowerCase()) !== -1) : rooms.some(inGroup))) continue;
  const local = x => new Date(new Date(x).getTime() + 8 * 3600000).toISOString();
  let sd, ed, s = '', en = '';
  if (e.start && e.start.dateTime) { const a = local(e.start.dateTime), b = local(e.end.dateTime); sd = a.slice(0, 10); ed = b.slice(0, 10); s = a.slice(11, 16); en = b.slice(11, 16); }
  else { sd = String((e.start && e.start.date) || ''); ed = String((e.end && e.end.date) || ''); }
  const allDay = !s || (s === '00:00' && en === '00:00');
  const p = people(e);
  const row = { s: allDay ? '' : s, e: allDay ? '' : en, rooms, t: String(e.summary || '(no title)').replace(/[*_~`]/g, ''), p };
  if (allDay) { for (let d = sd; d < (ed > sd ? ed : add(sd, 1)); d = add(d, 1)) if (days[d]) days[d].push(row); }
  else if (days[sd]) days[sd].push(row);
}
const line = r => '• ' + (r.s ? t12(r.s) + ' – ' + t12(r.e) : 'All day') + ' · *' + r.rooms.join(' + ') + '* · ' + r.t
  + (r.p.by ? '\n      Booked by ' + r.p.by.replace(/\s*\(for [^)]*\)\s*$/, '') : '') + (r.p.en ? ' · Engineer: ' + r.p.en : '') + (r.p.ar ? ' · Arranger: ' + r.p.ar : '');
const _last = add(sc.end, -1), _yNow = String(new Date(Date.now() + 8 * 3600000).getUTCFullYear());
const head = (sc.end === add(sc.start, 1) ? _md(sc.start) : _md(sc.start) + ' – ' + _md(_last)) + (_last.slice(0, 4) !== _yNow ? ', ' + _last.slice(0, 4) : '');
const title = '🗓️ *Bookings in ' + sc.label + ':*\n*' + head + '*';
const headBlock = { type: 'section', block_id: ('schq|' + (sc.rooms || []).join(',') + '|' + (sc.scope || '')).slice(0, 250), text: md(title) };
const body = [];
if (!items) body.push({ type: 'section', text: md('⚠️ The calendar couldn’t be read. Try again in a moment.') });
else for (const d of Object.keys(days).sort()) {
  const rows = days[d].sort((a, b) => (a.s || '00:00').localeCompare(b.s || '00:00') || a.rooms.join().localeCompare(b.rooms.join()));
  const lines = rows.length ? rows.map(line) : ['_Nothing booked_'];
  let chunk = '*' + dayLong(d) + '*';
  for (const l of lines) { if ((chunk + '\n' + l).length > 2900) { body.push({ type: 'section', text: md(chunk) }); chunk = '*' + dayLong(d) + '* (cont.)'; } chunk += '\n' + l; }
  body.push({ type: 'section', text: md(chunk) });
}
const tail = [];
if (sc.capped) tail.push({ type: 'context', elements: [md('Showing the first 31 days. Ask from a later date to see more.')] });
else if (sc.defaulted) tail.push({ type: 'context', elements: [md('The rest of this week. Send other dates (e.g. “next week”, “dec 9 to 20”) to see those.')] });
tail.push({ type: 'actions', block_id: 'menu_nav', elements: [
  { type: 'button', style: 'primary', action_id: 'open_book', value: 'menu', text: { type: 'plain_text', text: 'Book a room' } },
  { type: 'button', action_id: 'my_bookings', value: 'menu', text: { type: 'plain_text', text: 'My bookings' } } ] });
// split into messages: at most 40 blocks and ~11,000 characters each; the header on the first, the buttons on the last
const msgs = []; let cur = [headBlock], size = title.length;
for (const b of body) { const n = b.text.text.length; if (cur.length >= 40 || size + n > 11000) { msgs.push(cur); cur = []; size = 0; } cur.push(b); size += n; }
if (cur.length + tail.length > 48) { msgs.push(cur); cur = []; }
msgs.push(cur.concat(tail));
const plain = 'Bookings in ' + sc.label + ': ' + head;
return msgs.map((blocks, i) => ({ json: { channel: sc.channel, text: i ? plain + ' (cont.)' : plain, blocks } }));
"""

SCHEDULE_SENT = r"""// Schedule Sent (main v302): Send Schedule posts one message per item; the turn goes on with one item (gotcha 2) - the first
// message's answer, which Turn Log Row reads.
return [$input.first()];
"""

# ---- new nodes, beside Mine Check's lane
mx, my = by["Mine Check"]["position"]
fx, fy = by["Facts Check"]["position"]


def node(name, typ, ver, params, pos, extra=None):
    n = {"parameters": params, "id": str(uuid.uuid4()), "name": name, "type": typ, "typeVersion": ver, "position": pos}
    if extra:
        n.update(extra)
    return n


mine_if = by["Mine?"]
sched_if = copy.deepcopy(mine_if)
sched_if["id"] = str(uuid.uuid4())
sched_if["name"] = "Schedule?"
sched_if["parameters"]["conditions"]["conditions"][0]["id"] = str(uuid.uuid4())
sched_if["parameters"]["conditions"]["conditions"][0]["leftValue"] = "={{ ($json.scheduleCheck || {}).go === true }}"

list_sched = copy.deepcopy(by["List My Window"])
list_sched["id"] = str(uuid.uuid4())
list_sched["name"] = "List Schedule"
list_sched["parameters"]["url"] = list_sched["parameters"]["url"].replace("$json.mineCheck.timeMin", "$json.scheduleCheck.timeMin").replace("$json.mineCheck.timeMax", "$json.scheduleCheck.timeMax")
assert "scheduleCheck.timeMin" in list_sched["parameters"]["url"] and "scheduleCheck.timeMax" in list_sched["parameters"]["url"]

send_sched = copy.deepcopy(by["Send Mine"])
send_sched["id"] = str(uuid.uuid4())
send_sched["name"] = "Send Schedule"

code_t = by["Mine Check"]
NEW = [
    node("Schedule Check", code_t["type"], code_t["typeVersion"], {"jsCode": SCHEDULE_CHECK}, [fx, fy - 400]),
    sched_if,
    node("Schedule Reply", code_t["type"], code_t["typeVersion"], {"jsCode": SCHEDULE_REPLY}, [fx + 800, fy - 560]),
    node("Schedule Sent", code_t["type"], code_t["typeVersion"], {"jsCode": SCHEDULE_SENT}, [fx + 1200, fy - 560]),
]
sched_if["position"] = [fx + 200, fy - 400]
list_sched["position"] = [fx + 400, fy - 560]
NEW[2]["position"] = [fx + 600, fy - 560]
send_sched["position"] = [fx + 800, fy - 560]
NEW[3]["position"] = [fx + 1000, fy - 560]
NEW.insert(2, list_sched)
NEW.insert(4, send_sched)
for n in NEW:
    assert n["name"] not in by, n["name"]
wf["nodes"].extend(NEW)

M = lambda n: {"node": n, "type": "main", "index": 0}
assert C["Mine?"]["main"][1] == [M("Facts Check")]
C["Mine?"]["main"][1] = [M("Schedule Check")]
C["Schedule Check"] = {"main": [[M("Schedule?")]]}
C["Schedule?"] = {"main": [[M("List Schedule")], [M("Facts Check")]]}
C["List Schedule"] = {"main": [[M("Schedule Reply")]]}
C["Schedule Reply"] = {"main": [[M("Send Schedule")]]}
C["Send Schedule"] = {"main": [[M("Schedule Sent")]]}
C["Schedule Sent"] = {"main": [copy.deepcopy(C["Send Mine"]["main"][0])]}

# ---- 5. Turn Log Row
tl = by["Turn Log Row"]["parameters"]["jsCode"]
tl = sub(tl, """  let fa = null; try { fa = $('Send Facts').first().json || null; } catch (e) {}   // v286""",
         """  let fa = null; try { fa = $('Send Facts').first().json || null; } catch (e) {}   // v286
  let sch = null; try { sch = $('Schedule Sent').first().json || null; } catch (e) {}   // v302""")
tl = sub(tl, "mi ? 'my bookings' : fa ? 'room details'", "mi ? 'my bookings' : sch ? 'schedule' : fa ? 'room details'")
by["Turn Log Row"]["parameters"]["jsCode"] = tl

wf["name"] = "Project Jessie — v302 (room schedules in code)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT, len(wf["nodes"]), "nodes")
