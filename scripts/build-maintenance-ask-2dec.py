#!/usr/bin/env python3
"""Builds Slack Interactions v90 + Book Session v136 - Maintenance: "Already booked – Ask to use", Airtable's row (2 Dec, PENDING 163).

Howard, 2 Dec (after SI v89 / Book Session v135 went live and passed his check):
1. Maintenance's "Choose a room" gets a second section, "Already booked – Ask to use" - every booked room (studios, booths,
   M booths, conference rooms), in case maintenance has to step in. Picking one sends the same request "Booked – ask to use"
   sends today: a standing M-booth hold -> the holder is asked (no answer by the deadline books it); any other booking -> its
   booker (and engineer) are asked, no answer keeps their booking. One room per request. Maintenance is asked for by anyone,
   over any booking type: Slack Interactions' ASK.rooms and Book Session's Decide Preempt skip the authority and Preemption
   Rank rules for it (its Airtable row has no rank).
2. Tel added Maintenance to Airtable's Session Types (2 Dec, no other columns): the code fallbacks of v89 / v135 come out -
   Book a room lists it under Bookings from Airtable (as Meeting / Event), Book Session no longer adds it to the type list.
   Everything that makes Maintenance behave (any room, Internal, no client / engineer, Graphite, the title) stays.
Built on the live downloads: workflows/imported/slack-interactions-v89-imported.json, book-session-v135-imported.json.
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
W = lambda p: os.path.join(ROOT, "workflows", p)


def sub1(wf, node, a, b):
    nd = next(x for x in wf["nodes"] if x["name"] == node)
    js = nd["parameters"]["jsCode"]
    assert js.count(a) == 1, (node, js.count(a), a[:110])
    nd["parameters"]["jsCode"] = js.replace(a, b)


# ================= Slack Interactions v90 =================
si = json.load(open(W("imported/slack-interactions-v89-imported.json")))

# 2. Maintenance from Airtable, under Bookings like Meeting / Event (NOT_SESSION keeps it out of Sessions)
sub1(si, "Build Step 1", "options: [opt('M booth', '__booth')].concat(['Meeting', 'Event'].filter(t => types.indexOf(t) !== -1).map(t => opt(t)), [opt('Maintenance')]) });   // v89 (Howard, 2 Dec): Maintenance (IT) - not read from Airtable",
     "options: [opt('M booth', '__booth')].concat(['Meeting', 'Event', 'Maintenance'].filter(t => types.indexOf(t) !== -1).map(t => opt(t))) });   // v89 (Howard, 2 Dec): Maintenance (IT); v90: from Airtable (Tel, 2 Dec)")

# 1. ASK.rooms: Maintenance asks for any booked room - no authority, no Preemption Rank
sub1(si, "Build Step 2", "    const auth = /(dept head|client booking|haist dev)/i.test([].concat(me.Authority || []).map(a => (a && a.name) || a).join(', '));",
     "    const maint = s.kind === 'maint';   // v90 (Howard, 2 Dec): Maintenance asks for any booked room - anyone, over any booking\n"
     "    const auth = maint || /(dept head|client booking|haist dev)/i.test([].concat(me.Authority || []).map(a => (a && a.name) || a).join(', '));")
sub1(si, "Build Step 2", "      if (!e.ref || e.ref === s.requester || !Number.isFinite(ib) || !(rq > ib)) continue;\n      out.push({ k: 'P', room, text: (room + ' · ' + e.stype + ', '",
     "      if (!e.ref || e.ref === s.requester || (!maint && (!Number.isFinite(ib) || !(rq > ib)))) continue;\n      out.push({ k: 'P', room, text: (room + ' · ' + (e.stype || String(e.title || '').replace(/\\s+/g, ' ').slice(0, 30)) + ', '")

# Build Step 2's Maintenance view: "Available" + "Already booked – Ask to use"
sub1(si, "Build Step 2", "  const _free = _ok ? _all.filter(n => _sets.every(st => st.has(n))).sort(_srt) : [];\n  const _taken = _ok ? _all.filter(n => _free.indexOf(n) === -1).sort(_srt) : [];",
     "  const _free = _ok ? _all.filter(n => _sets.every(st => st.has(n))).sort(_srt) : [];\n"
     "  // v90 (Howard, 2 Dec): the booked rooms that can be asked for (one booking, someone else's; a standing M-booth hold) - one date only\n"
     "  const _asks = _ok ? ASK.rooms(ra, data, s, n => _free.indexOf(n) === -1).sort((x, y) => _srt(x.room, y.room)) : [];\n"
     "  const _taken = _ok ? _all.filter(n => _free.indexOf(n) === -1 && !_asks.some(a => a.room === n)).sort(_srt) : [];")
sub1(si, "Build Step 2", "  else if (!_free.length) bl.push({ type: 'section', text: md('Every room is taken then. Go *Back* and try another time.') });\n  else {",
     "  else if (!_free.length && !_asks.length) bl.push({ type: 'section', text: md('Every room is taken then. Go *Back* and try another time.') });\n  else {")
sub1(si, "Build Step 2", "    const _picked = String(_pre.r || '').split(',').map(x => x.trim()).filter(x => _free.indexOf(x) !== -1);\n"
     "    const _el = { type: 'multi_static_select', action_id: 'maint_rooms_pick', placeholder: { type: 'plain_text', text: 'Select rooms' }, options: _free.slice(0, 100).map(n => opt(n, n)) };\n"
     "    if (_picked.length) _el.initial_options = _el.options.filter(o => _picked.indexOf(o.value) !== -1);",
     "    const _picked = String(_pre.r || '').split(',').map(x => x.trim()).filter(x => _free.indexOf(x) !== -1);\n"
     "    const _fo = _free.slice(0, 100).map(n => opt(n, n)), _ao = _asks.map(a => opt(a.text, ASK.value(a)));\n"
     "    const _el = Object.assign({ type: 'multi_static_select', action_id: 'maint_rooms_pick', placeholder: { type: 'plain_text', text: 'Select rooms' } },\n"
     "      _ao.length ? { option_groups: [].concat(_fo.length ? [{ label: { type: 'plain_text', text: 'Available' }, options: _fo }] : [],\n"
     "        [{ label: { type: 'plain_text', text: 'Already booked – Ask to use' }, options: _ao }]) } : { options: _fo });\n"
     "    if (_picked.length) _el.initial_options = _fo.filter(o => _picked.indexOf(o.value) !== -1);")
sub1(si, "Build Step 2", "    bl.push(input('maint_rooms', 'Choose a room', _el));\n    if (_taken.length) bl.push(ctx((SER ? 'Taken on at least one of the dates: ' : 'Taken then: ') + _taken.join(', ')));",
     "    bl.push(input('maint_rooms', 'Choose a room', _el));\n"
     "    if (_ao.length) bl.push(ctx('A booked room is asked for on its own: its booker gets a request, and no answer keeps their booking (a standing M-booth hold: no answer books it for you).'));\n"
     "    if (_taken.length) bl.push(ctx((SER ? 'Taken on at least one of the dates: ' : 'Taken then: ') + _taken.join(', ')));")
sub1(si, "Build Step 2", "  if (_free.length) _v.submit = { type: 'plain_text', text: SER ? 'Check ' + SER.dates.length + ' dates' : 'Book' };",
     "  if (_free.length || _asks.length) _v.submit = { type: 'plain_text', text: SER ? 'Check ' + SER.dates.length + ' dates' : _free.length ? 'Book' : 'Send request' };")

# typed rooms (main's Form Offer: r, mr, bo) all ticked to start
sub1(si, "Build Step 2", "    const _picked = String(_pre.r || '').split(',')", "    const _picked = [_pre.r, _pre.mr, _pre.bo].filter(Boolean).join(',').split(',')")

# Read Step 2: a booked room picked -> a request for that one room
sub1(si, "Read Step 2", "const room00 = valA('room_other_pick') || valA('room_radio');   // v25: one or the other",
     "// v90 (Howard, 2 Dec): Maintenance - a room under \"Already booked – Ask to use\" (\"ask:P|Studio F\") is a request, for that room alone\n"
     "const __mrRaw = s.kind === 'maint' ? (((v.maint_rooms || {}).maint_rooms_pick || {}).selected_options || []).map(o => o.value).filter((x, i, a) => x && a.indexOf(x) === i) : [];\n"
     "const __mrAsk = __mrRaw.filter(x => /^ask:[PM]\\|/.test(x));\n"
     "const room00 = s.kind === 'maint' ? (__mrAsk.length === 1 && __mrRaw.length === 1 ? __mrAsk[0] : '') : (valA('room_other_pick') || valA('room_radio'));   // v25: one or the other")
sub1(si, "Read Step 2", "const __mr = s.kind === 'maint' ? (((v.maint_rooms || {}).maint_rooms_pick || {}).selected_options || []).map(o => o.value).filter((x, i, a) => x && a.indexOf(x) === i) : [];",
     "const __mr = s.kind === 'maint' ? (__mrAsk.length ? (__mrRaw.length === 1 ? [room0] : []) : __mrRaw) : [];   // v90: a request - its one room")
sub1(si, "Read Step 2", "if (s.kind === 'maint' && !__mr.length) errors.maint_rooms = 'Pick at least one room.';   // v89",
     "if (s.kind === 'maint' && __mrAsk.length && __mrRaw.length > 1) errors.maint_rooms = 'A booked room is asked for on its own – pick just that room, or only free rooms.';   // v90\n"
     "else if (s.kind === 'maint' && !__mr.length) errors.maint_rooms = 'Pick at least one room.';   // v89")

si["name"] = "Jessie — Slack Interactions — v90 (maintenance: ask to use)"
json.dump(si, open(W("slack-interactions-v90.json"), "w"), indent=2, ensure_ascii=False)
print("wrote slack-interactions-v90.json", len(si["nodes"]))

# ================= Book Session v136 =================
bs = json.load(open(W("imported/book-session-v135-imported.json")))
sub1(bs, "Check Conflicts", "\n  if (_types.length && !_types.some(t => /^maintenance$/i.test(t))) _types.push('Maintenance');   // v135 (Howard, 2 Dec): Maintenance (IT), not in Airtable yet", "")
sub1(bs, "Decide Preempt", "const d = decidePreempt(REQ.session_type, parseSType(inc.description), ranksFromRef(REQ.reference_data), { authorized:isAuth(REQ.authority) });",
     "// v136 (Howard, 2 Dec): Maintenance asks for any booked room - anyone, over any booking type (its Airtable row has no rank)\n"
     "const _maint = /^maintenance$/i.test(String(REQ.session_type || '').trim());\n"
     "const d = _maint ? { preempt:true, reason:'MAINTENANCE', rq:'', inc:'' } : decidePreempt(REQ.session_type, parseSType(inc.description), ranksFromRef(REQ.reference_data), { authorized:isAuth(REQ.authority) });")
bs["name"] = "Jessie — Book Session — v136 (maintenance: ask to use)"
json.dump(bs, open(W("book-session-v136.json"), "w"), indent=2, ensure_ascii=False)
print("wrote book-session-v136.json", len(bs["nodes"]))
