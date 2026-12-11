#!/usr/bin/env python3
"""The Studio M round (PENDING 176, 11 Dec 2026).

#studio-m's Calendar Bot (Zapier) posts a new or changed Studio M event with its description as-is. Jessie's description
starts with a machine line (Engineer | Booked by | ref: | team: | Type | Dept, then SType and Notes), so the channel got
that line. Decided 10 Dec (Howard): for a Studio M booking the description shows only "Booked by: <name>" and the note as
typed; the machine line and the session type move to the event's private properties (jline, jstype). No Zapier change.

  readers  every Code node that reads a calendar event's description reads it through __jd(e): the private line when the
           event has one, else the description as before - so every reader sees the same text either way
  writers  Book Session v139: a Studio M booking is created by an HTTP call (Create Event M) that can set the private
           properties - every other booking still goes through the Google Calendar node, unchanged.
           Move v53: Create Replacement writes the same split for a Studio M booking, and clears the private line on a
           booking that had one and is no longer Studio M (PATCH)
  channel  Cancel v39 / Move v53: a cancelled or changed Studio M booking is said in #studio-m (the bot posts new and
           changed events but never a deleted one)
  van      Slack Interactions v105 / Book Session v139: Van Recording can be All day, the engineer is optional, and the
           Note has a hint (location, call time, contact person)

Builds on the latest imported downloads. Writes:
  workflows/reminders-v13.json  room-availability-v28.json  find-booking-v9.json  project-jessie-v307.json
  workflows/cancel-booking-v39.json  move-booking-v53.json  book-session-v139.json  slack-interactions-v105.json
"""
import json, re, uuid, copy, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
M_EMAIL = 'c_1885k4adm87fqjd2j3j2usqftph5c@resource.calendar.google.com'   # Studio M's room resource
CHANNEL = 'C0209AEV97Z'                                                    # #studio-m

JD = r'''// PENDING 176 (Studio M round): a Studio M booking keeps Jessie's first line and session type in the event's private
// properties (jline, jstype); its description shows only "Booked by: X" and the note, for #studio-m's Calendar Bot.
// __jd(e) is the description every reader used before: the private line + SType + Notes, else the description as is.
function __jd(e) {
  const d = e && e.description;
  try {
    const p = e && e.extendedProperties && e.extendedProperties.private;
    if (p && p.jline) {
      const v = String(d == null ? '' : d).replace(/<br\s*\/?>/gi, '\n');
      const nt = v.replace(/^\s*Booked by:[^\n]*(?:\n|$)/i, '').trim();
      return String(p.jline) + (p.jstype ? '\nSType: ' + p.jstype : '') + (nt ? '\n\nNotes:\n' + nt : '');
    }
  } catch (x) {}
  return d;
}
'''

def load(p):
    return json.load(open(W(p)))

def save(d, p):
    json.dump(d, open(W(p), 'w'), indent=2, ensure_ascii=False)
    print('wrote', p, len(d['nodes']), 'nodes')

def node(d, name):
    for n in d['nodes']:
        if n['name'] == name:
            return n
    raise SystemExit('no node ' + name)

def retitle(d, v, label):
    base = re.split(r'\s+—\s+v\d+', d['name'])[0]
    d['name'] = base + ' — v%d (%s)' % (v, label)

def sub(code, old, new, count=1, where=''):
    k = code.count(old)
    if k != count:
        raise SystemExit('expected %d of %r in %s, found %d' % (count, old[:80], where, k))
    return code.replace(old, new)

def patch_readers(d, spec, wf):
    """spec: {node: [vars]} - every <var>.description read becomes __jd(<var>); the helper goes on top."""
    total = 0
    for name, vars_ in spec.items():
        n = node(d, name); c = n['parameters']['jsCode']
        pat = re.compile(r'(?<![\w$.])(' + '|'.join(re.escape(v) for v in vars_) + r')\.description\b(?!\s*=(?!=))')
        c2, k = pat.subn(lambda m: '__jd(' + m.group(1) + ')', c)
        if not k:
            raise SystemExit('no description read replaced in %s / %s' % (wf, name))
        if 'function __jd(' in c2:
            raise SystemExit('helper already in ' + name)
        n['parameters']['jsCode'] = JD + c2
        total += k
        print('   %-22s %2d read(s)' % (name, k))
    return total

