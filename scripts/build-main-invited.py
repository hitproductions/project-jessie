#!/usr/bin/env python3
"""Typed "my bookings" lists the meetings you are invited to, as the My bookings button does (Howard, 14 Dec: "after clicking my
bookings, the post meeting disappeared, which showed in my previous my bookings view" - the typed list is main's Mine Reply, the
button's is Slack Interactions' Render My Bookings, and only the button's got Slack Interactions v110's invited rows).

  main v308 -> v309   Mine Reply: a KDC Bookings meeting / event with your Email or Alt email among its guests (not yours, not
                      your team's) -> "You're invited", your RSVP and Attending / Not attending / Maybe (Slack Interactions' RSVP
                      route answers on that row), no Change / Cancel; every row with a Meet: "📞 Go to Google Meet"; the Change
                      buttons carry what Slack Interactions' do (mt: has a Meet, o: whose booking, g: who is invited); a message
                      is split at 20 bookings or before Slack's 50-block limit (an invited row is 3 blocks)
Builds on the imported download.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/project-jessie-v308-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'Mine Reply')


def sub(old, new, count=1):
    c = n['parameters']['jsCode']; k = c.count(old)
    if k != count: raise SystemExit('anchor found %d times (want %d): %s' % (k, count, old[:140]))
    n['parameters']['jsCode'] = c.replace(old, new)


# the booking as Slack Interactions v111 reads it: has a Meet (mt), whose (o), who is invited (g), the Meet link (ml)
EXTRA = (", mt: (e.hangoutLink || (e.conferenceData && e.conferenceData.conferenceId)) ? 1 : 0, o: (String(__jd(e) || '').match(/ref:\\s*([A-Za-z0-9]+)/) || [])[1] || '', "
         "g: (e.attendees || []).filter(a => a && a.email && !a.self && !a.organizer && a.resource !== true && !/@resource\\.calendar\\.google\\.com$/i.test(String(a.email))).map(a => String(a.email).trim().toLowerCase()).join(','), "
         "ml: String(e.hangoutLink || '') }")
sub("st: evType(e), nt: evNote(e) }", "st: evType(e), nt: evNote(e)" + EXTRA + "   /* v309: as Slack Interactions v111 */", count=2)
sub("  if (n && Object.keys(n).length) v.n = n;\n",
    "  if (b.mt === 0 || b.mt === 1) v.mt = b.mt;   // v309 (as Slack Interactions v108): has a Google Meet\n"
    "  if (b.o && /^[A-Za-z0-9]{1,20}$/.test(String(b.o))) v.o = String(b.o);   // v309 (SI v111): whose booking\n"
    "  // v309 (SI v109): who is invited - for a meeting / an event (or any booking with guests), when it fits beside the note\n"
    "  if (typeof b.g === 'string' && (b.g || /^(meeting|event)$/i.test(String(b.st || ''))) && JSON.stringify(Object.assign({}, v, { g: b.g }, b.nt ? { nt: String(b.nt).trim() } : {}, n && Object.keys(n).length ? { n } : {})).length <= 1950) v.g = b.g;\n"
    "  if (n && Object.keys(n).length) v.n = n;\n")
sub("    if (ref !== mc.user && team.indexOf(mc.user) === -1 && !_byMe(e) && !_byIni(e, ref, team)) continue;   // v293: or made by hand by them; v301: or their initials on it\n    const _b = evBooking(e);\n",
    "    const _mine = ref === mc.user || team.indexOf(mc.user) !== -1 || _byMe(e) || _byIni(e, ref, team);   // v293: or made by hand by them; v301: or their initials on it\n"
    "    // v309 (Howard, 14 Dec): a meeting / an event you are invited to (your Email or Alt email among its guests), as My bookings\n"
    "    const _inv = !_mine ? (e.attendees || []).find(a => a && !a.resource && !a.organizer && _myEm.indexOf(String(a.email || '').trim().toLowerCase()) !== -1) : null;\n"
    "    if (!_mine && !_inv) continue;\n"
    "    const _b = evBooking(e);\n"
    "    if (_inv) _b.inv = { email: String(_inv.email).trim().toLowerCase(), ans: String(_inv.responseStatus || '') };\n")
sub("  rows.slice(0, 100).forEach((b, i) => { if (i && i % 20 === 0) { _more.push(blocks.splice(0)); }\n    blocks.push({ type: 'section', block_id: 'bk_' + b.id, text: md('*' + b.t + '*\\n' + whenLine(b) + noteRow(b.nt)) }, bkButtons(b)); });\n",
    "  // v309: an invited row - your RSVP and the buttons (Slack Interactions' RSVP Done answers on this row: its own block ids)\n"
    "  const __rsvpRow = b => { const v = JSON.stringify({ i: [b.id], e: b.inv.email, u: mc.user });\n"
    "    const LBL = { accepted: '✅ Attending', declined: '❌ Not attending', tentative: '❔ Maybe' }, AID = { accepted: 'rsvp_yes', declined: 'rsvp_no', tentative: 'rsvp_maybe' };\n"
    "    const btn = (aid, t) => Object.assign({ type: 'button', action_id: aid, value: v, text: { type: 'plain_text', text: t } }, AID[b.inv.ans] === aid ? { style: 'primary' } : {});\n"
    "    return [{ type: 'context', block_id: 'rsvp_q~' + b.id, elements: [md('*RSVP:* ' + (LBL[b.inv.ans] || 'not answered yet'))] },\n"
    "      { type: 'actions', block_id: 'rsvp~' + b.id, elements: [btn('rsvp_yes', 'Attending'), btn('rsvp_no', 'Not attending'), btn('rsvp_maybe', 'Maybe')] }]; };\n"
    "  const _ml = b => /^https:\\/\\/meet\\.google\\.com\\/[A-Za-z0-9_-]+(?:\\?[^\\s|<>]*)?$/.test(String(b.ml || '')) ? '\\n📞 Go to <' + b.ml + '|Google Meet>' : '';\n"
    "  // v303: 20 bookings a message, at most 100 in all; v309: also before Slack's 50 blocks (an invited row is 3)\n"
    "  let _n = 0;\n"
    "  rows.slice(0, 100).forEach(b => { const add = [{ type: 'section', block_id: 'bk_' + b.id, text: md('*' + b.t + '*\\n' + whenLine(b) + noteRow(b.nt) + (b.inv ? '\\n_You’re invited_' : '') + _ml(b)) }]\n"
    "      .concat(b.inv ? __rsvpRow(b) : [bkButtons(b)]);\n"
    "    if (_n === 20 || blocks.length + add.length > 46) { _more.push(blocks.splice(0)); _n = 0; }\n"
    "    blocks.push(...add); _n++; });\n")
# the last line of bkValue stays as it was (sim-change-note reads the function by it)
assert re.search(r'function bkValue\(b, n\) \{[\s\S]*?\n  return JSON\.stringify\(v\); \}', n['parameters']['jsCode'])
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v309 (invited in typed my bookings)'
names = [x['name'] for x in d['nodes']]; assert len(names) == len(set(names))
json.dump(d, open(W('project-jessie-v309.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote project-jessie-v309.json', len(d['nodes']), 'nodes')
