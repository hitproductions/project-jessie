#!/usr/bin/env python3
"""M booths: "Already booked – Ask to use" on Book and Change; a booth changes hands only when its owner says yes (Howard, 4 Dec).

Decided 4 Dec: any one booking in an M booth (a standing hold or a one-off) can be asked for; Jessie asks its owner; a yes hands
it over, no answer keeps their booking (standing holds too - before, no answer booked it for the requester). Book and Change.

  Slack Interactions v101  - the booth's ask list: any one booking with an owner, "M4 · Glenn, all day"; group "Already booked –
                             Ask to use" for M booths; the line under it; Change: after a taken booth (v100), the ask group in the
                             Room dropdown, Read Change reads "ask:M|M8", To Move sends request_ok, After Move shows "Request sent"
  Book Session v138        - Decide Preempt: an M booth with one booking by someone else -> an MBOOTH request (inc_recurring)
  Move Booking v51         - request_ok input; Decide Preempt: a change into such a booth -> an MBOOTH request (kind move); the
                             request's kind passed to Open Consent Request; Return Offer as Book Session's
  Finalize Consent v12     - an MBOOTH request placed by a move: the booth's booking cancelled first (Cancel Hold M?), then the move
  Consent Sweep v5         - no answer -> EXPIRED for every request (M booths no longer booked on timeout)
  Request Messages v8      - M booth wording: no answer keeps their booking; "booking" for a one-off, "standing hold" for a hold;
                             no "I've cleared it with them" on an M booth request (only the owner hands it over)
"""
import json, uuid, copy, re

def load(p): return json.load(open(p))
def node(d, name): return next(n for n in d['nodes'] if n['name'] == name)
def rep(c, old, new, count=1):
    assert c.count(old) == count, (old[:90], c.count(old))
    return c.replace(old, new)
def save(d, path, title):
    d['name'] = title
    json.dump(d, open(path, 'w'), ensure_ascii=False, indent=2)
    print('wrote', path, len(d['nodes']), 'nodes')

# ======================= Slack Interactions v101 =======================
si = load('workflows/imported/slack-interactions-v100-imported.json')
OLD_BOOTH = """      if (/^M\\d+$/i.test(room)) {
        const holds = evs.filter(e => e.recurring), non = evs.filter(e => !e.recurring);
        if (holds.length) { if (non.length) continue;
          const h = holds.find(e => e.ref); if (!h || h.ref === s.requester) continue;
          const who = (String(h.title || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1] || 'someone';
          out.push({ k: 'M', room, text: (room + ' · ' + who).slice(0, 75) /* v52 (Howard, 28 Oct): no standing-hold words */ }); continue; }
      }"""
NEW_BOOTH = """      if (/^M\\d+$/i.test(room)) {   // v101 (Howard, 4 Dec): any one booking in an M booth - a standing hold or not - its owner is asked
        if (evs.length !== 1) continue;
        const h = evs[0]; if (!h.ref || h.ref === s.requester) continue;
        const who = (String(h.title || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1] || String(h.bookedBy || '').trim() || String(h.title || '').trim() || 'someone';
        const _tm = (h.allDay || (_hm(h.start) === '00:00' && _hm(h.end) === '00:00')) ? 'all day' : _t12(_hm(h.start)) + '–' + _t12(_hm(h.end));
        let _w = who; const _mx = 75 - (room + ' · ' + ', ' + _tm).length; if (_w.length > _mx) _w = _w.slice(0, Math.max(1, _mx - 1)).trim() + '…';
        out.push({ k: 'M', room, text: room + ' · ' + _w + ', ' + _tm }); continue;
      }"""
