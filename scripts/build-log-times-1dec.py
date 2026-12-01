#!/usr/bin/env python3
"""Booking Log times (Howard, 1 Dec): a CANCELLED row read "12:00 AM – Invalid Date" with no room.
  Cancel v38 (includes v37): Build Log Row passed the start but no end to timeRange (new Date('') -> "Invalid Date") - every
    cancelled row since the log began had it, timed bookings too; Room(s) was always blank. Now the start and end Check Ownership
    already returns, "all day" for an all-day booking (a date, or 12:00 AM - 12:00 AM, as BOOKED rows say), and the room.
  Move v50 (includes v49): a MOVED all-day booking read "12:00 AM – 12:00 AM" - now "all day" too.
  timeRange never prints "Invalid Date" (a time that cannot be read is left out).
Built on cancel-booking-v37 and move-booking-v49 (unimported candidates, PENDING 161) - import these instead of them."""
import json, os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda f: json.load(open(os.path.join(ROOT, "workflows", f)))
def save(wf, f, name):
    wf["name"] = name
    with open(os.path.join(ROOT, "workflows", f), "w") as fh:
        json.dump(wf, fh, indent=2, ensure_ascii=False); fh.write("\n")
    print("wrote workflows/" + f, len(wf["nodes"]), "nodes")
def rep(wf, nd, old, new):
    n = [x for x in wf["nodes"] if x["name"] == nd][0]; c = n["parameters"]["jsCode"]
    assert c.count(old) == 1, (nd, old[:70], c.count(old)); n["parameters"]["jsCode"] = c.replace(old, new)
TR_OLD = ("function timeRange(a,b){ const f=iso=>{ try{ return new Date(iso).toLocaleTimeString('en-US',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit'}); }catch(e){ return ''; } };\n"
          "  const s=f(a),e=f(b); return (s&&e)?(s+' \\u2013 '+e):''; }")
TR_NEW = ("function timeRange(a,b){ const f=iso=>{ try{ const d=new Date(iso); if(!iso||isNaN(d)) return ''; return d.toLocaleTimeString('en-US',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit'}); }catch(e){ return ''; } };\n"
          "  const s=f(a),e=f(b); return (s&&e)?(s+' \\u2013 '+e):''; }   // 1 Dec: an unreadable time is left out, never \"Invalid Date\"\n"
          "// 1 Dec: an all-day booking (a date, or 12:00 AM - 12:00 AM) reads \"all day\", as BOOKED rows do\n"
          "function logTime(a,b){ if(/^\\d{4}-\\d{2}-\\d{2}$/.test(String(a||''))) return 'all day';\n"
          "  const r=timeRange(a,b); return r==='12:00 AM \\u2013 12:00 AM' ? 'all day' : r; }")
cx = W("cancel-booking-v37.json")
rep(cx, "Build Log Row", TR_OLD, TR_NEW)
rep(cx, "Build Log Row", "  'Room(s)': '',", "  'Room(s)': String(CO.room || ''),   // 1 Dec: was always blank")
rep(cx, "Build Log Row", "  'Time': timeRange(CO.start, ''),", "  'Time': logTime(CO.start, CO.end),   // 1 Dec: was timeRange(CO.start, '') -> \"… – Invalid Date\"")
save(cx, "cancel-booking-v38.json", "Jessie — Cancel Booking — v38 (log times)")
mv = W("move-booking-v49.json")
rep(mv, "Build Log Row", TR_OLD, TR_NEW)
rep(mv, "Build Log Row", "  'Time': timeRange(RB.new_start, RB.new_end),", "  'Time': logTime(RB.new_start, RB.new_end),   // 1 Dec: all day")
save(mv, "move-booking-v50.json", "Jessie — Move Booking — v50 (log times)")