def code_node(name, code, pos):
    return {'parameters': {'jsCode': code}, 'id': str(uuid.uuid4()), 'name': name,
            'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': pos}

def if_node(name, expr, pos):
    return {'parameters': {'conditions': {'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'loose', 'version': 3},
              'conditions': [{'id': str(uuid.uuid4()), 'leftValue': expr, 'rightValue': True,
                              'operator': {'type': 'boolean', 'operation': 'true', 'singleValue': True}}], 'combinator': 'and'},
              'looseTypeValidation': True, 'options': {}},
            'id': str(uuid.uuid4()), 'name': name, 'type': 'n8n-nodes-base.if', 'typeVersion': 2.3, 'position': pos}

def slack_post(name, cred, pos):
    return {'parameters': {'method': 'POST', 'url': 'https://slack.com/api/chat.postMessage', 'authentication': 'predefinedCredentialType',
              'nodeCredentialType': 'slackApi', 'sendBody': True, 'specifyBody': 'json',
              'jsonBody': '={{ JSON.stringify({ channel: $json.channel, text: $json.text, blocks: $json.blocks, unfurl_links: false }) }}',
              'options': {}},
            'id': str(uuid.uuid4()), 'name': name, 'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': pos,
            'credentials': copy.deepcopy(cred), 'onError': 'continueRegularOutput'}

def rewire(d, src, old_dst, new_dst, out=0):
    for t in d['connections'][src]['main'][out]:
        if t['node'] == old_dst:
            t['node'] = new_dst; return
    raise SystemExit('no %s -> %s' % (src, old_dst))

def link(d, src, dsts_by_output):
    d['connections'][src] = {'main': [[{'node': x, 'type': 'main', 'index': 0} for x in outs] for outs in dsts_by_output]}

# the date / time wording the channel notices use (Manila)
FMT = r'''const _DL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], _ML = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const _mnl = iso => new Date((/^\d{4}-\d{2}-\d{2}$/.test(String(iso || '')) ? Date.parse(iso + 'T00:00:00+08:00') : Date.parse(iso)) + 8 * 3600000);
const _t12 = iso => { const x = _mnl(iso); if (isNaN(x)) return ''; let h = x.getUTCHours(); const m = x.getUTCMinutes(), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + String(m).padStart(2, '0') + ' ' + ap; };
const _allDay = (s, e) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) || (_t12(s) === '12:00 AM' && (_t12(e) === '12:00 AM' || _t12(e) === '11:59 PM'));
const _day = iso => { const x = _mnl(iso); return isNaN(x) ? '' : _DL[x.getUTCDay()] + ', ' + _ML[x.getUTCMonth()] + ' ' + x.getUTCDate() + ', ' + x.getUTCFullYear(); };
const _when = (s, e) => _day(s) + ' · ' + (_allDay(s, e) ? 'All day' : _t12(s) + ' – ' + _t12(e));
'''

