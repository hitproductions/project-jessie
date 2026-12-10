#!/usr/bin/env python3
"""Builds workflows/project-jessie-v305.json - Project Jessie — v305 (room board for groups), 10 Dec.

Howard, 10 Dec: "what m booths are free today? i'd like to bok one" answered with every room (Room Availability's day layout),
the M booths held all day left out (that layout lists only part-booked rooms) and nobody named; "is m2 available today" the
same, M2's line on top of every room. "If I ask about M booths, just show me M booths - same for studios, conference rooms and
other groups." Also: the all-rooms grid (v304) broke its two columns at ten rooms, a gap that meant nothing.

1. Schedule Check: an availability question (free / available / vacant / open) that names rooms ("is m2 available today",
   "is studio 7 free this week") or a group ("what m booths are free today", "which studios are free tomorrow 2-5pm",
   "any conference room free?", "vocal booths free?") is a ROOM BOARD (mode board) - not the AI, not Room Availability.
   Named rooms with a time typed ("is studio 7 free at 3?") still go to Room Availability (its other-room offers).
   No date = today; at most 7 days. A group with a time adds "Free 2 – 5 PM: ..." (Booked For's times; a start alone =
   an hour). The board's header block_id ("schq|<rooms>|<group>|board|<start>|<end>") lets "tomorrow?" or "what about
   studios?" sent next show the board again (rooms / day kept). "book" in the same message no longer sends it to the AI.
2. Board Free Busy (new, after List Schedule): each board room's own calendar (free/busy), so a room booked outside KDC
   Bookings (someone's own calendar, Envoy) is booked on the board too ("booked outside KDC Bookings"). Empty for a schedule.
3. Schedule Reply: reads the events from List Schedule by name; mode board writes the board in code - every room of the
   group: "✅ Free all day", "⚠️ Booked – free outside these times" two across (*M2* / 8 AM – 3 PM · <booker>; All day ·
   name), who from the description's Booked by / ref: (else the title); grouped Studios / M booths / Rooms when mixed;
   Book a room opens the form on that day (and room, when one). Schedules (mode list) exactly as v304.
4. Build Reply __grid (Room Availability's all-rooms day): the booked rooms grouped - Studios, then M booths, then other
   rooms, each labelled when more than one group - so the column break falls between kinds.
Built on workflows/imported/project-jessie-v304-imported.json (the live download).
"""
import copy
import json
import os
import uuid

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "project-jessie-v304-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
OUT = os.path.join(ROOT, "workflows", "project-jessie-v305.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:140])
    return js.replace(a, b)


# the room resource calendars - the same map as Room Availability's Compute Availability
ra = json.load(open(os.path.join(ROOT, "workflows", "room-availability-v27.json")))
rac = [n for n in ra["nodes"] if n["name"] == "Compute Availability"][0]["parameters"]["jsCode"]
i = rac.index("const ROOMS = {")
ROOMS = rac[i:rac.index("};", i) + 2].replace("const ROOMS", "const _BOARD_CAL")

# ---------- 1. Schedule Check ----------
c = by["Schedule Check"]["parameters"]["jsCode"]
c = sub(c, "    if (nm) R.push({ name: nm, type: [].concat(f['Room Type'] || []).map(x => String((x && x.name) || x)).join(', ') }); }",
        "    if (nm) R.push({ name: nm, type: [].concat(f['Room Type'] || []).map(x => String((x && x.name) || x)).join(', '), vocal: f['Vocal Booth'] === true }); }")
c = sub(c, "  for (const m of t.matchAll(/\\bm[\\s-]?(?:booth\\s*)?([1-8])\\b/g)) put('M' + m[1]);",
        "  for (const m of t.matchAll(/\\bm[\\s-]?(?:booth\\s*)?([1-8])\\b/g)) put('M' + m[1]);\n"
        "  for (const m of t.matchAll(/\\b(?:vocal\\s+)?booth\\s+([abd])\\b/g)) put('Studio ' + m[1].toUpperCase());   // v305: \"booth a\"")
c = sub(c, "  // the last message of Jessie's: a schedule (its header block_id keeps what it listed - \"schq|<rooms>|<group>\")",
        """  // v305: the group an availability question names - singular too ("an m booth", "a conference room", "any studio")
  let aScope = scope;
  if (!named.length) {
    if (/\\bvocal\\s+booths?\\b/.test(t)) aScope = 'vocal';
    else if (!aScope && /\\b(?:an?|any)\\s+m[\\s-]?booths?\\b|\\bm[\\s-]?booth\\b/.test(t)) aScope = 'mbooths';
    else if (!aScope && /\\b(?:conference|conf|meeting)\\s+rooms?\\b/.test(t)) aScope = 'conference';
    else if (!aScope && /\\b(?:a|any|which|what)\\s+studios?\\b/.test(t)) aScope = 'studios';
  }
  // the last message of Jessie's: a schedule (its header block_id keeps what it listed - "schq|<rooms>|<group>")""")
c = sub(c, ".match(/^schq\\|([^|]*)\\|([^|]*)/);",
        ".match(/^schq\\|([^|]*)\\|([^|]*)(?:\\|(board)\\|([\\d-]*)\\|([\\d-]*))?/);   // v305: a board too")
c = sub(c, """  if (g.confirmed || g.confirmedCancel || g.confirmedMove || gate.presentedBook || gate.presentedCancel || gate.presentedMove) sc.why = 'answering a chat card';
  else if (notThis) sc.why = notThis;
  else if ((named.length || scope) && cue) { sc.rooms = named; sc.scope = named.length ? '' : scope; }
  else if (lq && winOnly && !/\\b(?:my|mine|i|me)\\b/.test(t)) { sc.rooms = lq[1] ? lq[1].split(',').filter(Boolean) : []; sc.scope = lq[2] || ''; sc.followUp = true; }""",
        """  // v305 (Howard, 10 Dec): an availability question naming rooms or a group -> the room board (only those rooms, who has them)
  const avail = /\\b(?:free|available|availability|vacant|open)\\b/.test(t);
  const fix = /\\b(?:cancel|move|moving|resched\\w*|change|delete|remove|extend|shorten)\\b/.test(t);
  const saidTime = /\\b\\d{1,2}(?::\\d{2})?\\s*(?:am|pm|nn)\\b|\\bnoon\\b|\\b\\d{1,2}:\\d{2}\\b/.test(t);
  const lqBoard = !!(lq && lq[3]);
  let board = false, keepWin = false;
  if (g.confirmed || g.confirmedCancel || g.confirmedMove || gate.presentedBook || gate.presentedCancel || gate.presentedMove) sc.why = 'answering a chat card';
  else if (avail && !fix && (named.length || aScope) && !(named.length && saidTime)) { board = true; sc.rooms = named; sc.scope = named.length ? '' : aScope; }
  else if (notThis) sc.why = notThis;
  else if ((named.length || scope) && cue) { sc.rooms = named; sc.scope = named.length ? '' : scope; }
  else if (lqBoard && (named.length || aScope) && !fix && t.split(/\\s+/).length <= 8) { board = true; keepWin = true; sc.rooms = named; sc.scope = named.length ? '' : aScope; sc.followUp = true; }
  else if (lq && winOnly && !/\\b(?:my|mine|i|me)\\b/.test(t)) { sc.rooms = lq[1] ? lq[1].split(',').filter(Boolean) : []; sc.scope = lq[2] || ''; sc.followUp = true; board = lqBoard; }""")
c = sub(c, "    const mm = t.match(", "    const mm = t.replace(/\\bmay (?=i |we |you )/g, '').match(")
c = sub(c, """    if ((Date.parse(end) - Date.parse(start)) / 86400000 > 31) { end = add(start, 31); sc.capped = true; }""",
        """    if (board && sc.defaulted) { sc.defaulted = false;   // v305: a board with no date = today, or the board's day(s) it follows
      if (keepWin && /^\\d{4}-\\d{2}-\\d{2}$/.test(lq[4] || '') && /^\\d{4}-\\d{2}-\\d{2}$/.test(lq[5] || '') && lq[5] > lq[4]) { start = lq[4]; end = lq[5]; }
      else { start = today; end = add(today, 1); } }
    if (board && (Date.parse(end) - Date.parse(start)) / 86400000 > 7) { end = add(start, 7); sc.capped7 = true; }
    if ((Date.parse(end) - Date.parse(start)) / 86400000 > 31) { end = add(start, 31); sc.capped = true; }""")
c = sub(c, """    const GROUP = { all: 'every room', studios: 'the studios', mbooths: 'the M booths', conference: 'the conference rooms' };
    sc.label = sc.rooms.length ? sc.rooms.join(' + ') : GROUP[sc.scope] || '';""",
        """    const GROUP = { all: 'every room', studios: 'the studios', mbooths: 'the M booths', conference: 'the conference rooms', vocal: 'the vocal booths' };
    sc.label = sc.rooms.length ? sc.rooms.join(' + ') : GROUP[sc.scope] || '';
    if (board) {   // v305: the rooms on the board, their calendars, the time asked about, what Book a room opens
      """ + ROOMS.replace("\n", "\n      ") + """
      const IN = { all: () => true, studios: r => /^Studio\\s/i.test(r.name), mbooths: r => /^M\\d+$/i.test(r.name),
        conference: r => /conference/i.test(r.type), vocal: r => r.vocal };
      sc.mode = 'board';
      sc.boardRooms = sc.rooms.length ? sc.rooms.slice() : R.filter(IN[sc.scope] || (() => false)).map(r => r.name);
      sc.boardTitle = sc.rooms.length ? sc.rooms.join(' + ') : { all: 'All rooms', studios: 'Studios', mbooths: 'M booths', conference: 'Conference rooms', vocal: 'Vocal booths' }[sc.scope] || 'Rooms';
      sc.fbIds = {}; for (const n of sc.boardRooms) if (_BOARD_CAL[n]) sc.fbIds[n] = _BOARD_CAL[n];
      let bf = {}; try { bf = $('Booked For').first().json || {}; } catch (e) {}
      const hm = x => /^\\d{2}:\\d{2}$/.test(String(x || '')) ? +x.slice(0, 2) * 60 + +x.slice(3, 5) : -1;
      const ws = hm(bf.timeStart), we = hm(bf.timeEnd);
      if (saidTime && bf.timeInNewest && ws >= 0) sc.win = { s: ws, e: we > ws ? we : Math.min(ws + 60, 1440) };
      const bv = {}; if (end === add(start, 1)) bv.d = start; if (sc.boardRooms.length === 1) bv.r = sc.boardRooms[0];
      if (bv.d && sc.win && sc.win.e < 1440) { const f = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); bv.s = f(sc.win.s); bv.e = f(sc.win.e); }
      sc.bookValue = Object.keys(bv).length ? JSON.stringify(bv) : 'menu';
      if (!sc.boardRooms.length) { board = false; sc.mode = ''; sc.why = 'no rooms in that group'; }
    }""")
c = sub(c, "    Object.assign(sc, { go: !!sc.channel, why: sc.followUp ? 'a new date range for the schedule' : 'a room schedule', start, end,",
        "    if (!sc.why) Object.assign(sc, { go: !!sc.channel, why: board ? (sc.followUp ? 'the room board again' : 'a room board') : sc.followUp ? 'a new date range for the schedule' : 'a room schedule', start, end,")
by["Schedule Check"]["parameters"]["jsCode"] = c

# ---------- 2. Board Free Busy ----------
ls = by["List Schedule"]
fbn = copy.deepcopy(ls)
fbn["id"] = str(uuid.uuid4())
fbn["name"] = "Board Free Busy"
fbn["position"] = [ls["position"][0] + 220, ls["position"][1] + 200]
fbn["parameters"] = {
    "method": "POST",
    "url": "https://www.googleapis.com/calendar/v3/freeBusy",
    "authentication": "predefinedCredentialType",
    "nodeCredentialType": "googleCalendarOAuth2Api",
    "sendBody": True,
    "specifyBody": "json",
    "jsonBody": "={{ JSON.stringify({ timeMin: $('Schedule Check').first().json.scheduleCheck.timeMin, timeMax: $('Schedule Check').first().json.scheduleCheck.timeMax, timeZone: 'Asia/Manila', items: Object.values($('Schedule Check').first().json.scheduleCheck.fbIds || {}).map(id => ({ id })) }) }}",
    "options": {},
}
wf["nodes"].append(fbn)
C = wf["connections"]
assert C["List Schedule"]["main"] == [[{"node": "Schedule Reply", "type": "main", "index": 0}]]
C["List Schedule"]["main"] = [[{"node": "Board Free Busy", "type": "main", "index": 0}]]
C["Board Free Busy"] = {"main": [[{"node": "Schedule Reply", "type": "main", "index": 0}]]}

# ---------- 3. Schedule Reply ----------
r = by["Schedule Reply"]["parameters"]["jsCode"]
r = sub(r, "const res = $input.first().json || {};",
        "const res = (() => { try { return $('List Schedule').first().json || {}; } catch (e) { return {}; } })();   // v305: Board Free Busy comes between")
BOARD = r"""
// v305 (Howard, 10 Dec): the room board - an availability question about rooms or a group, only those rooms, who has them
if (sc.mode === 'board') {
  const fb = $input.first().json || {}, fbCal = fb.calendars || null, ids = sc.fbIds || {};
  const cls = n => /^Studio\s/i.test(n) ? 0 : /^M\d/i.test(n) ? 1 : 2, CL = ['Studios', 'M booths', 'Rooms'];
  const rooms = (sc.boardRooms || []).slice().sort((a, b) => cls(a) - cls(b) || a.localeCompare(b, 'en', { numeric: true }));
  const dayList = []; for (let d = sc.start; d < sc.end; d = add(d, 1)) dayList.push(d);
  const E = {}; for (const d of dayList) { E[d] = {}; for (const rm of rooms) E[d][rm] = []; }
  const loc = x => new Date(new Date(x).getTime() + 8 * 3600000).toISOString().slice(0, 16);
  const mins = x => +x.slice(11, 13) * 60 + +x.slice(14, 16);
  const place = (rm, a, b, who, outside) => { for (const d of dayList) {
    const ds = d + 'T00:00', de = add(d, 1) + 'T00:00'; if (a >= de || b <= ds) continue;
    const s = a <= ds ? 0 : mins(a), e = b >= de ? 1440 : mins(b); if (e <= s) continue;
    if (outside && E[d][rm].some(x => !x.outside && x.s < e && s < x.e)) continue;   // the KDC booking already shows it
    E[d][rm].push({ s, e, who, outside }); } };
  if (items) for (const ev of items) {
    if (!ev || ev.status === 'cancelled') continue;
    const rs = (ev.attendees || []).filter(a => (a.resource || /@resource\.calendar\.google\.com$/i.test(String(a.email || ''))) && a.responseStatus !== 'declined')
      .map(a => roomName(a.displayName).toLowerCase()).filter(Boolean);
    const hit = rooms.filter(x => rs.indexOf(x.toLowerCase()) !== -1); if (!hit.length) continue;
    let a, b;
    if (ev.start && ev.start.dateTime) { a = loc(ev.start.dateTime); b = loc(ev.end.dateTime); }
    else { const sd = String((ev.start && ev.start.date) || ''); if (!sd) continue; a = sd + 'T00:00'; b = String((ev.end && ev.end.date) || add(sd, 1)) + 'T00:00'; }
    const p = people(ev);
    const who = p.by ? p.by.replace(/\s*\(for [^)]*\)\s*$/, '') : String(ev.summary || '').replace(/[*_~`]/g, '').trim().slice(0, 40);
    for (const x of hit) place(x, a, b, who, false);
  }
  let fbOk = !!fbCal;
  if (fbCal) for (const x of rooms) { const cal = fbCal[ids[x]]; if (!cal) continue;
    if (cal.errors && cal.errors.length) { fbOk = false; continue; }
    for (const bz of cal.busy || []) place(x, loc(bz.start), loc(bz.end), 'booked outside KDC Bookings', true); }
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const span = (s, e) => { if (s === 0 && e === 1440) return 'All day';
    const A = t12(hhmm(s)), B = e >= 1440 ? '12 AM' : t12(hhmm(e)), pa = A.slice(-2), pb = B.slice(-2);
    return (pa === pb && e < 1440 ? A.slice(0, -3) : A) + ' – ' + B; };
  const _DL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const _ML = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayFull = d => { const x = new Date(d + 'T12:00:00Z'); return _DL[x.getUTCDay()] + ', ' + _ML[x.getUTCMonth()] + ' ' + x.getUTCDate(); };
  const one = dayList.length === 1, sec = s => ({ type: 'section', text: md(s) });
  const out = [];
  const head = one ? '🗓️ *' + sc.boardTitle + ' – ' + dayFull(dayList[0]) + '*'
    : '🗓️ *' + sc.boardTitle + ' – ' + _md(dayList[0]) + ' to ' + _md(dayList[dayList.length - 1]) + '*';
  out.push({ type: 'section', block_id: ('schq|' + (sc.rooms || []).join(',') + '|' + (sc.scope || '') + '|board|' + sc.start + '|' + sc.end).slice(0, 250), text: md(head) });
  if (!items) out.push(sec('⚠️ The calendar couldn’t be read. Try again in a moment.'));
  else dayList.forEach((d, k) => {
    if (!one) { if (k) out.push({ type: 'divider' }); out.push(sec('*' + dayFull(d) + '*')); }
    const free = rooms.filter(x => !E[d][x].length), busy = rooms.filter(x => E[d][x].length);
    const txt = [];
    let same = false;
    if (sc.win) { const w = sc.win, ok = rooms.filter(x => !E[d][x].some(y => y.s < w.e && w.s < y.e));
      same = ok.join() === free.join();   // the same rooms free all day: one list
      txt.push(ok.length ? '✅ *Free ' + span(w.s, w.e) + '*' + (same ? ' – and all day' : '') + '\n' + ok.join(' · ') : '⛔ *Nothing free ' + span(w.s, w.e) + '*'); }
    if (free.length && !same) txt.push((sc.win ? '*Free all day*' : '✅ *Free all day*') + '\n' + free.join(' · '));
    else if (!sc.win) txt.push('⛔ *Nothing free all day*');
    if (txt.length) out.push(sec(txt.join('\n\n')));
    if (busy.length) {
      out.push(sec('⚠️ *Booked* – free outside these times'));
      const groups = [0, 1, 2].map(g => busy.filter(x => cls(x) === g)).filter(g => g.length);
      for (const g of groups) {
        if (groups.length > 1) out.push({ type: 'context', elements: [md(CL[cls(g[0])])] });
        const cells = g.map(x => { const seen = {}, rows = E[d][x].sort((p, q) => p.s - q.s || p.e - q.e)
            .map(y => span(y.s, y.e) + (y.who ? ' · ' + y.who : '')).filter(l => !seen[l] && (seen[l] = 1));
          return md('*' + x + '*\n' + rows.slice(0, 6).join('\n') + (rows.length > 6 ? '\n+' + (rows.length - 6) + ' more' : '')); });
        for (let i = 0; i < cells.length; i += 10) out.push({ type: 'section', fields: cells.slice(i, i + 10) });
      }
    }
  });
  const tail = [];
  if (items && !fbOk) tail.push({ type: 'context', elements: [md('Rooms booked outside KDC Bookings may be missing – their calendars couldn’t be read.')] });
  if (sc.capped7) tail.push({ type: 'context', elements: [md('Showing 7 days. Ask from a later date to see more.')] });
  tail.push({ type: 'actions', block_id: 'menu_nav', elements: [
    { type: 'button', style: 'primary', action_id: 'open_book', value: String(sc.bookValue || 'menu'), text: { type: 'plain_text', text: 'Book a room' } },
    { type: 'button', action_id: 'my_bookings', value: 'menu', text: { type: 'plain_text', text: 'My bookings' } } ] });
  const plain = sc.boardTitle + ' – ' + (one ? dayFull(dayList[0]) : _md(dayList[0]) + ' to ' + _md(dayList[dayList.length - 1]));
  const msgs = []; let cur = [], size = 0;
  for (const b of out) { const n = JSON.stringify(b).length; if (cur.length && (cur.length >= 40 || size + n > 11000)) { msgs.push(cur); cur = []; size = 0; } cur.push(b); size += n; }
  if (cur.length + tail.length > 48) { msgs.push(cur); cur = []; }
  msgs.push(cur.concat(tail));
  return msgs.map((blocks, i) => ({ json: { channel: sc.channel, text: i ? plain + ' (cont.)' : plain, blocks } }));
}
"""
r = sub(r, "const items = Array.isArray(res.items) ? res.items : null;\n",
        "const items = Array.isArray(res.items) ? res.items : null;\n" + BOARD)
by["Schedule Reply"]["parameters"]["jsCode"] = r

# ---------- 4. Build Reply: the all-rooms grid grouped by kind ----------
b = by["Build Reply"]["parameters"]["jsCode"]
b = sub(b, """    out.push({ type: 'section', text: { type: 'mrkdwn', text: '⚠️ *Booked* – free outside these times' } });
    for (let i = 0; i < cells.length; i += 10) out.push({ type: 'section', fields: cells.slice(i, i + 10).map(c => ({ type: 'mrkdwn', text: c })) });""",
        """    out.push({ type: 'section', text: { type: 'mrkdwn', text: '⚠️ *Booked* – free outside these times' } });
    // v305: grouped by kind - Studios, M booths, other rooms - so the column break falls between kinds
    const _k = c => { const n = (String(c).match(/^\\*([^*]+)\\*/) || [])[1] || ''; return /^Studio\\s/i.test(n) ? 0 : /^M\\d/i.test(n) ? 1 : 2; };
    const _gs = [0, 1, 2].map(k => cells.filter(c => _k(c) === k)).filter(g => g.length);
    for (const g of _gs) {
      if (_gs.length > 1) out.push({ type: 'context', elements: [{ type: 'mrkdwn', text: ['Studios', 'M booths', 'Rooms'][_k(g[0])] }] });
      for (let i = 0; i < g.length; i += 10) out.push({ type: 'section', fields: g.slice(i, i + 10).map(c => ({ type: 'mrkdwn', text: c })) });
    }""")
by["Build Reply"]["parameters"]["jsCode"] = b

wf["name"] = "Project Jessie — v305 (room board for groups)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT)
