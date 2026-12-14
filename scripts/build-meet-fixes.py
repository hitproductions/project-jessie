#!/usr/bin/env python3
"""The Meet / Change round from the first live test (Howard, 14 Dec, PENDING 177). Builds on the imported downloads:

  Slack Interactions v109 -> v110
    1. "📞 Go to <link|Google Meet>" - only "Google Meet" is the link (as "View booking in GCal")
    2. the tick box has no "Video call" heading - just "Add Google Meet" (an actions block, as the Note box); on Change the
       hint under it is the option's own small line; its tick kept when another field redraws the form
    4. the Changed card's Change button carries the booking type - a second change opened with "What's it for?" empty
       (every type, not only meetings)
    5. the Meet line UNDER "View booking in GCal" (the Booked card and the Changed card)
    6. My bookings also shows the meetings / events you are invited to ("You're invited"), with your RSVP and the RSVP
       buttons (no Change / Cancel - the booking is not yours); RSVP Done answers on that row
  Move Booking v59 -> v60
    3. a booking with a Meet is changed in place (the same event, like moving it in Google Calendar): the link stays the same
       and works at the new time. Live: a change to a time that did not overlap made a new event, the Meet copied onto it was
       dropped by Google, and the booking lost its Meet. Where a new event is still needed (all day, or an event this
       calendar does not organize) it gets a new Meet rather than a copy.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)


def node(d, name):
    return next(x for x in d['nodes'] if x['name'] == name)


def sub(d, name, old, new, count=1, key='jsCode'):
    n = node(d, name); c = n['parameters'][key]
    k = c.count(old)
    if k != count: raise SystemExit('%s: anchor found %d times (want %d): %s' % (name, k, count, old[:140]))
    n['parameters'][key] = c.replace(old, new)


def retitle(d, label):
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label


def save(d, f):
    names = [x['name'] for x in d['nodes']]
    if len(names) != len(set(names)): raise SystemExit('duplicate node names in ' + f)
    json.dump(d, open(W(f), 'w'), indent=2, ensure_ascii=False)
    print('wrote', f, len(d['nodes']), 'nodes')


MRX = r"/^https:\/\/meet\.google\.com\/[A-Za-z0-9_-]+(?:\?[^\s|<>]*)?$/"
si = json.load(open(W('imported/slack-interactions-v109-imported.json')))

# 1 + 5: the Booked card - "📞 Go to <link|Google Meet>", under the GCal line (the card's own text - the guests' invite - keeps it
# at the end, without the GCal line)
sub(si, 'After Book', "? '\\n\\n📞 <' + r.hangout_link + '|Go to Google Meet>'", "? '\\n\\n📞 Go to <' + r.hangout_link + '|Google Meet>'")
sub(si, 'After Book',
    "const cardL = card + (/^https:\\/\\/(?:www\\.)?google\\.com\\/calendar\\/event\\?eid=[A-Za-z0-9_-]+$/.test(_gl) ? (/\\n📞 [^\\n]*$/.test(card) ? '\\n' : '\\n\\n') + '🗓️ View booking in <' + _gl + '|GCal>' : '');   // v109: right under the Meet line",
    "// v110 (Howard, 14 Dec): the Meet line UNDER the GCal line\n"
    "const _mL = card.match(/\\n\\n(📞 [^\\n]*)$/), _cB = _mL ? card.slice(0, card.length - _mL[0].length) : card;\n"
    "const cardL = /^https:\\/\\/(?:www\\.)?google\\.com\\/calendar\\/event\\?eid=[A-Za-z0-9_-]+$/.test(_gl) ? _cB + '\\n\\n🗓️ View booking in <' + _gl + '|GCal>' + (_mL ? '\\n' + _mL[1] : '') : card;")
# the Changed card
sub(si, 'After Move',
    "(" + MRX + ".test(String(r.hangout_link || '')) ? '\\n\\n📞 <' + r.hangout_link + '|Go to Google Meet>' + _links.replace(/^\\n\\n/, '\\n') : _links) +",
    "(" + MRX + ".test(String(r.hangout_link || '')) ? (_links ? _links + '\\n' : '\\n\\n') + '📞 Go to <' + r.hangout_link + '|Google Meet>' : _links) +   /* v110: under the GCal line */")
# 4: the Changed card's buttons carry the booking type (the type picked on the form, else the booking's)
sub(si, 'After Move', "g: Array.isArray(r.guest_emails) ? r.guest_emails.join(',') : b.g };",
    "g: Array.isArray(r.guest_emails) ? r.guest_emails.join(',') : b.g, st: String((R.d && R.d.st) || b.st || '') };   // v110: st - a second change opened with \"What's it for?\" empty")
sub(si, 'Render My Bookings', "? '\\n📞 <' + b.ml + '|Go to Google Meet>' : ''); }", "? '\\n📞 Go to <' + b.ml + '|Google Meet>' : ''); }")
sub(si, 'After Book Series', "return '\\n\\n📞 <' + P[0][1] + '|Go to Google Meet>';", "return '\\n\\n📞 Go to <' + P[0][1] + '|Google Meet>';")

# 2: Book a room's tick box - no heading, "Add Google Meet"
sub(si, 'Build Step 2', "const _mtO = [{ text: { type: 'plain_text', text: 'Create Google Meet' }, value: 'meet' }];",
    "const _mtO = [{ text: { type: 'plain_text', text: 'Add Google Meet' }, value: 'meet' }];   // v110: no \"Video call\" heading")
sub(si, 'Build Step 2',
    "blocks.push(input('meet', 'Video call', Object.assign({ type: 'checkboxes', action_id: 'meet_pick', options: _mtO }, String(pre.mt || '') === '1' ? { initial_options: _mtO } : {}), { optional: true }));",
    "blocks.push({ type: 'actions', block_id: 'meet', elements: [Object.assign({ type: 'checkboxes', action_id: 'meet_pick', options: _mtO }, String(pre.mt || '') === '1' ? { initial_options: _mtO } : {})] });")
# the Change form's tick box (6 nodes)
for nm in ['Build Change', 'Read Change', 'To Move', 'After Move', 'Note Toggle', 'Build Change C']:
    sub(si, nm, "_mo = [{ text: pt(b.mt === 1 ? 'Google Meet' : 'Create Google Meet'), value: 'meet' }];",
        "_mo = [{ text: pt('Add Google Meet'), value: 'meet' }];   // v110")
    sub(si, nm,
        "const _mIn = inp('det_meet', 'Video call', Object.assign({ type: 'checkboxes', action_id: 'det_meet_pick', options: _mo }, _mOn ? { initial_options: _mo } : {}), true);\n"
        "    const _mH = b.mt === 1 ? 'Untick to remove the Meet link.' : (b.mt === 0 ? '' : 'Already has one? Leave it unticked to keep it.'); if (_mH) _mIn.hint = pt(_mH);",
        "const _mH = b.mt === 1 ? 'Untick to remove the Meet link.' : (b.mt === 0 ? '' : 'Already has one? Leave it unticked to keep it.'); if (_mH) _mo[0].description = pt(_mH);\n"
        "    const _mIn = { type: 'actions', block_id: 'det_meet', elements: [Object.assign({ type: 'checkboxes', action_id: 'det_meet_pick', options: _mo }, _mOn ? { initial_options: _mo } : {})] };   // v110: no heading")
# the tick kept when another field redraws the form (Slack keeps input fields' values; this is not one)
SYNC = ("\n// v110: the Add Google Meet box is not an input field - its tick is written back from what the form shows now\n"
        "const __meetSync = bl => { for (const b of bl || []) if (b && b.type === 'actions' && /^(?:det_)?meet$/.test(String(b.block_id || ''))) for (const e of b.elements || []) if (e.type === 'checkboxes') {\n"
        "  const sv = (st[b.block_id] || {})[e.action_id]; if (!sv || !Array.isArray(sv.selected_options)) continue;\n"
        "  const on = sv.selected_options.map(o => o.value), os = (e.options || []).filter(o => on.indexOf(o.value) !== -1); if (os.length) e.initial_options = os; else delete e.initial_options; } return bl; };\n")
sub(si, 'Note Toggle', "const blocks = JSON.parse(JSON.stringify(V.blocks || [])).filter(b => OWN.indexOf(String(b.block_id || '').split('~')[0]) === -1);",
    "const blocks = __meetSync(JSON.parse(JSON.stringify(V.blocks || [])).filter(b => OWN.indexOf(String(b.block_id || '').split('~')[0]) === -1));")
sub(si, 'Note Toggle', "const _bl = pickedLines(JSON.parse(JSON.stringify(V.blocks || [])), st, a);", "const _bl = __meetSync(pickedLines(JSON.parse(JSON.stringify(V.blocks || [])), st, a));")
c = node(si, 'Note Toggle')['parameters']['jsCode']
k = c.find('\n', c.find('const st ='))
if c.find('const st =') == -1 or k > c.find('__meetSync('): raise SystemExit('Note Toggle: st not declared before the redraws')
node(si, 'Note Toggle')['parameters']['jsCode'] = c[:k + 1] + SYNC.lstrip('\n') + c[k + 1:]

# 6: My bookings - the meetings / events you are invited to, with your RSVP
sub(si, 'Render My Bookings', "    if (!mine && !onTeam && !byIni) continue;",
    "    // v110 (Howard, 14 Dec): a meeting / an event you are invited to (your Email or Alt email among its guests) - shown with your RSVP\n"
    "    const _inv = (!mine && !onTeam && !byIni) ? (e.attendees || []).find(a => a && !a.resource && !a.organizer && _myEm.indexOf(String(a.email || '').trim().toLowerCase()) !== -1) : null;\n"
    "    if (_inv) { rows.push({ b: evBooking(e), note: 'You’re invited', inv: { email: String(_inv.email).trim().toLowerCase(), ans: String(_inv.responseStatus || '') } }); continue; }\n"
    "    if (!mine && !onTeam && !byIni) continue;")
sub(si, 'Render My Bookings',
    "(x.note ? '\\n_' + x.note + '_' : '')) }, bkButtons(x.b));",
    # v110: the Meet link on every row that has one (the list never showed it)
    "(x.note ? '\\n_' + x.note + '_' : '') + (" + MRX + ".test(String(x.b.ml || '')) ? '\\n📞 Go to <' + x.b.ml + '|Google Meet>' : '')) }, ...(x.inv ? __rsvpRow(x) : [bkButtons(x.b)]));")
sub(si, 'Render My Bookings', "// Render My Bookings (v11):",
    "// v110: an invited row - your RSVP and the buttons (RSVP Done answers on this row: its own block ids)\n"
    "function __rsvpRow(x) { const v = JSON.stringify({ i: [x.b.id], e: x.inv.email, u: $('My Window').first().json.user });\n"
    "  const LBL = { accepted: '✅ Attending', declined: '❌ Not attending', tentative: '❔ Maybe' }, AID = { accepted: 'rsvp_yes', declined: 'rsvp_no', tentative: 'rsvp_maybe' };\n"
    "  const btn = (aid, t) => Object.assign({ type: 'button', action_id: aid, value: v, text: { type: 'plain_text', text: t } }, AID[x.inv.ans] === aid ? { style: 'primary' } : {});\n"
    "  return [{ type: 'context', block_id: 'rsvp_q~' + x.b.id, elements: [{ type: 'mrkdwn', text: '*RSVP:* ' + (LBL[x.inv.ans] || 'not answered yet') }] },\n"
    "    { type: 'actions', block_id: 'rsvp~' + x.b.id, elements: [btn('rsvp_yes', 'Attending'), btn('rsvp_no', 'Not attending'), btn('rsvp_maybe', 'Maybe')] }]; }\n"
    "// Render My Bookings (v11):")
sub(si, 'RSVP Done', "const p = $('Read Request').first().json.payload || {};",
    "const p = $('Read Request').first().json.payload || {};\n"
    "// v110: My bookings has one RSVP row per invited booking (\"rsvp~<id>\" / \"rsvp_q~<id>\") - answer on the row tapped\n"
    "const __bid = String((((p.actions || [])[0]) || {}).block_id || 'rsvp'), __sfx = /^rsvp~/.test(__bid) ? __bid.slice(4) : '';")
sub(si, 'RSVP Done', "if (b && b.block_id === 'rsvp_q') return Object.assign({}, b, { text: { type: 'mrkdwn', text: '*RSVP:* ' + line } });",
    "if (b && b.block_id === 'rsvp_q' + __sfx) return b.type === 'context' ? Object.assign({}, b, { elements: [{ type: 'mrkdwn', text: '*RSVP:* ' + line }] }) : Object.assign({}, b, { text: { type: 'mrkdwn', text: '*RSVP:* ' + line } });")
sub(si, 'RSVP Done', "if (b && b.block_id === 'rsvp' && Array.isArray(b.elements))", "if (b && b.block_id === (__sfx ? __bid : 'rsvp') && Array.isArray(b.elements))")
# 7: changing "What's it for?" on a meeting's Change form (or opening its details) drew the Google Meet box and the guest fields a
# second time (v108 / v109) - Slack refuses a view with a block id twice, so the change did nothing. They are redrawn with the
# other detail fields, keeping what the form shows (the tick, the guests picked and typed)
sub(si, 'Note Toggle', "  ? ['det_project', 'det_client', 'det_code', 'det_title', 'det_engineer', 'det_arranger', 'det_none'] : which === 'room_toggle'",
    "  ? ['det_project', 'det_client', 'det_code', 'det_title', 'det_engineer', 'det_arranger', 'det_none', 'det_meet', 'det_guests', 'det_guest_emails'] : which === 'room_toggle'")
sub(si, 'Note Toggle', "which === 'purpose_c' ? ['team_note', 'det_project', 'det_client', 'det_code', 'code_info', 'det_title', 'det_engineer', 'det_arranger', 'det_none', 'det_notes', 'det_booker']",
    "which === 'purpose_c' ? ['team_note', 'det_project', 'det_client', 'det_code', 'code_info', 'det_title', 'det_engineer', 'det_arranger', 'det_none', 'det_notes', 'det_booker', 'det_meet', 'det_guests', 'det_guest_emails']")
sub(si, 'Note Toggle', "    Object.keys(keep).forEach(k => { if (!keep[k]) delete keep[k]; });\n    const ai = blocks.findIndex(b => b.block_id === 'det_anchor');",
    "    Object.keys(keep).forEach(k => { if (!keep[k]) delete keep[k]; });\n"
    "    // v110: the Meet tick and the guests as the form shows them\n"
    "    if (st.det_meet) keep.meet = !!((((st.det_meet || {}).det_meet_pick || {}).selected_options) || []).length;\n"
    "    if (st.det_guests || st.det_guest_emails) { keep.gu = ((((st.det_guests || {}).det_guests_pick || {}).selected_options) || []).map(o => o.value).join(','); keep.ge = sv2('det_guest_emails', 'det_guest_emails_in'); }\n"
    "    const ai = blocks.findIndex(b => b.block_id === 'det_anchor');")
sub(si, 'Note Toggle', "    blocks.splice(at + 1, 0, ...detBlocks(meta.b || {}, readCache($('Read Cache 9').all().map(i => i.json || {})) || { bookers: [] }, null));\n  }",
    "    blocks.splice(at + 1, 0, ...detBlocks(meta.b || {}, readCache($('Read Cache 9').all().map(i => i.json || {})) || { bookers: [] }, null));\n    __meetSync(blocks);   // v110\n  }")
retitle(si, 'v110 (Meet fixes + invited in My bookings)')
save(si, 'slack-interactions-v110.json')

# ---------------------------------------------------------------- Move Booking v60
mv = json.load(open(W('imported/move-booking-v59-imported.json')))
sub(mv, 'Resolve Booking', "    if (!/T\\d/.test(os) || !/T\\d/.test(oe) || !/T\\d/.test(ns) || !/T\\d/.test(ne)) return false;",
    "    if (!/T\\d/.test(os) || !/T\\d/.test(oe) || !/T\\d/.test(ns) || !/T\\d/.test(ne)) return false;\n"
    "    // v60 (Howard, 14 Dec): a booking with a Google Meet keeps its event (as moving it in Google Calendar) - the same link, at the\n"
    "    // new time. A new event lost it: the Meet copied onto it was dropped by Google (14 Dec live test)\n"
    "    if (ev.hangoutLink || (ev.conferenceData && ev.conferenceData.conferenceId)) return true;")
sub(mv, 'Resolve Booking',
    "else if (__hadMeet && !__inPlace && ev.conferenceData) { const c = ev.conferenceData; __conf = { conferenceId: c.conferenceId, conferenceSolution: c.conferenceSolution, entryPoints: c.entryPoints }; }",
    "else if (__hadMeet && !__inPlace) __conf = { createRequest: { requestId: 'jessie-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), conferenceSolutionKey: { type: 'hangoutsMeet' } } };   // v60: a new event (all day, or not organized here) gets a new Meet - a copied one is dropped")
sub(mv, 'Build Recipients', "'\\n\\n📞 <' + _ml + '|Go to Google Meet>'", "'\\n\\n📞 Go to <' + _ml + '|Google Meet>'", count=2)
retitle(mv, 'v60 (Meet kept on a change)')
save(mv, 'move-booking-v60.json')