def build():
    # ---------------------------------------------------------------- readers only
    print('Reminders v13')
    d = load('imported/reminders-v12-imported.json')
    patch_readers(d, {'Build Reminders': ['e']}, 'reminders'); retitle(d, 13, 'Studio M description'); save(d, 'reminders-v13.json')

    print('Room Availability v28')
    d = load('imported/room-availability-v27-imported.json')
    patch_readers(d, {'Compute Availability': ['ev']}, 'ra'); retitle(d, 28, 'Studio M description'); save(d, 'room-availability-v28.json')

    print('Find Booking v9')
    d = load('imported/find-booking-v8-imported.json')
    patch_readers(d, {'Shape Results': ['ev']}, 'find'); retitle(d, 9, 'Studio M description'); save(d, 'find-booking-v9.json')

    print('main v307')
    d = load('imported/project-jessie-v306-imported.json')
    patch_readers(d, {'Change Reply': ['e'], 'Mine Reply': ['e'], 'Schedule Reply': ['e']}, 'main'); retitle(d, 307, 'Studio M description')
    save(d, 'project-jessie-v307.json')

    # ---------------------------------------------------------------- Cancel v39
    print('Cancel v39')
    d = load('imported/cancel-booking-v38-imported.json')
    patch_readers(d, {'Check Ownership': ['ev']}, 'cancel')
    co = node(d, 'Check Ownership')
    co['parameters']['jsCode'] = sub(co['parameters']['jsCode'], "notify, bookerRef, bookerName, engInitials, engFilter } }];",
        "notify, bookerRef, bookerName, engInitials, engFilter,\n  studio_m: (ev.attendees || []).some(a => String((a && a.email) || '').toLowerCase() === '" + M_EMAIL
        + "' && a.responseStatus !== 'declined') } }];   // PENDING 176: said in #studio-m", where='Check Ownership')
    lp = node(d, 'Log to Sheet')['position']
    note = code_node('Studio M Notice', r'''// PENDING 176 (Studio M round): #studio-m's Calendar Bot posts new and changed Studio M bookings but never a deleted one,
// so a cancel through Jessie is said there. CHANNEL '' turns it off.
const CHANNEL = '%s';
const co = $('Check Ownership').first().json, trig = $('When Executed by Another Workflow').first().json;
%s
const who = String(trig.requester_name || '').trim() || 'someone';
const body = '❌ *Studio M booking cancelled*\n*' + String(co.title || '').trim() + '*\n' + _when(co.start, co.end) + '\nCancelled by ' + who + ' through Jessie.';
return [{ json: { channel: CHANNEL, text: 'Studio M booking cancelled: ' + String(co.title || '').trim(), blocks: [{ type: 'section', text: { type: 'mrkdwn', text: body.slice(0, 2900) } }] } }];
''' % (CHANNEL, FMT), [lp[0] + 220, lp[1] - 260])
    gate = if_node('Studio M?', "={{ $('Check Ownership').first().json.studio_m === true }}", [lp[0] + 0, lp[1] - 260])
    post = slack_post('Post Studio M', node(d, 'Send DMs')['credentials'], [lp[0] + 440, lp[1] - 260])
    d['nodes'] += [gate, note, post]
    rewire(d, 'Log to Sheet', 'Notify?', 'Studio M?')
    link(d, 'Studio M?', [['Studio M Notice'], ['Notify?']])
    link(d, 'Studio M Notice', [['Post Studio M']])
    link(d, 'Post Studio M', [['Notify?']])
    retitle(d, 39, 'Studio M channel'); save(d, 'cancel-booking-v39.json')

    # ---------------------------------------------------------------- Move v53
    print('Move v53')
    d = load('imported/move-booking-v52-imported.json')
    patch_readers(d, {'Resolve Booking': ['ev'], 'Check New Window': ['e'], 'Return Moved': ['created'],
                      'Return Delete Failed': ['created'], 'Decide Preempt': ['_cs[0]', 'inc']}, 'move')
    rb = node(d, 'Resolve Booking'); c = rb['parameters']['jsCode']
    split = r'''// PENDING 176: a Studio M booking is written with "Booked by" and the note only (gdesc) and the rest in private properties
// (gprops); a booking that had them and is no longer Studio M gets them cleared. Anything that does not split cleanly stays as is.
const __g = (function () {
  try {
    const isM = [].concat(outAttendees || []).some(a => String((a && a.email) || '').toLowerCase() === '%s');
    const had = !!(ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.jline);
    const full = String(__outDesc || '');
    const m = full.match(/^([^\n]*)(?:\nSType:[ \t]*([^\n]*))?(?:\n\s*\n\s*Notes?:\s*([\s\S]*))?$/);
    const by = m ? ((m[1].match(/Booked by:\s*([^|\n]+)/) || [])[1] || '').trim() : '';
    if (isM && m && by && m[1].length <= 1000 && String(m[2] || '').length <= 200) {
      const nt = String(m[3] || '').trim();
      return { studio_m: true, gdesc: 'Booked by: ' + by + (nt ? '\n\n' + nt : ''), gprops: { private: { jline: m[1], jstype: String(m[2] || '').trim() } } };
    }
    return { studio_m: isM, gdesc: full, gprops: had ? { private: { jline: '', jstype: '' } } : null };
  } catch (x) { return { studio_m: false, gdesc: String(__outDesc || ''), gprops: null }; }
})();
const __wasM = (ev.attendees || []).some(a => String((a && a.email) || '').toLowerCase() === '%s');
''' % (M_EMAIL, M_EMAIL)
    c = sub(c, "return [{ json: { verdict:'CLEAR', matched_on: how, original_id: ev.id, in_place: __inPlace,",
            split + "return [{ json: { verdict:'CLEAR', matched_on: how, original_id: ev.id, in_place: __inPlace,\n  gdesc: __g.gdesc, gprops: __g.gprops, studio_m: __g.studio_m || __wasM, /* PENDING 176 */",
            where='Resolve Booking')
    rb['parameters']['jsCode'] = c
    cr = node(d, 'Create Replacement')
    cr['parameters']['jsonBody'] = sub(cr['parameters']['jsonBody'], "description: $json.description,",
        "description: ($('Resolve Booking').first().json.gdesc != null ? $('Resolve Booking').first().json.gdesc : $json.description), extendedProperties: ($('Resolve Booking').first().json.gprops || undefined),",
        where='Create Replacement')
    lp = node(d, 'Log to Sheet')['position']
    note = code_node('Studio M Notice', r'''// PENDING 176 (Studio M round): #studio-m's Calendar Bot posts the changed booking as it is now, and a replaced booking as a
// new one - so the channel is told which booking it was and that the old time is gone. CHANNEL '' turns it off.
const CHANNEL = '%s';
const R = $('Resolve Booking').first().json, trig = $('When Executed by Another Workflow').first().json;
%s
const who = String(trig.requester_name || '').trim() || 'someone';
const was = _when(R.old_start, R.old_end), now = _when(R.new_start, R.new_end);
const ttl = String(R.title || trig.new_summary || trig.title || '').trim();
const body = '🔁 *Studio M booking changed*\n*' + ttl + '*\n' + (was === now ? now : 'Was ' + was + '\nNow ' + now)
  + '\nChanged by ' + who + ' through Jessie.';
return [{ json: { channel: CHANNEL, text: 'Studio M booking changed: ' + ttl, blocks: [{ type: 'section', text: { type: 'mrkdwn', text: body.slice(0, 2900) } }] } }];
''' % (CHANNEL, FMT), [lp[0] + 220, lp[1] - 260])
    gate = if_node('Studio M?', "={{ $('Resolve Booking').first().json.studio_m === true }}", [lp[0], lp[1] - 260])
    post = slack_post('Post Studio M', node(d, 'Send DMs')['credentials'], [lp[0] + 440, lp[1] - 260])
    d['nodes'] += [gate, note, post]
    rewire(d, 'Log to Sheet', 'Read Consent Rows', 'Studio M?')
    link(d, 'Studio M?', [['Studio M Notice'], ['Read Consent Rows']])
    link(d, 'Studio M Notice', [['Post Studio M']])
    link(d, 'Post Studio M', [['Read Consent Rows']])
    retitle(d, 53, 'Studio M description'); save(d, 'move-booking-v53.json')

    # ---------------------------------------------------------------- Book Session v139
    print('Book Session v139')
    d = load('imported/book-session-v138-imported.json')
    patch_readers(d, {'Check Conflicts': ['ev', 'c'], 'Decide Preempt': ['h', 'inc']}, 'book')
    cc = node(d, 'Check Conflicts')
    cc['parameters']['jsCode'] = sub(cc['parameters']['jsCode'],
        "      && !/^(meeting|event|maintenance)$/i.test(_st) && _needsEng && !_declined",
        "      && !/^(meeting|event|maintenance)$/i.test(_st) && _needsEng && !_declined\n      && !/^van recording$/i.test(_st)   // PENDING 176: a van booking can go without an engineer",
        where='Check Conflicts')
    cc['parameters']['jsCode'] = sub(cc['parameters']['jsCode'],
        "  if ((_tp.length === 3 || _studio2) && !(typeof __postTitle0 !== 'undefined' && __postTitle0)) {   // v118: not a Post Processing title\n",
        "  // PENDING 176: a van booking with no engineer or arranger has no initials - \"PROJECT / Client\" (#studio-m's own format:\n"
        "  // EVENT NAME / engineer's initials if applicable / CLIENT)\n"
        "  const __vanNoEng = /^van recording$/i.test(String(REQ.session_type || '').trim()) && !String(REQ.engineer || '').trim() && !String(REQ.arranger || '').trim();\n"
        "  if ((_tp.length === 3 || _studio2) && !(typeof __postTitle0 !== 'undefined' && __postTitle0) && !__vanNoEng) {   // v118: not a Post Processing title\n",
        where='Check Conflicts title')
    cc['parameters']['jsCode'] = sub(cc['parameters']['jsCode'],
        "      && REQ.client.toLowerCase() !== _t[0].trim().toLowerCase()) {\n",
        "      && REQ.client.toLowerCase() !== _t[0].trim().toLowerCase()\n"
        "      && !(/^van recording$/i.test(String(REQ.session_type || '').trim()) && REQ.client.toLowerCase() === _t[1].trim().toLowerCase())) {   // PENDING 176: a van's \"PROJECT / Client\" is whole\n",
        where='Check Conflicts client')
    ce = node(d, 'Create Event')
    att = ce['parameters']['additionalFields']['attendees'][0]
    assert att.startswith('={{ ') and att.endswith(' }}'), att[:40]
    att_js = att[4:-3]
    body = r'''// PENDING 176 (Studio M round): a Studio M booking is created here instead of by Create Event, because the Google Calendar
// node cannot set private properties. #studio-m's Calendar Bot posts the description as is, so it shows only who booked it
// and the note; Jessie's first line and the session type go in the private properties (jline, jstype), which every reader
// reads first (__jd). Every other field is what Create Event sends.
const T = $('When Executed by Another Workflow').first().json, CC = $('Check Conflicts').first().json;
const full = String(CC.final_description || ''), st = String(T.session_type || '').trim(), note = String(CC.final_notes || '').trim();
const by = ((full.match(/Booked by:\s*([^|\n]+)/) || [])[1] || '').trim();
const hide = !!by && !/\n/.test(full) && full.length <= 1000 && st.length <= 200;
const legacy = full + (st ? '\nSType: ' + st : '') + (note ? '\n\nNotes:\n' + note : '');
const ids = String(%s || '').split(',').map(x => x.trim()).filter(Boolean);
const start = CC.final_start || T.start_iso, end = CC.final_end || T.end_iso;
const ad = T.all_day === true || String(T.all_day).toLowerCase() === 'true';
const body = { summary: CC.final_summary, description: hide ? 'Booked by: ' + by + (note ? '\n\n' + note : '') : legacy,
  colorId: String(CC.final_color || '8'), attendees: ids.map(email => ({ email })) };
if (hide) body.extendedProperties = { private: { jline: full, jstype: st } };
if (ad) {
  // the Manila date (UTC+8, no daylight saving); a bare date stays as it is; the end date is exclusive, as Google wants
  const md = iso => { const v = String(iso || ''); if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v; const t = Date.parse(v); return isNaN(t) ? '' : new Date(t + 8 * 3600000).toISOString().slice(0, 10); };
  const s0 = md(start); let e0 = md(end);
  if (/T23:59/.test(String(end)) || !e0 || e0 <= s0) e0 = new Date(Date.parse((e0 && e0 > s0 ? e0 : s0) + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
  body.start = { date: s0 }; body.end = { date: e0 };
} else { body.start = { dateTime: start, timeZone: 'Asia/Manila' }; body.end = { dateTime: end, timeZone: 'Asia/Manila' }; }
return [{ json: { body, send: /@/.test(String(T.guests || '')) ? 'all' : 'none' } }];
''' % att_js
    cp = ce['position']
    gate = if_node('Studio M?', "={{ String($('When Executed by Another Workflow').first().json.rooms || '').split(/,|\\band\\b|&|\\+/i).some(r => r.trim().toLowerCase() === 'studio m') }}",
                   [cp[0] - 200, cp[1] - 200])
    body_n = code_node('Studio M Event', body, [cp[0], cp[1] - 320])
    mv_cr = node(load('imported/move-booking-v52-imported.json'), 'Create Replacement')
    http = {'parameters': {'method': 'POST',
              'url': "=https://www.googleapis.com/calendar/v3/calendars/{{ encodeURIComponent('c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com') }}/events?sendUpdates={{ $json.send }}",
              'authentication': 'predefinedCredentialType', 'nodeCredentialType': 'googleCalendarOAuth2Api', 'sendBody': True,
              'specifyBody': 'json', 'jsonBody': '={{ JSON.stringify($json.body) }}', 'options': {}},
            'id': str(uuid.uuid4()), 'name': 'Create Event M', 'type': 'n8n-nodes-base.httpRequest',
            'typeVersion': mv_cr['typeVersion'], 'position': [cp[0] + 220, cp[1] - 320],
            'credentials': copy.deepcopy(ce['credentials']), 'onError': 'continueErrorOutput'}
    d['nodes'] += [gate, body_n, http]
    rewire(d, 'Prepare? (clear)', 'Create Event', 'Studio M?', out=1)
    link(d, 'Studio M?', [['Studio M Event'], ['Create Event']])
    link(d, 'Studio M Event', [['Create Event M']])
    link(d, 'Create Event M', [['Verify'], ['Return Rejection']])
    vf = node(d, 'Verify')
    vf['parameters']['jsCode'] = sub(vf['parameters']['jsCode'], "if (!ev.id) { try { ev = $('Create Event').first().json || {}; } catch (e) {} }",
        "if (!ev.id) { try { ev = $('Create Event').first().json || {}; } catch (e) {} }\nif (!ev.id) { try { ev = $('Create Event M').first().json || {}; } catch (e) {} }   // PENDING 176",
        where='Verify')
    retitle(d, 139, 'Studio M description'); save(d, 'book-session-v139.json')

    # ---------------------------------------------------------------- Slack Interactions v105
    print('Slack Interactions v105')
    d = load('imported/slack-interactions-v104-imported.json')
    spec = {}
    for n in d['nodes']:
        cde = n.get('parameters', {}).get('jsCode') or ''
        if re.search(r'(?<![\w$.])(e|ev)\.description\b', cde):
            spec[n['name']] = ['e', 'ev']
    print('   reader nodes:', len(spec))
    patch_readers(d, spec, 'si')
    # All day for Van Recording - every place an M booth / Event / Maintenance can be all day
    n = node(d, 'Check Signature'); n['parameters']['jsCode'] = sub(n['parameters']['jsCode'],
        "(p === '__booth' || p === 'Event' || p === 'Maintenance')", "(p === '__booth' || p === 'Event' || p === 'Maintenance' || p === 'Van Recording')", where='Check Signature')
    n = node(d, 'Build Step 1'); n['parameters']['jsCode'] = sub(n['parameters']['jsCode'],
        "purposeOpt.value === 'Maintenance')", "purposeOpt.value === 'Maintenance' || purposeOpt.value === 'Van Recording')", where='Build Step 1')
    n = node(d, 'Read Step 1'); c = n['parameters']['jsCode']
    c = sub(c, "(purpose === '__booth' || purpose === 'Event' || purpose === 'Maintenance')",
            "(purpose === '__booth' || purpose === 'Event' || purpose === 'Maintenance' || purpose === 'Van Recording')", where='Read Step 1 a')
    c = sub(c, "['__booth', 'Event', 'Maintenance'].indexOf(", "['__booth', 'Event', 'Maintenance', 'Van Recording'].indexOf(", where='Read Step 1 b')
    n['parameters']['jsCode'] = c
    n = node(d, 'Note Toggle'); n['parameters']['jsCode'] = sub(n['parameters']['jsCode'],
        "if (pv === 'Event' || pv === 'Maintenance') blocks.splice(", "if (pv === 'Event' || pv === 'Maintenance' || pv === 'Van Recording') blocks.splice(", where='Note Toggle')
    # Van Recording: the Note's hint, and the engineer optional
    n = node(d, 'Build Step 2'); c = n['parameters']['jsCode']
    c = sub(c, "  const notes = input('notes', 'Note', _ntEl, { optional: true });   // v24: shown, no tick box\n",
            "  const notes = input('notes', 'Note', _ntEl, { optional: true });   // v24: shown, no tick box\n"
            "  const __van = /^van recording$/i.test(String(s.purpose || '').trim());   // PENDING 176\n"
            "  if (__van) notes.hint = { type: 'plain_text', text: 'Location, call time and contact person. This is posted in #studio-m.' };\n",
            where='Build Step 2 note')
    c = sub(c, "  // v26: no \"pick one or both\" line\n  let team =",
            "  if (__van && engineer) { engineer.optional = true; if (engineer.element && engineer.element.type === 'multi_static_select') engineer.element.placeholder = { type: 'plain_text', text: 'No engineer' }; }   // PENDING 176\n"
            "  // v26: no \"pick one or both\" line\n  let team =", where='Build Step 2 engineer')
    n['parameters']['jsCode'] = c
    retitle(d, 105, 'Studio M round'); save(d, 'slack-interactions-v105.json')

if __name__ == '__main__':
    build()