OLD_LINE = "return k === 'M' ? '🔒 *' + room + ' is held then*' + (info ? ' (' + info + ')' : '') + '. Jessie will ask them – no answer by *' + dl + '* and it’s booked for you.'"
NEW_LINE = "return k === 'M' ? '🔒 *' + room + ' is booked then*' + (info ? ' (' + info + ')' : '') + '. Jessie will ask them – they have until *' + dl + '* to answer. No answer keeps their booking.'   // v101"
OLD_GRP = "{ label: { type: 'plain_text', text: 'Booked – ask to use' }"
NEW_GRP = "{ label: { type: 'plain_text', text: s.kind === 'booth' ? 'Already booked – Ask to use' : 'Booked – ask to use' }"   # v101
for nm in ['Build Step 2', 'Note Toggle']:
    n = node(si, nm); c = n['parameters']['jsCode']
    c = rep(c, OLD_BOOTH, NEW_BOOTH)
    c = rep(c, OLD_LINE, NEW_LINE)
    k = c.count(OLD_GRP)
    if k: c = c.replace(OLD_GRP, NEW_GRP)
    print(nm, 'group labels:', k)
    n['parameters']['jsCode'] = c

# Read Change: "ask:M|M8" -> the booth, asked for
n = node(si, 'Read Change'); c = n['parameters']['jsCode']
old = "const n = { d: (v.date && v.date.date_pick && v.date.date_pick.selected_date) || '', s: sel('start', 'start_pick'), e: sel('end', 'end_pick'), r: sel('room', 'room_pick') || b.r || '' };"
c = rep(c, old, old + "\n{ const _ak = String(n.r || '').match(/^ask:M\\|(M\\d+)$/i); if (_ak) { n.r = _ak[1]; n.ask = 'M'; } }   // v101: a booked M booth asked for (Already booked – Ask to use)")
n['parameters']['jsCode'] = c

# To Move: request_ok
n = node(si, 'To Move'); c = n['parameters']['jsCode']
c = rep(c, "requester: (R.meta && R.meta.as) || R.user, confirmed: true,",
        "requester: (R.meta && R.meta.as) || R.user, confirmed: true, request_ok: !!(R.n && R.n.ask === 'M'),   // v101: an M booth asked for -> Move Booking opens the request")
n['parameters']['jsCode'] = c

# After Move: Request sent; the ask group after a taken M booth
n = node(si, 'After Move'); c = n['parameters']['jsCode']
c = rep(c, "const hm = x => (String(x || '').match(/T(\\d{2}:\\d{2})/) || [])[1] || '';",
  "// v101 (Howard, 4 Dec): a booked M booth asked for - the request is open (Request Messages sent the card to the DM); the booking stays\n"
  "if (r.status === 'PREEMPT_PENDING') {\n"
  "  const rm = String(R.newRooms || n.r || '').split(',')[0].trim();\n"
  "  const txt = (r.existing ? '📨 *You already asked for ' + rm + ' then* – that request is still open.' : '📨 *Request sent – ' + rm + '.*')\n"
  "    + (r.asked ? '\\nJessie asked ' + r.asked + '.' : '') + '\\nYour booking stays as it is until they answer. You’ll get the answer in your DM.';\n"
  "  return [{ json: { ok: false, req: true, why: '', view_id: R.viewId, view: { type: 'modal', clear_on_close: true, title: { type: 'plain_text', text: 'Change booking' },\n"
  "    close: { type: 'plain_text', text: 'Done' }, blocks: [{ type: 'section', text: { type: 'mrkdwn', text: txt } }] } } }];\n"
  "}\n"
  "const hm = x => (String(x || '').match(/T(\\d{2}:\\d{2})/) || [])[1] || '';")
c = rep(c, "let why2 = why;\n", "let why2 = why, __ASKS = [], __FREE = 0;\n")
old = ("    why2 = why + (opts.length ? ' Free then: ' + shown.join(', ') + (opts.length > shown.length ? ' and ' + (opts.length - shown.length) + ' more' : '') + ' – ' + opts[0] + ' is picked below.'\n"
       "      : ' No other ' + kw + ' is free then – pick another date or time.');\n")
