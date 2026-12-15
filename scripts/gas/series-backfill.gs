/**
 * Jessie - series backfill (PENDING 118, 15 Dec 2026)
 *
 * Repeating bookings made before Book Series v15 have no series id, so My bookings shows no "🔁 Repeats until …", no
 * Cancel series, and the Change form never asks "Which dates?". This finds those series on the KDC Bookings calendar
 * (from today on), lists them in a sheet for review, and - only for the rows you tick - writes the same two private
 * properties Book Series v15 writes: jseries (the series id) and jslast (its last date). Nothing anyone reads changes:
 * not the title, the description, the guests or the time, and nobody gets an email (sendUpdates: none).
 *
 * How a series is found: Jessie's own bookings (a "ref:" on the event) with the same title, the same booker, the same
 * start / end time of day and the same rooms, created by one Book Series run (each date within 15 minutes of the one
 * before). Two dates at least. A date that was changed on its own since (another time, another room) drops out of its
 * series - it stays a single booking. Google's own repeating events (made by hand in Calendar) are left alone.
 *
 * Set up (once):
 *   1. A new Google Sheet (any name, e.g. "Jessie series backfill"), on an account that can edit KDC Bookings.
 *   2. Extensions -> Apps Script. Paste this file over the empty Code.gs. Save.
 *   3. Left bar: Services (+) -> Google Calendar API -> Add (identifier "Calendar"). CalendarApp cannot write private
 *      properties; the Calendar API can.
 * Run (Run button, function picked in the bar at the top; allow access the first time):
 *   listSeries   - reads only. Fills the "Series backfill" tab: one row per series found, Apply ticked.
 *                  Read it; untick any row that is not one repeating booking.
 *   applySeries  - tags every ticked row's dates. Status says "Tagged n". Safe to run again (tagged dates are skipped;
 *                  a run cut off by Apps Script's 6-minute limit carries on where it stopped).
 *   undoSeries   - for the ticked rows: clears the series id (jseries = "") so Jessie treats the dates as single
 *                  bookings again.
 * Import Jessie's Cancel series / Change series builds first (Cancel v44, Move v65, Book Session v143, Book Series v15,
 * Slack Interactions v117, main v313); the tags do nothing until those are live.
 */

const CAL_ID = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com';   // KDC Bookings
const TZ = 'Asia/Manila';
const SHEET = 'Series backfill';
const DAYS_AHEAD = 400;          // series run up to six months; this reaches past any of them
const RUN_GAP_MIN = 15;          // dates of one Book Series run are created within this many minutes of each other
const HEAD = ['Apply', 'Series id', 'Title', 'Booked by', 'Time', 'Room(s)', 'Dates', 'First', 'Last', 'Created', 'Status', 'Event ids'];

