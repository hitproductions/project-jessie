#!/usr/bin/env python3
"""Slack Interactions v100 (4 Dec, Howard's Slack test): a change into a taken room comes back with the free rooms.

Before: "M8 is taken then." and the Room dropdown still listed every room of that kind, taken ones included, with no
suggestion. Now, when Move Booking answers ROOM_OCCUPIED, Room Availability is asked about the new date / time
(Room Availability C) and After Move redraws the Change form with:
  - the problem line naming the free rooms of that kind: "M8 is taken then. Free then: M1, M3, M5 - M1 is picked below."
    (usual rooms for the session type first); none free -> "No other M booth is free then - pick another date or time."
  - the Room dropdown listing only the free rooms (the first one picked); + Additional studios / + Multiple rooms
    without the taken ones.
A room held only by this booking itself counts as free. A failed check -> the form exactly as before.

Wiring: Move -> Room Taken C? (IF) -> true: To RA Change (Code) -> Room Availability C -> After Move; false -> After Move.
After Move reads the Move result by name ($('Move')), not from its input.

Built on workflows/imported/slack-interactions-v99-imported.json -> workflows/slack-interactions-v100.json
"""
import json, uuid, copy

SRC = 'workflows/imported/slack-interactions-v99-imported.json'
OUT = 'workflows/slack-interactions-v100.json'
d = json.load(open(SRC))
N = {n['name']: n for n in d['nodes']}

def rep(c, old, new, count=1):
    assert c.count(old) == count, (old[:80], c.count(old))
    return c.replace(old, new)

# ---- After Move ----
am = N['After Move']
c = am['parameters']['jsCode']

# the Move result by name (After Move is now fed by Room Availability C on the taken path)
c = rep(c, "const r = $input.first().json || {};",
  "let r = null; try { r = $('Move').first().json; } catch (e) { r = null; }   // v100: by name - on a taken room the input is Room Availability C\n"
  "if (!r) r = $input.first().json || {};")

# a module-level taken set (null = not checked -> as before)
c = rep(c, "function pairBlocksC(",
  "// v100 (Howard, 4 Dec): after a taken room, the rooms Room Availability C found taken then (null = not checked)\n"
  "let __TAKEN = null, __USUAL = [];\n"
  "function pairBlocksC(")
c = rep(c, "    .filter((n, i, a) => n && a.indexOf(n) === i && n !== RP.studio && (mNow.indexOf(n) !== -1 || roomAllowed(n, T)));\n  if ((more || mNow.length) && pool.length)",
  "    .filter((n, i, a) => n && a.indexOf(n) === i && n !== RP.studio && (mNow.indexOf(n) !== -1 || roomAllowed(n, T)))\n"
  "    .filter(n => !__TAKEN || !__TAKEN.has(n));   // v100: taken rooms left out\n"
  "  if ((more || mNow.length) && pool.length)")

c = rep(c, "  const rnames = (br ? [br] : []).concat(same.filter(n => n !== br)).slice(0, 100);",
  "  let rnames = (br ? [br] : []).concat(same.filter(n => n !== br)).slice(0, 100);\n"
  "  // v100: after a taken room - only the free ones, the usual rooms for the type first\n"
  "  if (__TAKEN) { const fr = same.filter(n => !__TAKEN.has(n)); rnames = fr.filter(n => __USUAL.indexOf(n) !== -1).sort((x, y) => __USUAL.indexOf(x) - __USUAL.indexOf(y)).concat(fr.filter(n => __USUAL.indexOf(n) === -1)).slice(0, 100);\n"
  "    if (!rnames.length) rnames = [canonRoom(cur.r, rooms) || br].filter(Boolean); }")
c = rep(c, "  if (cr && known && kind(cr) === kind(br) && ropts.length && !ropts.some(o => o.value === cr))",
  "  if (!__TAKEN && cr && known && kind(cr) === kind(br) && ropts.length && !ropts.some(o => o.value === cr))")