new = ("    // v101 (Howard, 4 Dec): an M booth - the booked booths with one booking by someone else, under \"Already booked – Ask to use\"\n"
       "    if (kw === 'M booth') for (const x of ra.busy_detail) {\n"
       "      const rm = String(x.room || '').trim(), evs = [].concat(x.events || []).filter(ev => ev && String(ev.id || '') !== String(b.id || ''));\n"
       "      if (!/^M\\d+$/i.test(rm) || evs.length !== 1) continue;\n"
       "      const e = evs[0], ref = String(e.ref || '').trim(); if (!ref || ref === String(R.user || '') || ref === String((R.meta && R.meta.as) || '')) continue;\n"
       "      const who = (String(e.title || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1] || String(e.bookedBy || '').trim() || String(e.title || '').trim() || 'someone';\n"
       "      const tm = (e.allDay || (hm(e.start) === '00:00' && hm(e.end) === '00:00')) ? 'all day' : t12(hm(e.start)) + '–' + t12(hm(e.end));\n"
       "      let w = who; const mx = 75 - (rm + ' · ' + ', ' + tm).length; if (w.length > mx) w = w.slice(0, Math.max(1, mx - 1)).trim() + '…';\n"
       "      __ASKS.push({ text: { type: 'plain_text', text: rm + ' · ' + w + ', ' + tm }, value: 'ask:M|' + rm });\n"
       "    }\n"
       "    __ASKS.sort((p, q) => p.value.localeCompare(q.value, 'en', { numeric: true })); __ASKS = __ASKS.slice(0, 20); __FREE = opts.length;\n"
       "    why2 = why + (opts.length ? ' Free then: ' + shown.join(', ') + (opts.length > shown.length ? ' and ' + (opts.length - shown.length) + ' more' : '') + ' – ' + opts[0] + ' is picked below.'\n"
       "      + (__ASKS.length ? ' Or ask to use a booked one.' : '')\n"
       "      : ' No other ' + kw + ' is free then – pick another date or time' + (__ASKS.length ? ', or ask to use a booked one below.' : '.'));\n")
c = rep(c, old, new)
old = "} catch (e) { __TAKEN = null; __USUAL = []; why2 = why; }\nreturn [{ json: { ok: false, why: why2, view_id: R.viewId, view: changeView(b, Object.assign({}, n, R.newRooms ? { r: R.newRooms } : {}), why2, R.meta || {}, roomLists(data), { data: data || { bookers: [], sessionTypes: [], rooms: [] }, vals: R.d || undefined, open: true }) } }];"
new = ("} catch (e) { __TAKEN = null; __USUAL = []; why2 = why; __ASKS = []; }\n"
       "const view = changeView(b, Object.assign({}, n, R.newRooms ? { r: R.newRooms } : {}), why2, R.meta || {}, roomLists(data), { data: data || { bookers: [], sessionTypes: [], rooms: [] }, vals: R.d || undefined, open: true });\n"
       "// v101: the Room dropdown in two parts - Available (the free booths), Already booked – Ask to use\n"
       "if (__ASKS.length) { const rb = (view.blocks || []).find(x => x.block_id === 'room');\n"
       "  if (rb && rb.element) { const el = rb.element, av = __FREE ? [].concat(el.options || []) : [];\n"
       "    el.option_groups = (av.length ? [{ label: { type: 'plain_text', text: 'Available' }, options: av }] : []).concat([{ label: { type: 'plain_text', text: 'Already booked – Ask to use' }, options: __ASKS }]);\n"
       "    delete el.options; if (!av.length) { delete el.initial_option; el.placeholder = { type: 'plain_text', text: 'Select a booth' }; } } }\n"
       "return [{ json: { ok: false, why: why2, view_id: R.viewId, view } }];")
c = rep(c, old, new)
n['parameters']['jsCode'] = c
assert 'atchbay' not in json.dumps(si['nodes'])
save(si, 'workflows/slack-interactions-v101.json', 'Jessie — Slack Interactions — v101 (M booths: ask to use)')

