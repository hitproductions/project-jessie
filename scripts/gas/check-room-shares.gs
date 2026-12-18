/**
 * Read-only check: what access does one address have on every room calendar in your list?
 * Changes nothing.
 *
 * Steps:
 *  1. script.google.com -> New project -> paste this file -> Save.
 *  2. Services (+) -> Google Calendar API -> Add.
 *  3. Run checkRoomShares, allow access, then open View -> Logs (or Execution log).
 *
 * Reads the room calendars (…@resource.calendar.google.com) that are in YOUR calendar list,
 * so tick every room under Browse resources first (they stay shared if you untick later).
 *
 * Roles: reader = "See all event details" (what Patchbay needs), freeBusyReader = free/busy only,
 * writer / owner = make changes (more than needed), MISSING = not shared.
 */
var WHO = 'sentry-calendar@hit-patchbay.iam.gserviceaccount.com';

function checkRoomShares() {
  var rooms = [], token;
  do {
    var page = Calendar.CalendarList.list({ maxResults: 250, pageToken: token });
    (page.items || []).forEach(function (c) {
      if (/@resource\.calendar\.google\.com$/.test(c.id)) rooms.push(c);
    });
    token = page.nextPageToken;
  } while (token);
  rooms.sort(function (a, b) { return a.summary < b.summary ? -1 : 1; });

  var ok = 0, lines = [];
  rooms.forEach(function (c) {
    var role;
    try {
      var acl = Calendar.Acl.list(c.id).items || [];
      var hit = acl.filter(function (r) {
        return r.scope && String(r.scope.value || '').toLowerCase() === WHO;
      })[0];
      role = hit ? hit.role : 'MISSING';
    } catch (e) {
      role = 'CANNOT READ (' + e.message + ')';
    }
    if (role === 'reader') ok++;
    lines.push((role === 'reader' ? 'OK      ' : 'CHECK   ') + c.summary + '  ->  ' + role);
  });
  Logger.log(lines.join('\n'));
  Logger.log(ok + ' of ' + rooms.length + ' rooms give ' + WHO + ' "See all event details".');
}