c = rep(c, "  if (ropts.length) { const ro = ropts.find(o => o.value === (cr || br)) || ropts[0];",
  "  if (ropts.length) { const ro = (__TAKEN ? null : ropts.find(o => o.value === (cr || br))) || ropts[0];   // v100: the first free room")

# the redraw: work out the taken rooms, name the free ones
old_end = ("const data = readCache($('Read Cache 7').all().map(i => i.json || {}));\n"
  "return [{ json: { ok: false, why, view_id: R.viewId, view: changeView(b, Object.assign({}, n, R.newRooms ? { r: R.newRooms } : {}), why, R.meta || {}, roomLists(data), { data: data || { bookers: [], sessionTypes: [], rooms: [] }, vals: R.d || undefined, open: true }) } }];")
new_end = ("const data = readCache($('Read Cache 7').all().map(i => i.json || {}));\n"
  "// v100 (Howard, 4 Dec): a taken room -> Room Availability C's answer for the new time: the rooms of the booking's kind that are\n"
  "// free then, named in the problem line and the only ones in the Room dropdown. A room held only by this booking is free.\n"
  "let why2 = why;\n"
  "try {\n"
  "  let ra = null; try { ra = $('Room Availability C').first().json; } catch (e) { ra = null; }\n"
  "  if (r.reason === 'ROOM_OCCUPIED' && ra && ra.status === 'OK' && Array.isArray(ra.busy_detail)) {\n"
  "    const rl = roomLists(data), taken = new Set();\n"
  "    for (const x of ra.busy_detail) if ([].concat(x.events || []).some(ev => !ev || String(ev.id || '') !== String(b.id || ''))) taken.add(String(x.room || '').trim());\n"
  "    if (_nr.length === 1 || !_nr.length) { const one = _nr[0] || n.r || ''; if (one) taken.add(one); }   // the room Move found taken, whatever the read says\n"
  "    const T0 = String((R.d && R.d.st) || b.st || '').trim().toLowerCase();\n"
  "    const st = (data && data.sessionTypes || []).find(x => String((x.fields || {}).Type || '').trim().toLowerCase() === T0);\n"
  "    const nameOf = {}; for (const x of (data && data.rooms) || []) nameOf[x.id] = String((x.fields || {})['Room Name'] || '').trim();\n"
  "    __USUAL = st ? [].concat((st.fields || {}).Priority || []).map(id => nameOf[id]).filter(Boolean) : [];\n"
  "    __TAKEN = taken;\n"
  "    const probe = changeView(b, Object.assign({}, n, R.newRooms ? { r: R.newRooms } : {}), '', R.meta || {}, rl, { data: data || { bookers: [], sessionTypes: [], rooms: [] }, vals: R.d || undefined, open: true });\n"
  "    const rb = (probe.blocks || []).find(x => x.block_id === 'room'), opts = rb ? [].concat(rb.element.options || []).map(o => o.value).filter(v => !taken.has(v)) : [];\n"
  "    const br = canonRoom(b.r, rl), kw = /^M[1-8]$/.test(br) ? 'M booth' : (rl.common.indexOf(br) !== -1 ? 'room' : 'studio');\n"
  "    const shown = opts.slice(0, 8);\n"
  "    why2 = why + (opts.length ? ' Free then: ' + shown.join(', ') + (opts.length > shown.length ? ' and ' + (opts.length - shown.length) + ' more' : '') + ' – ' + opts[0] + ' is picked below.'\n"
  "      : ' No other ' + kw + ' is free then – pick another date or time.');\n"
  "  }\n"
  "} catch (e) { __TAKEN = null; __USUAL = []; why2 = why; }\n"
  "return [{ json: { ok: false, why: why2, view_id: R.viewId, view: changeView(b, Object.assign({}, n, R.newRooms ? { r: R.newRooms } : {}), why2, R.meta || {}, roomLists(data), { data: data || { bookers: [], sessionTypes: [], rooms: [] }, vals: R.d || undefined, open: true }) } }];")
c = rep(c, old_end, new_end)
am['parameters']['jsCode'] = c