# ======================= Book Session v138 =======================
bs = load('workflows/imported/book-session-v137-imported.json')
n = node(bs, 'Decide Preempt'); c = n['parameters']['jsCode']
old = c[c.index('function decideMBooth(cc2, R2){'):c.index('\nconst _mb = decideMBooth(cc, REQ);')]
new = ("function decideMBooth(cc2, R2){ const room=String((R2&&R2.rooms)||'').trim(); if(!isMBooth(room)) return {action:'none'}; if(!cc2||cc2.reason!=='ROOM_OCCUPIED'||!Array.isArray(cc2.conflicts)||!cc2.conflicts.length) return {action:'none'};\n"
       "  // v138 (Howard, 4 Dec): any one booking in an M booth - a standing hold or not - its owner is asked; a yes hands it over, no answer keeps it\n"
       "  if(cc2.conflicts.length!==1) return {action:'room_taken'};\n"
       "  const h=cc2.conflicts[0]; const holder=refOf(h.description); if(!holder) return {action:'unidentified_holder'};\n"
       "  const requester=parseRef(R2.description); if(requester&&requester===holder) return {action:'book_as_holder'};\n"
       "  return {action:'open_mbooth',approver:holder,approverName:parseHoldName(h.summary)||parseBookedBy(h.description),booth:room,holdEventId:h.id||'',holdTitle:h.summary||'',recurring:isStandingHold(h)}; }")
c = c.replace(old, new)
c = rep(c, "const mbPayload=JSON.stringify({ summary:REQ.summary, start_iso:REQ.start_iso, end_iso:REQ.end_iso, rooms:_mb.booth, description:REQ.description, session_type:REQ.session_type, client:REQ.client, department:REQ.department, engineer:REQ.engineer, bookingType:REQ.bookingType, all_day:REQ.all_day, reference_data:REQ.reference_data });",
        "const mbPayload=JSON.stringify({ summary:REQ.summary, start_iso:REQ.start_iso, end_iso:REQ.end_iso, rooms:_mb.booth, description:REQ.description, session_type:REQ.session_type, client:REQ.client, department:REQ.department, engineer:REQ.engineer, bookingType:REQ.bookingType, all_day:REQ.all_day, reference_data:REQ.reference_data, inc_recurring:!!_mb.recurring });")
n['parameters']['jsCode'] = c
save(bs, 'workflows/book-session-v138.json', 'Jessie — Book Session — v138 (M booths: ask to use)')

# ======================= Move Booking v51 =======================
mv = load('workflows/imported/move-booking-v50-imported.json')
t = node(mv, 'When Executed by Another Workflow')
t['parameters']['workflowInputs']['values'].append({'name': 'request_ok', 'type': 'boolean'})
n = node(mv, 'Check New Window'); c = n['parameters']['jsCode']
c = rep(c, "if (sameRoom) clashes.push({ summary: e.summary || '(no title)', id: e.id || '', description: e.description || '' });",
        "if (sameRoom) clashes.push({ summary: e.summary || '(no title)', id: e.id || '', description: e.description || '', recurring: !!e.recurringEventId });   // v51: a standing hold")
