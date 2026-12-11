#!/usr/bin/env python3
"""Jessie posts every Studio M booking in #studio-m (PENDING 176, 11 Dec 2026) - Room Check v6, Move v55, Cancel v40.

Howard (11 Dec ~16:45): the Zapier Calendar Bot is being switched off; Jessie does all of #studio-m's notifications. Bookings
made by hand in Google Calendar are being stopped, so there is no calendar watcher - only what goes through Jessie.
  - New booking: Room Check (called by Book Session for every booking it creates, without waiting) posts once it has read
    the event back - so a booking the van's calendar declined (Room Check deletes it) is never announced. Not for a change
    (kind "move": Move posts its own). A series is one post per date (Book Series books each through Book Session).
  - Changed (Move) and cancelled (Cancel): as since v53 / v39, now with the crew tagged.
  - Every post tags the van crew (Howard: "tag both on all") - CREW below.
Builds on the imported downloads (Room Check v5, Move v54, Cancel v39).
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
CHANNEL = 'C0209AEV97Z'                 # #studio-m
CREW = ['U025597KZ', 'U026LMLM4']       # the van crew the Calendar Bot tagged on every post
M_RES = 'c_1885k4adm87fqjd2j3j2usqftph5c@resource.calendar.google.com'
CREW_JS = "const CREW = " + json.dumps(CREW).replace('"', "'") + ";   // the van crew, tagged on every post (Howard, 11 Dec); [] tags no one\n"
TAGS_JS = "const TAGS = CREW.map(u => '<@' + u + '>').join(' ');\n"

def node(d, name):
    for n in d['nodes']:
        if n['name'] == name:
            return n
    raise SystemExit('no node ' + name)

def sub(code, old, new, where):
    k = code.count(old)
    if k != 1:
        raise SystemExit('expected 1 of %r in %s, found %d' % (old[:80], where, k))
    return code.replace(old, new)

def retitle(d, v, label):
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v%d (%s)' % (v, label)

def save(d, p):
    json.dump(d, open(W(p), 'w'), indent=2, ensure_ascii=False)
    print('wrote', p, len(d['nodes']), 'nodes')

# ---------------------------------------------------------------- Room Check v6
d = json.load(open(W('imported/room-check-v5-imported.json')))
src = json.load(open(W('imported/move-booking-v54-imported.json')))
JD = re.search(r"function __jd\(e\) \{[\s\S]*?\n\}\n", node(src, 'Resolve Booking')['parameters']['jsCode']).group(0)
NEW_CODE = (
"// Room Check v6 (PENDING 176, 11 Dec): #studio-m's new-booking post - Jessie does the channel's notifications (the Zapier\n"
"// Calendar Bot is off). Runs on the event as read back, beside Decide: a new booking (not a change - Move posts its own) that\n"
"// has Studio M on it and Studio M has not declined. CHANNEL '' turns it off.\n"
"const CHANNEL = '" + CHANNEL + "';\n" + CREW_JS + TAGS_JS +
"const M = '" + M_RES + "';\n" + JD +
"const T = $('When Executed by Another Workflow').first().json || {};\n"
"const ev = $input.first().json || {};\n"
"if (!CHANNEL || String(T.kind || '').trim().toLowerCase() === 'move') return [];\n"
"if (!ev.id || ev.error || ev.status === 'cancelled') return [];\n"
"const _m = (ev.attendees || []).find(a => String((a && a.email) || '').toLowerCase() === M);\n"
"if (!_m || _m.responseStatus === 'declined') return [];\n"
"// v6 (Howard, 11 Dec): the Calendar Bot's layout without its Event Creator and \"--\" lines\n"
"const _ML = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];\n"
"const _mnl = iso => new Date((/^\\d{4}-\\d{2}-\\d{2}$/.test(String(iso || '')) ? Date.parse(iso + 'T00:00:00+08:00') : Date.parse(iso)) + 8 * 3600000);\n"
"const _t12 = iso => { const x = _mnl(iso); if (isNaN(x)) return ''; let h = x.getUTCHours(); const m = x.getUTCMinutes(), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ap; };\n"
"const _day = iso => { const x = _mnl(iso); return isNaN(x) ? '' : _ML[x.getUTCMonth()] + ' ' + String(x.getUTCDate()).padStart(2, '0') + ', ' + x.getUTCFullYear(); };\n"
"const s = (ev.start && (ev.start.dateTime || ev.start.date)) || T.start_iso || '', e = (ev.end && (ev.end.dateTime || ev.end.date)) || T.end_iso || '';\n"
"let date, time;\n"
"if (/^\\d{4}-\\d{2}-\\d{2}$/.test(String(s))) {   // all day: Google's end date is the day after\n"
"  const last = /^\\d{4}-\\d{2}-\\d{2}$/.test(String(e)) ? new Date(Date.parse(e + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10) : s;\n"
"  date = last > s ? _day(s) + ' – ' + _day(last) : _day(s); time = 'All day';\n"
"} else { date = _day(s); time = (_t12(s) === '12:00AM' && (_t12(e) === '12:00AM' || _t12(e) === '11:59PM')) ? 'All day' : _t12(s); }\n"
"const desc = String(__jd(ev) || '');\n"
"const by = ((desc.split('\\n')[0].match(/Booked by:\\s*([^|\\n]+)/) || [])[1] || '').trim();\n"
"const note = ((desc.match(/\\n\\s*\\n\\s*Notes?:\\s*([\\s\\S]*)$/i) || [])[1] || '').trim();\n"
"const ttl = String(ev.summary || T.title || '').trim();\n"
"const body = '*New Studio M Booking* 🚙💨' + (TAGS ? '\\n' + TAGS : '') + '\\n\\n' + ttl + '\\nDate: ' + date + '\\nTime: ' + time\n"
"  + (by ? '\\n\\nBooked by: ' + by : '') + (note ? '\\n\\n' + note : '') + '\\n\\n_Please monitor this thread for future updates_ ✨';\n"
"return [{ json: { channel: CHANNEL, text: 'New Studio M Booking: ' + ttl, blocks: [{ type: 'section', text: { type: 'mrkdwn', text: body.slice(0, 2900) } }] } }];\n")
dec = node(d, 'Decide'); sd = node(d, 'Send DM')
x0, y0 = dec['position']
d['nodes'].append({ 'parameters': { 'jsCode': NEW_CODE }, 'id': 'rc6-studio-m-new', 'name': 'Studio M New', 'type': 'n8n-nodes-base.code',
    'typeVersion': dec['typeVersion'], 'position': [x0, y0 + 260], 'onError': 'continueRegularOutput' })
post = json.loads(json.dumps(sd)); post['id'] = 'rc6-post-studio-m'; post['name'] = 'Post Studio M'; post['position'] = [x0 + 240, y0 + 260]
post['parameters']['jsonBody'] = "={{ JSON.stringify({ channel: $json.channel, text: $json.text, blocks: $json.blocks, unfurl_links: false }) }}"
post['onError'] = 'continueRegularOutput'
d['nodes'].append(post)
C = d['connections']
for srcn, idx in (('Answered?', 0), ('Answered 2?', 0), ('Reread 3', 0)):
    outs = C[srcn]['main'][idx]
    assert [t['node'] for t in outs] == ['Decide'], (srcn, outs)
    outs.append({ 'node': 'Studio M New', 'type': 'main', 'index': 0 })
C['Studio M New'] = { 'main': [[{ 'node': 'Post Studio M', 'type': 'main', 'index': 0 }]] }
retitle(d, 6, 'Studio M new-booking post'); save(d, 'room-check-v6.json')

# ---------------------------------------------------------------- Move v55, Cancel v40: the crew tagged
for f, v, label, head in (('move-booking-v54', 55, 'Studio M posts tag the crew', "const body = '🔁 *Studio M booking changed*\\n*' + ttl"),
                          ('cancel-booking-v39', 40, 'Studio M posts tag the crew', "const body = '❌ *Studio M booking cancelled*\\n*' + String(co.title || '').trim()")):
    d = json.load(open(W('imported/%s-imported.json' % f)))
    n = node(d, 'Studio M Notice'); c = n['parameters']['jsCode']
    c = sub(c, "const CHANNEL = 'C0209AEV97Z';\n", "const CHANNEL = 'C0209AEV97Z';\n// v%d (11 Dec): Jessie does all of #studio-m's posts now - the van crew tagged on every one\n%s%s" % (v, CREW_JS, TAGS_JS), f + ' crew')
    c = sub(c, head, head.replace("*\\n*'", "*' + (TAGS ? '\\n' + TAGS : '') + '\\n*'"), f + ' tags')
    n['parameters']['jsCode'] = c
    retitle(d, v, label); save(d, f.rsplit('-v', 1)[0] + '-v%d.json' % v)