# ---- To RA Change: the new window + the reference data, built as To Room Availability does ----
tra = N['To Room Availability']['parameters']['jsCode']
rc_fn = tra[tra.index('function readCache('):tra.index("// To Room Availability:")]
to_ra = rc_fn + r"""// v100 (Howard, 4 Dec): To RA Change - Move Booking said the room is taken; ask Room Availability what is free at the new time
const R = $('Read Change').first().json, n = R.n || {};
const data = readCache($('Read Cache 7').all().map(i => i.json || {})) || { rooms: [], sessionTypes: [] };
const refRooms = [];
for (const r of data.rooms || []) {
  const f = r.fields || {};
  if (!r.id || !f['Room Name']) continue;
  const kinds = [].concat(f['Room Type'] || []).map(x => String(x).toLowerCase());
  refRooms.push({ id: r.id, name: String(f['Room Name']).trim(), vocalBooth: f['Vocal Booth'] === true,
    booth: f['Vocal Booth'] === true || kinds.indexOf('recording booth') !== -1,
    common: kinds.indexOf('conference room') !== -1 || kinds.indexOf('lobby') !== -1 });
}
const allDay = n.allDay || (n.s === '00:00' && n.e === '00:00') || (!n.s && !n.e);
const s0 = allDay ? '00:00' : n.s, s1 = allDay ? '23:59' : (n.e === '00:00' ? '23:59' : n.e);
return [{ json: { start_iso: n.d + 'T' + s0 + ':00+08:00', end_iso: n.d + 'T' + s1 + ':00+08:00', session_type: '', room: '', scope: '', hours: '',
  reference_data: JSON.stringify({ rooms: refRooms, types: [], preemptionRanks: {} }) } }];
"""
mx, my = N['Move']['position']
nodes_new = [
  { 'parameters': { 'conditions': { 'options': { 'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 2 },
      'conditions': [{ 'id': str(uuid.uuid4()), 'leftValue': "={{ $json.reason === 'ROOM_OCCUPIED' }}", 'rightValue': True,
        'operator': { 'type': 'boolean', 'operation': 'true', 'singleValue': True } }], 'combinator': 'and' }, 'options': {} },
    'type': 'n8n-nodes-base.if', 'typeVersion': 2.2, 'id': str(uuid.uuid4()), 'name': 'Room Taken C?', 'position': [mx + 120, my - 200] },
  { 'parameters': { 'jsCode': to_ra }, 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'id': str(uuid.uuid4()), 'name': 'To RA Change',
    'position': [mx + 340, my - 300] },
]
ra = copy.deepcopy(N['Room Availability'])
ra['id'] = str(uuid.uuid4()); ra['name'] = 'Room Availability C'; ra['position'] = [mx + 560, my - 300]
nodes_new.append(ra)
assert N['Room Availability']['parameters']['workflowId']['value'] == 'e7tBQB458nstrqei'
# keep the IF's typeVersion as the existing Go Move? one
nodes_new[0]['typeVersion'] = N['Go Move?']['typeVersion']
d['nodes'].extend(nodes_new)

C = d['connections']
mv = C['Move']['main'][0]
assert any(x['node'] == 'After Move' for x in mv)
C['Move']['main'][0] = [({ 'node': 'Room Taken C?', 'type': 'main', 'index': 0 } if x['node'] == 'After Move' else x) for x in mv]   # in After Move's place (first)
C['Room Taken C?'] = { 'main': [[{ 'node': 'To RA Change', 'type': 'main', 'index': 0 }], [{ 'node': 'After Move', 'type': 'main', 'index': 0 }]] }
C['To RA Change'] = { 'main': [[{ 'node': 'Room Availability C', 'type': 'main', 'index': 0 }]] }
C['Room Availability C'] = { 'main': [[{ 'node': 'After Move', 'type': 'main', 'index': 0 }]] }

d['name'] = 'Jessie — Slack Interactions — v100 (free rooms on a taken change)'
assert 'atchbay' not in json.dumps(d['nodes'])
json.dump(d, open(OUT, 'w'), ensure_ascii=False, indent=2)
print('wrote', OUT, len(d['nodes']), 'nodes')
