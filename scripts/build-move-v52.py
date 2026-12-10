#!/usr/bin/env python3
"""Builds workflows/move-booking-v52.json - Jessie — Move Booking — v52 (in-place change), 10 Dec. PENDING 169.

Found 9 Dec in the usage report: a hand-made Studio F booking (9 Dec 1-3 PM) changed through Jessie to 1:30-5:30 PM, same room,
was declined by Studio F on 8 Dec ~16:23 PHT. Move creates the changed booking before it deletes the original, so for that moment
the original still held the room and the room saw a clash. The original was then deleted - the booking was left with no room.

v52: when the rooms stay the same and the new time overlaps the old one, the original event is updated in place (Create Replacement
PATCHes /events/<original id> with the same body it used to POST - title, description, location, rooms + guests, times, colour) and
Delete Original is skipped (new IF "In Place?"). The event keeps its id, so Room Check, Return Moved, Build Log Row and Consent
Hook (which read Create Replacement's id) work unchanged; a consent row's retarget is a no-op. Only for a timed booking this calendar
organizes (organizer.self / the KDC Bookings calendar id) on both ends; anything else - a room change, times that do not overlap, an
all-day booking, an event another calendar organizes - is created then deleted as in v51. Not delete-first: a failure in between
would lose the booking.
Built on workflows/imported/move-booking-v51-imported.json (the live download, 4 Dec).
"""
import copy
import json
import os
import uuid

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "move-booking-v51-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
OUT = os.path.join(ROOT, "workflows", "move-booking-v52.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:120])
    return js.replace(a, b)


# 1. Resolve Booking decides in_place
c = by["Resolve Booking"]["parameters"]["jsCode"]
c = sub(c, "return [{ json: { verdict:'CLEAR', matched_on: how, original_id: ev.id,", """// v52 (PENDING 169): the rooms stay and the new time overlaps the old one -> the original is updated in place (Create Replacement
// PATCHes it, Delete Original is skipped). Creating first let the room see the original as a clash and decline (Studio F, 8 Dec).
// Only a timed booking this calendar organizes; anything else is created then deleted, as before.
const __inPlace = (function () {
  try {
    const CALID = 'c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com';
    const org = ev.organizer || {};
    if (!(org.self === true || String(org.email || '').toLowerCase() === CALID)) return false;
    const os = String((ev.start && ev.start.dateTime) || ''), oe = String((ev.end && ev.end.dateTime) || '');
    const ns = String(REQ.new_start_iso || ''), ne = String(REQ.new_end_iso || '');
    if (!/T\\d/.test(os) || !/T\\d/.test(oe) || !/T\\d/.test(ns) || !/T\\d/.test(ne)) return false;
    const ms = s => Date.parse(/(?:Z|[+-]\\d{2}:?\\d{2})$/.test(s) ? s : s + '+08:00');
    const a = ms(os), b = ms(oe), x = ms(ns), y = ms(ne);
    if (![a, b, x, y].every(Number.isFinite) || !(a < y && x < b)) return false;
    const rooms = l => (l || []).filter(t => t && /@resource\\.calendar\\.google\\.com$/i.test(String(t.email || '')))
      .map(t => String(t.email).toLowerCase()).filter((t, i, z) => z.indexOf(t) === i).sort().join(',');
    const was = rooms(ev.attendees), now = rooms(outAttendees);
    return !!was && was === now;
  } catch (e) { return false; }
})();
return [{ json: { verdict:'CLEAR', matched_on: how, original_id: ev.id, in_place: __inPlace,""")
by["Resolve Booking"]["parameters"]["jsCode"] = c

# 2. Create Replacement: PATCH the original when in_place, else POST as before
p = by["Create Replacement"]["parameters"]
assert p["method"] == "POST"
p["method"] = "={{ $json.in_place === true ? 'PATCH' : 'POST' }}"
u = p["url"]
assert u.count("/events?sendUpdates=all") == 1
p["url"] = u.replace("/events?sendUpdates=all",
                     "/events{{ $json.in_place === true ? '/' + encodeURIComponent($json.original_id) : '' }}?sendUpdates=all")

# 3. In Place? between Create Replacement (success) and Delete Original
ifn = copy.deepcopy(by["Free?"])
ifn["id"] = str(uuid.uuid4())
ifn["name"] = "In Place?"
ifn["position"] = [by["Delete Original"]["position"][0] - 112, by["Delete Original"]["position"][1] - 160]
ifn["parameters"]["conditions"]["conditions"] = [{
    "id": "ip1",
    "leftValue": "={{ $('Resolve Booking').first().json.in_place === true }}",
    "rightValue": "",
    "operator": {"type": "boolean", "operation": "true", "singleValue": True},
}]
wf["nodes"].append(ifn)
C = wf["connections"]
cr = C["Create Replacement"]["main"]
assert cr[0] == [{"node": "Delete Original", "type": "main", "index": 0}]
cr[0] = [{"node": "In Place?", "type": "main", "index": 0}]
C["In Place?"] = {"main": [[{"node": "Build Log Row", "type": "main", "index": 0}],
                           [{"node": "Delete Original", "type": "main", "index": 0}]]}

wf["name"] = "Jessie — Move Booking — v52 (in-place change)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT)
