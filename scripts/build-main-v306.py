#!/usr/bin/env python3
"""Builds workflows/project-jessie-v306.json - Project Jessie — v306 (person questions), 10 Dec.

1. PENDING 167 (Howard, 4 Dec): "Does Topet have any bookings today?" was answered by the AI - Find Booking by title, then a
   wordy reply about titles. Now Schedule Check finds a person in Bookers (full name, first name, a "Goes by" nickname from Info,
   or initials typed in capitals; a first name that is also a common word - May, Joy, Mark ... - only when typed with a capital)
   in a question about bookings ("does X have any bookings today", "is X booked tomorrow", "what does X have this week", "where is
   X today", "may booking ba si X"), and Schedule Reply lists that person's bookings in code, read-only: the bookings they made
   (ref:), are on (team:), engineer / arrange (Engineer: / Arranger: line), made by hand (creator email) or whose title ends in
   their initials (a hand-made one, PENDING 161's rule) - time, room, title, and their part when they did not book it ("engineer",
   "booked by Y"). Never the note. Up to 3 people at once; a first name two people share -> "Which X?" with both full names. The
   header block_id "schp|<ids>|<start>|<end>" lets "tomorrow?" / "next week" / "what about Lito?" follow it. Booking requests,
   changes, rooms and groups of rooms are unchanged (Form Offer, Change Offer, the room schedule / board come first).
2. Usage report (9 Dec), a typed miss: "Can you change my booking to whole-day in M7?" (twice) was read as a booking named
   "whole-day". Change Offer now reads whole / all / full day as the new time (12:00 AM - 12:00 AM, the Change form's All day)
   and leaves those words out of the title search.
3. Usage report, a typed miss: "Meron bang apogee sa studio F?" went to the AI, which listed all of Studio F's equipment. Facts
   Check now takes "meron / mayroon / may ... (ba) sa <room>", "may ... ba ang <room>" and "is there (a / an) ... in <room>" as a
   one-room gear question: "Airtable doesn't list apogee for Studio F" / "Studio F has symphony:" first, then the room.
Built on workflows/imported/project-jessie-v305-imported.json (the live download, 10 Dec ~15:10).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "project-jessie-v305-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
OUT = os.path.join(ROOT, "workflows", "project-jessie-v306.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:140])
    return js.replace(a, b)


# ---------------------------------------------------------------- 1. Schedule Check: a person's bookings
c = by["Schedule Check"]["parameters"]["jsCode"]
c = sub(c, """  const lqBoard = !!(lq && lq[3]);
  let board = false, keepWin = false;""", """  const lqBoard = !!(lq && lq[3]);
  // v306 (PENDING 167): a question about a person's bookings - who, from Bookers (full name, first name, "Goes by", initials in
  // capitals); a first name that is also a common word only when typed with a capital. Up to 3 people; a shared first name -> ask.
  const _B = []; try { for (const it of $('All Bookers').all()) { const f = ((it && it.json) || {}).fields || {}; if (f.Name) _B.push(f); } } catch (e) {}
  const _raw = String(trig.text || '').replace(/<[^>]+>/g, ' ');
  const _idOf = f => String((f && f['Slack User ID']) || '').split(/[\\s,]+/).filter(Boolean)[0] || '';
  const _esc = s => s.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&');
  const _in = (w, s) => new RegExp('(?:^|[^a-z0-9])' + _esc(w) + '(?![a-z0-9])').test(s);
  const _norm = s => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\\s-]/g, ' ').replace(/\\s+/g, ' ').trim();
  const _COMMON = new Set(('may will joy mark grace faith hope april june july august sunny dawn rich art bill gene max ray rose sky star summer '
    + 'jean ken lee pat sam don jun van al ed bo boy girl love angel king queen prince sweet honey baby cherry crystal ivy jade pearl ruby '
    + 'mon tue wed thu fri sat sun jan feb mar apr aug sep sept oct nov dec studio room booth free all day').split(' '));
  const _NOINI = new Set('AM PM OK QA IT BD VO TV PC HR SA NA ID DM MY HI NO SO GO UP IN ON AT TO OF OR'.split(' '));
  const _full = [], _part = {};
  for (const f of _B) {
    const nm = _norm(f.Name);
    if (nm.split(' ').length > 1 && _in(nm, t)) { if (_full.indexOf(f) === -1) _full.push(f); continue; }
    const al = ((String(f.Info || '').match(/goes by\\s+([^\\n]*)/i) || [])[1] || '').split(/,|\\/|\\bor\\b|\\band\\b|;/).map(_norm).filter(x => x.length >= 2);
    for (const w of [nm.split(' ')[0]].concat(al)) {
      if (!w || w.length < 2 || !_in(w, t)) continue;
      if (_COMMON.has(w) && !new RegExp('(?:^|[^A-Za-z])' + _esc(w.charAt(0).toUpperCase() + w.slice(1)) + '(?![a-z])').test(_raw)) continue;
      const k = 'w:' + w; if (!(_part[k] = _part[k] || []).includes(f)) _part[k].push(f);
    }
    const ini = String(f.Initials || '').trim().toUpperCase();
    if (/^[A-Z]{2,3}$/.test(ini) && !_NOINI.has(ini) && new RegExp('(?:^|[^A-Za-z0-9])' + ini + '(?![A-Za-z0-9])').test(_raw)) {
      const k = 'i:' + ini; if (!(_part[k] = _part[k] || []).includes(f)) _part[k].push(f); }
  }
  let _who = _full.slice(), _amb = null;
  for (const k of Object.keys(_part)) { const fs = _part[k];
    if (k.startsWith('w:') && _full.some(x => _in(k.slice(2), _norm(x.Name)))) continue;   // a full name typed settles a shared first name
    if (fs.length === 1) { if (!_who.includes(fs[0]) && !_full.some(x => _idOf(x) && _idOf(x) === _idOf(fs[0]))) _who.push(fs[0]); }
    else if (!fs.some(x => _who.includes(x)) && !_amb) _amb = { word: k.slice(2), names: fs.map(x => String(x.Name)) }; }
  if (_who.length) _amb = null;
  const _at = f => { const ws = [_norm(f.Name), _norm(f.Name).split(' ')[0]].concat(((String(f.Info || '').match(/goes by\\s+([^\\n]*)/i) || [])[1] || '').split(/,|\\/|\\bor\\b|\\band\\b|;/).map(_norm));
    let at = 1e9; for (const w of ws) if (w && w.length >= 2) { const m = new RegExp('(?:^|[^a-z0-9])' + _esc(w) + '(?![a-z0-9])').exec(t); if (m && m.index < at) at = m.index; }
    const ini = String(f.Initials || '').trim().toUpperCase(); const mi = ini ? new RegExp('(?:^|[^A-Za-z0-9])' + ini + '(?![A-Za-z0-9])').exec(_raw) : null;
    return mi && mi.index < at ? mi.index : at; };
  _who.sort((a, b) => _at(a) - _at(b));   // in the order typed
  _who = _who.slice(0, 3);
  const _lp = String(((((lb && lb.blocks) || [])[0]) || {}).block_id || '').match(/^schp\\|([A-Za-z0-9,]*)\\|([\\d-]*)\\|([\\d-]*)/);
  const _pCue = /\\b(?:bookings?|booked|sessions?|schedules?|sched|calendar|busy|free|available|availability|reservations?|naka[\\s-]?book|nakabook)\\b/.test(t)
    || (/\\b(?:what|whats|anything|where|wheres)\\b/.test(t) && (winWord || /\\b(?:have|has|got|doing)\\b/.test(t)));
  const _pBook = /\\b(?:book|rebook|reserve)\\b/.test(t), _pFix = /\\b(?:cancel|move|moving|resched\\w*|change|delete|remove|extend|shorten)\\b/.test(t);
  let person = false;
  const _pOk = !named.length && !aScope && !scope && !_pBook && !_pFix;
  let board = false, keepWin = false;""")
c = sub(c, """  if (g.confirmed || g.confirmedCancel || g.confirmedMove || gate.presentedBook || gate.presentedCancel || gate.presentedMove) sc.why = 'answering a chat card';
  else if (avail""", """  if (g.confirmed || g.confirmedCancel || g.confirmedMove || gate.presentedBook || gate.presentedCancel || gate.presentedMove) sc.why = 'answering a chat card';
  else if (_pOk && (_who.length || _amb) && (_pCue || (_lp && t.split(/\\s+/).length <= 6))) { person = true; }   // v306 (PENDING 167)
  else if (_pOk && _lp && winOnly && !/\\b(?:my|mine|i|me)\\b/.test(t)) { person = true; sc.followUp = true;   // v306: "tomorrow?" after a person's list
    _who = _lp[1].split(',').filter(Boolean).map(id => _B.find(f => _idOf(f) === id)).filter(Boolean); if (!_who.length) person = false; }
  else if (avail""")
c = sub(c, """  if (!sc.why && !sc.rooms.length && !sc.scope) sc.why = 'nothing to list';""",
        """  if (!sc.why && !sc.rooms.length && !sc.scope && !person) sc.why = 'nothing to list';""")
c = sub(c, """    if (board && sc.defaulted) { sc.defaulted = false;""", """    if (person && _lp && !sc.followUp && sc.defaulted && t.split(/\\s+/).length <= 6 && /^\\d{4}-\\d{2}-\\d{2}$/.test(_lp[2] || '') && _lp[3] > _lp[2]) { start = _lp[2]; end = _lp[3]; sc.defaulted = false; }   // v306: "what about Lito?" - the same days
    if (board && sc.defaulted) { sc.defaulted = false;""")
c = sub(c, """    if (!sc.why) Object.assign(sc, { go: !!sc.channel, why: board ?""", """    if (person) {   // v306 (PENDING 167): who, for Schedule Reply - their ids, emails, and initials when theirs alone
      const _cb = f => [].concat(f.Authority || []).some(a => /^client booking$/i.test(String((a && a.name) || a).trim()));
      const _iniOwn = f => { const q = String(f.Initials || '').trim().toUpperCase(); if (!q) return '';
        let h = _B.filter(x => String(x.Initials || '').trim().toUpperCase() === q); if (h.length > 1) h = h.filter(_cb);
        return h.length === 1 && _idOf(h[0]) === _idOf(f) ? q : ''; };
      sc.mode = 'person';
      sc.people = _who.map(f => ({ name: String(f.Name), id: _idOf(f), ini: _iniOwn(f),
        emails: [f.Email, f['Alt email']].map(x => String(x || '').trim().toLowerCase()).filter(x => /@/.test(x)) }));
      if (!sc.people.length && _amb) sc.ambiguous = _amb;
      sc.label = sc.people.map(p => p.name).join(' + ');
    }
    if (!sc.why) Object.assign(sc, { go: !!sc.channel, why: person ? (sc.ambiguous ? 'a person - which one?' : sc.followUp ? 'a new date range for the person' : 'a person\\'s bookings') : board ?""")
c = sub(c, "// never throws (on any doubt, the AI as before). Free / available -> Room Availability; a room's setup -> Facts Check.",
        "// never throws (on any doubt, the AI as before). Free / available -> Room Availability; a room's setup -> Facts Check.\n"
        "// v306 (PENDING 167): a question about a person's bookings (\"does Topet have any bookings today?\") -> their bookings, in code.")
# v306: Tagalog "may" ("there is") is not the month unless after in / of / this / next / until ...; bukas = tomorrow, ngayon = today
c = sub(c, "|| /\\b(?:today|tonight|tomorrow|tom|tmrw|this week|", "|| /\\b(?:today|tonight|tomorrow|tom|tmrw|bukas|ngayon|this week|")
c = sub(c, "const mm = t.replace(/\\bmay (?=i |we |you )/g, '')",
        "const mm = t.replace(/\\bmay (?=i |we |you )/g, '').replace(/\\bmay\\b(?!\\s*\\d)/g, (w, o, s) => /\\b(?:in|of|for|this|next|until|till|during|by|from|the|on|to|month)\\s+$/.test(s.slice(0, o)) || s.slice(o).trim() === 'may' ? w : ' ')")
c = sub(c, "else if (!start && /\\b(?:today|tonight|now)\\b/.test(t))", "else if (!start && /\\b(?:today|tonight|now|ngayon)\\b/.test(t))")
c = sub(c, "else if (!start && /\\b(?:tomorrow|tom|tmrw)\\b/.test(t))", "else if (!start && /\\b(?:tomorrow|tom|tmrw|bukas)\\b/.test(t))")
by["Schedule Check"]["parameters"]["jsCode"] = c

# ---------------------------------------------------------------- 1. Schedule Reply: the person's list
c = by["Schedule Reply"]["parameters"]["jsCode"]
c = sub(c, """// v305 (Howard, 10 Dec): the room board""", """// v306 (PENDING 167): a person's bookings, read-only - the ones they made, are on, engineer / arrange, made by hand, or whose
// hand-made title ends in their initials; time, room, title, their part when they did not book it. Never the note.
if (sc.mode === 'person') {
  const one = sc.end === add(sc.start, 1);
  const _DL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const _ML = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayFull = d => { const x = new Date(d + 'T12:00:00Z'); return _DL[x.getUTCDay()] + ', ' + _ML[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
  const span = _md(sc.start) + (one ? '' : ' to ' + _md(add(sc.end, -1)));
  const sec = s => ({ type: 'section', text: md(s) });
  const inits = tt => { const s = String(tt || '').split(/\\s*[\\/|]\\s*/); if (s.length < 2) return [];
    const w = s[s.length - 1].trim().split(/\\s+x\\s+|\\s*[,+&]\\s*|\\s+/i).filter(Boolean); return w.length && w.every(x => /^[A-Z]{2,4}$/.test(x)) ? w : []; };
  const names = s => String(s || '').split(/\\s*,\\s*|\\s+and\\s+|\\s*&\\s*/).map(x => x.trim().toLowerCase()).filter(Boolean);
  const partOf = (e, P) => {
    const d = String(e.description || '').split(/\\n|<br\\s*\\/?>/i)[0].replace(/(?:^|\\|)\\s*Notes?:.*$/i, '');
    const ref = (d.match(/ref:\\s*([A-Za-z0-9]+)/) || [])[1] || '';
    const team = ((d.match(/team:\\s*([^|]+)/) || [])[1] || '').split(/[\\s,]+/).filter(Boolean);
    const f = k => ((d.match(new RegExp('(?:^|\\\\|)\\\\s*' + k + ':\\\\s*([^|]+)', 'i')) || [])[1] || '').trim();
    const nm = P.name.toLowerCase();
    if (P.id && ref === P.id) return 'booker';
    if (names(f('Engineer')).indexOf(nm) !== -1) return 'engineer';
    if (names(f('Arranger')).indexOf(nm) !== -1) return 'arranger';
    if (P.id && team.indexOf(P.id) !== -1) return 'on';
    if (!ref && !team.length) {
      if (e.creator && P.emails.indexOf(String(e.creator.email || '').toLowerCase()) !== -1) return 'booker';
      if (P.ini && inits(e.summary).indexOf(P.ini) !== -1) return 'booker';
    }
    return '';
  };
  const out = [];
  const head = sc.ambiguous ? '🗓️ *Which ' + sc.ambiguous.word.charAt(0).toUpperCase() + sc.ambiguous.word.slice(1) + '?*'
    : '🗓️ *' + sc.label + ' – ' + (one ? dayFull(sc.start) : span) + '*';
  out.push({ type: 'section', block_id: ('schp|' + (sc.people || []).map(p => p.id).filter(Boolean).join(',') + '|' + sc.start + '|' + sc.end).slice(0, 250), text: md(head) });
  if (sc.ambiguous) out.push(sec('More than one person goes by that: ' + sc.ambiguous.names.map(n => '*' + n + '*').join(', ') + '. Ask again with the full name.'));
  else if (!items) out.push(sec('⚠️ The calendar couldn’t be read. Try again in a moment.'));
  else for (const P of sc.people || []) {
    const rows = [];
    for (const e of items) {
      if (!e || e.status === 'cancelled') continue;
      const part = partOf(e, P); if (!part) continue;
      const rooms = (e.attendees || []).filter(a => (a.resource || /@resource\\.calendar\\.google\\.com$/i.test(String(a.email || ''))) && a.responseStatus !== 'declined')
        .map(a => roomName(a.displayName)).filter(Boolean);
      const local = x => new Date(new Date(x).getTime() + 8 * 3600000).toISOString();
      let sd, ed, s = '', en = '';
      if (e.start && e.start.dateTime) { const a = local(e.start.dateTime), b = local(e.end.dateTime); sd = a.slice(0, 10); ed = b.slice(0, 10); s = a.slice(11, 16); en = b.slice(11, 16); }
      else { sd = String((e.start && e.start.date) || ''); ed = String((e.end && e.end.date) || add(sd, 1)); }
      const allDay = !s || (s === '00:00' && en === '00:00');
      const p = people(e);
      const tag = part === 'engineer' ? ' · engineer' : part === 'arranger' ? ' · arranger'
        : part === 'on' && p.by && p.by.toLowerCase() !== P.name.toLowerCase() ? ' · booked by ' + p.by.replace(/\\s*\\(for [^)]*\\)\\s*$/, '') : '';
      const row = { s: allDay ? '' : s, e: allDay ? '' : en, rooms: rooms.length ? rooms : [roomName(e.location)].filter(Boolean),
        t: String(e.summary || '(no title)').replace(/[*_~`]/g, ''), tag };
      const days = allDay ? (() => { const a = []; for (let d = sd; d < (ed > sd ? ed : add(sd, 1)); d = add(d, 1)) a.push(d); return a; })() : [sd];
      for (const d of days) if (d >= sc.start && d < sc.end) rows.push(Object.assign({ d }, row));
    }
    rows.sort((a, b) => (a.d + (a.s || '00:00')).localeCompare(b.d + (b.s || '00:00')));
    const line = r => '• ' + (r.s ? t12(r.s) + ' – ' + t12(r.e) : 'All day') + (r.rooms.length ? ' · *' + r.rooms.join(' + ') + '*' : '') + ' · ' + r.t + r.tag;
    const who = sc.people.length > 1 ? '*' + P.name + '*' : '';
    if (!rows.length) { out.push(sec((who ? who + '\\n' : '') + 'Nothing booked' + (who ? '' : ' for ' + P.name.split(' ')[0]) + (one ? ' that day.' : ' then.'))); continue; }
    const lines = []; let lastD = '';
    for (const r of rows) { if (!one && r.d !== lastD) { lines.push((lines.length ? '\\n' : '') + '*' + dayLong(r.d) + '*'); lastD = r.d; } lines.push(line(r)); }
    let chunk = who;
    for (const l of lines) { const nx = chunk ? chunk + '\\n' + l : l; if (nx.length > 2900) { out.push(sec(chunk)); chunk = l.replace(/^\\n/, ''); } else chunk = nx; }
    if (chunk) out.push(sec(chunk));
  }
  const tail = [];
  if (sc.capped) tail.push({ type: 'context', elements: [md('Showing the first 31 days. Ask from a later date to see more.')] });
  else if (sc.defaulted && !sc.ambiguous) tail.push({ type: 'context', elements: [md('The rest of this week. Send other dates (e.g. “tomorrow”, “next week”) to see those.')] });
  tail.push({ type: 'actions', block_id: 'menu_nav', elements: [
    { type: 'button', style: 'primary', action_id: 'open_book', value: 'menu', text: { type: 'plain_text', text: 'Book a room' } },
    { type: 'button', action_id: 'my_bookings', value: 'menu', text: { type: 'plain_text', text: 'My bookings' } } ] });
  const plain = sc.ambiguous ? 'Which ' + sc.ambiguous.word + '?' : sc.label + ' – ' + span;
  const msgs = []; let cur = [], size = 0;
  for (const b of out) { const n = JSON.stringify(b).length; if (cur.length && (cur.length >= 40 || size + n > 11000)) { msgs.push(cur); cur = []; size = 0; } cur.push(b); size += n; }
  if (cur.length + tail.length > 48) { msgs.push(cur); cur = []; }
  msgs.push(cur.concat(tail));
  return msgs.map((blocks, i) => ({ json: { channel: sc.channel, text: i ? plain + ' (cont.)' : plain, blocks } }));
}

// v305 (Howard, 10 Dec): the room board""")
by["Schedule Reply"]["parameters"]["jsCode"] = c

# ---------------------------------------------------------------- 2. Change Offer: whole / all / full day is the new time
c = by["Change Offer"]["parameters"]["jsCode"]
c = sub(c, """    const rooms = []; { let m; const r1 = /\\bstudio\\s*([1-8a-fm])\\b/gi;""",
        """    // v306 (usage report, 9 Dec: "change my booking to whole-day in M7" was searched for a booking named "whole-day"): all day
    const _wd = !cancel && /\\b(?:whole|all|full|buong)[\\s-]?(?:day|araw)\\b/i.test(t);
    if (_wd && !s) { s = '00:00'; e = '00:00'; }
    const rooms = []; { let m; const r1 = /\\bstudio\\s*([1-8a-fm])\\b/gi;""")
c = sub(c, "pa-cancel pa-move pa-change pa-resched pa-book').split(' '));",
        "pa-cancel pa-move pa-change pa-resched pa-book whole full whole-day all-day full-day buong araw').split(' '));   // v306")
by["Change Offer"]["parameters"]["jsCode"] = c

# ---------------------------------------------------------------- 3. Facts Check: Taglish and "is there a ... in <room>"
c = by["Facts Check"]["parameters"]["jsCode"]
c = sub(c, """      const gear = /\\b(?:equipment|gear|setup""", """      // v306 (usage report: "Meron bang apogee sa studio F?" went to the AI): Taglish and "is there a … in <room>" ask about one thing
      const m3 = t.match(new RegExp('^(?:meron|mayroon|may|merong)\\\\s+(?!(?:i|we|you|they|he|she)\\\\s)(?:bang?\\\\s+|ba\\\\s+(?:ng\\\\s+)?)?(.+?)\\\\s+(?:ba\\\\s+)?(?:sa|in|ang|yung)\\\\s+(?:the\\\\s+)?' + nm + '(?:\\\\s+(?:ba|po|naman))*$'))
        || t.match(new RegExp('^(?:is|are)\\\\s+there\\\\s+(?:an?\\\\s+|any\\\\s+)?(.+?)\\\\s+in\\\\s+(?:the\\\\s+)?' + nm + '$'));
      const gear = !!m3 || /\\b(?:equipment|gear|setup""")
c = sub(c, """        const m2 = t.match(new RegExp('^(?:does|do|is there|has)""", """        const m2 = m3 || t.match(new RegExp('^(?:does|do|is there|has)""")
c = sub(c, "|| /\\brooms? with\\b/.test(t);", "|| /\\brooms? with\\b/.test(t)\n    || /^(?:meron|mayroon|merong)\\b/.test(t) || /^may\\b.*\\bba(?:ng)?\\b/.test(t);   // v306: Taglish questions with no \"?\"")
by["Facts Check"]["parameters"]["jsCode"] = c

wf["name"] = "Project Jessie — v306 (person questions)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT)