n['parameters']['jsCode'] = c
n = node(mv, 'Decide Preempt'); c = n['parameters']['jsCode']
c = rep(c, "const REQ = $('When Executed by Another Workflow').first().json || {};\n",
  "const REQ = $('When Executed by Another Workflow').first().json || {};\n"
  "// v51 (Howard, 4 Dec): a change into a booked M booth, asked for under \"Already booked – Ask to use\" (request_ok) - its owner is asked.\n"
  "// A yes: Finalize cancels their booking and moves this one in. No answer keeps theirs. Only when asked for, one booking in the way.\n"
  "if ((REQ.request_ok === true || String(REQ.request_ok).toLowerCase() === 'true') && cnw && cnw.reason === 'ROOM_OCCUPIED') {\n"
  "  const _room = String(REQ.new_rooms || '').trim(), _cs = [].concat(cnw.conflicts || []);\n"
  "  const _ref = x => { const m = String(x || '').match(/ref:\\s*([A-Z0-9]+)/i); return m ? m[1].trim() : ''; };\n"
  "  const _me = String(R.bookerRef || '').trim();\n"
  "  if (/^M\\d+$/i.test(_room) && _cs.length === 1 && _me && _ref(_cs[0].description) && _ref(_cs[0].description) !== _me) {\n"
  "    const inc = _cs[0], ap = _ref(inc.description);\n"
  "    const nm = (String(inc.summary || '').match(/^\\s*M\\d+\\s*-\\s*(.+?)\\s*$/i) || [])[1] || '';\n"
  "    const pay = JSON.stringify({ kind:'move', title:R.title, event_id:R.original_id, booking_date:REQ.booking_date, new_start_iso:R.new_start, new_end_iso:R.new_end, new_rooms:_room, requester:_me, requester_name:R.bookerName, confirmed:true, inc_recurring:!!inc.recurring });\n"
  "    return [{ json: { offer:true, reason:'MBOOTH', open:{ kind:'MBOOTH', requester:_me, requesterName:R.bookerName||'', approver:ap, approverName:nm, room:_room, reqStart:R.new_start, reqEnd:R.new_end,\n"
  "      incumbentEventId:inc.id||'', incumbentTitle:inc.summary||'', reqType:(String(R.description||'').match(/SType:\\s*([^\\n|]+)/i)||[])[1]||'', reqPriority:'', incPriority:'', reqPayload:pay, requesterDM:'', approverDM:'' } } }];\n"
  "  }\n"
  "}\n")
n['parameters']['jsCode'] = c
n = node(mv, 'Open Consent Request')
n['parameters']['workflowInputs']['value']['kind'] = "={{ $json.open.kind }}"   # v51: MBOOTH (else PREEMPT, as before)
n = node(mv, 'Return Offer')
n['parameters']['jsCode'] = ("const r = $input.first().json || {};\n"
  "return [{ json: { status:'PREEMPT_PENDING', request_id: r.request_id || '', deadline: r.deadline || '', asked: r.asked || '', existing: r.existing === true,   // v51: as Book Session's\n"
  "  human: r.message || 'I have asked the current holder of that room for their OK, and will confirm once they reply.' } }];")
save(mv, 'workflows/move-booking-v51.json', 'Jessie — Move Booking — v51 (M booths: ask to use)')

# ======================= Finalize Consent v12 =======================
fz = load('workflows/imported/finalize-consent-v11-imported.json')
C = fz['connections']
assert [x['node'] for x in C['Place Kind?']['main'][0]] == ['Move Requester']
ifn = copy.deepcopy(node(fz, 'Cancel Hold?')); ifn['id'] = str(uuid.uuid4()); ifn['name'] = 'Cancel Hold M?'
ifn['position'] = [node(fz, 'Move Requester')['position'][0] - 220, node(fz, 'Move Requester')['position'][1] - 160]
ch = copy.deepcopy(node(fz, 'Cancel Hold')); ch['id'] = str(uuid.uuid4()); ch['name'] = 'Cancel Hold M'
ch['position'] = [ifn['position'][0] + 110, ifn['position'][1] - 140]
fz['nodes'] += [ifn, ch]
C['Place Kind?']['main'][0] = [{'node': 'Cancel Hold M?', 'type': 'main', 'index': 0}]
C['Cancel Hold M?'] = {'main': [[{'node': 'Cancel Hold M', 'type': 'main', 'index': 0}], [{'node': 'Move Requester', 'type': 'main', 'index': 0}]]}
C['Cancel Hold M'] = {'main': [[{'node': 'Move Requester', 'type': 'main', 'index': 0}]]}
save(fz, 'workflows/finalize-consent-v12.json', 'Jessie — Finalize Consent — v12 (M booth moves)')