function listSeries() {
  const now = new Date();
  const t0 = Utilities.formatDate(now, TZ, "yyyy-MM-dd'T'00:00:00+08:00");
  const t1 = Utilities.formatDate(new Date(now.getTime() + DAYS_AHEAD * 86400000), TZ, "yyyy-MM-dd'T'00:00:00+08:00");
  const evs = [];
  let page;
  do {
    const r = Calendar.Events.list(CAL_ID, { timeMin: t0, timeMax: t1, singleEvents: true, showDeleted: false, maxResults: 2500, pageToken: page });
    (r.items || []).forEach(e => evs.push(e));
    page = r.nextPageToken;
  } while (page);

  const groups = {};
  let skippedTagged = 0;
  evs.forEach(e => {
    if (e.status === 'cancelled' || e.recurringEventId) return;                           // Google's own repeats: not Jessie's
    const p = (e.extendedProperties && e.extendedProperties.private) || {};
    if (/^[a-z0-9]{6,24}$/.test(String(p.jseries || ''))) { skippedTagged++; return; }    // already in a series
    const line = String(p.jline || String(e.description || '').split('\n')[0]);          // Studio M keeps Jessie's line here
    const ref = (line.match(/ref:\s*([A-Z0-9]+)/i) || [])[1];
    if (!ref) return;                                                                     // made by hand, not by Jessie
    const by = ((line.match(/Booked by:\s*([^|\n]+)/) || [])[1] || '').trim();
    const allDay = !!(e.start && e.start.date);
    const time = allDay ? 'All day' : hm(e.start.dateTime) + ' – ' + hm(e.end.dateTime);
    const rooms = (e.attendees || []).filter(a => a.resource && a.responseStatus !== 'declined').map(a => a.displayName || a.email).sort();
    const key = [String(e.summary || '').trim(), ref.toUpperCase(), time, rooms.join(',')].join('|');
    (groups[key] = groups[key] || []).push({ id: e.id, date: allDay ? e.start.date : Utilities.formatDate(new Date(e.start.dateTime), TZ, 'yyyy-MM-dd'),
      created: new Date(e.created).getTime(), title: e.summary || '', by: by, time: time, rooms: rooms.join(', ') });
  });

  const rows = [];
  let k = 0;
  Object.keys(groups).forEach(key => {
    const g = groups[key].sort((a, b) => a.created - b.created);
    let run = [];
    const flush = () => {
      const dates = run.map(x => x.date).filter((d, i, a) => a.indexOf(d) === i);
      if (dates.length >= 2 && dates.length === run.length) {                             // two dates or more, one event a date
        run.sort((a, b) => a.date < b.date ? -1 : 1);
        const sid = ('b' + Date.now().toString(36) + (k++).toString(36) + Math.random().toString(36).slice(2, 6)).replace(/[^a-z0-9]/g, '').slice(0, 24);
        const c0 = Math.min.apply(null, run.map(x => x.created)), c1 = Math.max.apply(null, run.map(x => x.created));
        rows.push([true, sid, run[0].title, run[0].by, run[0].time, run[0].rooms, run.length, run[0].date, run[run.length - 1].date,
          Utilities.formatDate(new Date(c0), TZ, 'MMM d, HH:mm') + (c1 - c0 > 60000 ? ' – ' + Utilities.formatDate(new Date(c1), TZ, 'HH:mm') : ''),
          '', run.map(x => x.id).join(',')]);
      }
      run = [];
    };
    g.forEach(x => { if (run.length && x.created - run[run.length - 1].created > RUN_GAP_MIN * 60000) flush(); run.push(x); });
    flush();
  });
  rows.sort((a, b) => a[7] < b[7] ? -1 : a[7] > b[7] ? 1 : 0);

  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  sh.clear();
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  if (rows.length) {
    sh.getRange(2, 2, rows.length, HEAD.length - 1).setNumberFormat('@');   // text: dates stay as written
    sh.getRange(2, 1, rows.length, HEAD.length).setValues(rows);
    sh.getRange(2, 1, rows.length, 1).insertCheckboxes();
    rows.forEach((r, i) => sh.getRange(2 + i, 1).setValue(true));
  }
  sh.setFrozenRows(1);
  sh.hideColumns(HEAD.length);   // the event ids: applySeries reads them, nobody needs to
  sh.autoResizeColumns(2, HEAD.length - 2);
  SpreadsheetApp.getUi().alert(rows.length + ' series found (' + evs.length + ' events read; ' + skippedTagged + ' already in a series). '
    + 'Untick any row that is not one repeating booking, then run applySeries.');
}

function applySeries() { forTicked_((sid, last, ids) => {
  let n = 0, already = 0, gone = 0;
  ids.forEach(id => {
    let e; try { e = Calendar.Events.get(CAL_ID, id); } catch (x) { gone++; return; }
    if (!e || e.status === 'cancelled') { gone++; return; }
    const p = (e.extendedProperties && e.extendedProperties.private) || {};
    if (p.jseries === sid) { already++; return; }
    if (/^[a-z0-9]{6,24}$/.test(String(p.jseries || ''))) { gone++; return; }            // tagged into another series since
    Calendar.Events.patch({ extendedProperties: { private: { jseries: sid, jslast: last } } }, CAL_ID, id, { sendUpdates: 'none' });
    n++; Utilities.sleep(120);
  });
  return 'Tagged ' + (n + already) + ' of ' + ids.length + (gone ? ' (' + gone + ' gone or changed - left alone)' : '');
}); }

function undoSeries() { forTicked_((sid, last, ids) => {
  let n = 0;
  ids.forEach(id => {
    let e; try { e = Calendar.Events.get(CAL_ID, id); } catch (x) { return; }
    const p = (e && e.extendedProperties && e.extendedProperties.private) || {};
    if (p.jseries !== sid) return;
    Calendar.Events.patch({ extendedProperties: { private: { jseries: '', jslast: '' } } }, CAL_ID, id, { sendUpdates: 'none' });
    n++; Utilities.sleep(120);
  });
  return 'Undone (' + n + ')';
}); }

function forTicked_(fn) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (!sh || sh.getLastRow() < 2) { SpreadsheetApp.getUi().alert('Run listSeries first.'); return; }
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getValues();
  let done = 0;
  v.forEach((r, i) => {
    if (r[0] !== true) return;
    const sid = String(r[1]), last = String(r[8] instanceof Date ? Utilities.formatDate(r[8], TZ, 'yyyy-MM-dd') : r[8]);
    if (!/^[a-z0-9]{6,24}$/.test(sid) || !/^\d{4}-\d{2}-\d{2}$/.test(last)) { sh.getRange(2 + i, 11).setValue('Skipped: bad id or date'); return; }
    sh.getRange(2 + i, 11).setValue(fn(sid, last, String(r[11]).split(',').filter(Boolean)));
    SpreadsheetApp.flush(); done++;
  });
  SpreadsheetApp.getUi().alert(done + ' row(s) done - see Status.');
}

function hm(iso) { return Utilities.formatDate(new Date(iso), TZ, 'h:mm a'); }