# ======================= Consent Sweep v5 =======================
sw = load('workflows/imported/consent-sweep-v4-imported.json')
n = node(sw, 'Sweep Decide'); c = n['parameters']['jsCode']
c = rep(c, "const kind=String((row&&row.Kind)||'').toUpperCase(); return (kind==='MBOOTH')?'book':'expire'; }",
        "return 'expire'; /* v5 (Howard, 4 Dec): no answer keeps the booking - M booths too (they were booked for the requester) */ }")
c = rep(c, "// Sweep: for each PENDING consent row past its deadline, MBOOTH -> book (via Finalize, timeout=book),\n// PREEMPT/other -> EXPIRE",
        "// Sweep: for each PENDING consent row past its deadline -> EXPIRE (v5: M booths too; before, MBOOTH -> book)\n// PREEMPT/other -> EXPIRE")
n['parameters']['jsCode'] = c
save(sw, 'workflows/consent-sweep-v5.json', 'Jessie — Consent Sweep — v5 (no answer keeps it)')

# ======================= Request Messages v8 =======================
rm = load('workflows/imported/request-messages-v7-imported.json')
n = node(rm, 'Render'); c = n['parameters']['jsCode']
c = rep(c, "const isMB = String(row['Kind'] || '').toUpperCase() === 'MBOOTH';",
        "const isMB = String(row['Kind'] || '').toUpperCase() === 'MBOOTH';\n"
        "const HOLD = isMB && P && P.inc_recurring === false ? 'booking' : 'standing hold';   // v8: a one-off M booth booking (older rows: holds)")
c = rep(c, "const asked = isMB ? holder + ' (their standing hold)'", "const asked = isMB ? holder")
c = rep(c, "isMB ? 'Asked: ' + asked + '. No answer by *' + dl + '* and it’s booked for you.'",
        "isMB ? 'Asked: ' + asked + ' · they have until *' + dl + '* to answer. No answer keeps their booking.'   // v8")
c = rep(c, "? btn('cr_attest', 'I’ve cleared it with them',", "? null && btn('cr_attest', 'I’ve cleared it with them',   // v8: M booths - only its owner hands it over\n     ")
c = rep(c, "elements: [cleared,\n", "elements: [cleared].filter(Boolean).concat([\n")
c = rep(c, "btn('cr_pick', 'Pick another room', pick)] }];\n}\nfunction approverOpen", "btn('cr_pick', 'Pick another room', pick)]) }];\n}\nfunction approverOpen")
c = rep(c, "' during your standing hold:", "' during your ' + HOLD + ':", count=2)
c = rep(c, "'\\n\\nIf you don’t need it that day, let them use it. *No answer by ' + dl + ': it’s booked for them.*'",
        "'\\n\\nIf you don’t need it then, let them use it. Please answer by *' + dl + '* – no answer keeps your booking.'")   # v8
c = rep(c, "'Your hold on ' + _dayShort(day) + ' is taken off for that day only, and ' + room + ' is booked for ' + R.name + '.'",
        "(HOLD === 'booking' ? 'Your booking on ' + _dayShort(day) + ' is cancelled' : 'Your hold on ' + _dayShort(day) + ' is taken off for that day only') + ', and ' + room + ' is booked for ' + R.name + '.'")
c = rep(c, "' that day. Your hold stays on the other days.'", "' that day.' + (HOLD === 'booking' ? '' : ' Your hold stays on the other days.')", count=2)
c = rep(c, "(isMB ? holder + ' is being asked (their standing hold). ' : 'Its booker is being asked. ')", "(isMB ? holder + ' is being asked. ' : 'Its booker is being asked. ')")
assert 'it’s booked for them' not in c and 'it’s booked for you' not in c
n['parameters']['jsCode'] = c
save(rm, 'workflows/request-messages-v8.json', 'Jessie — Request Messages — v8 (M booths: owner decides)')
