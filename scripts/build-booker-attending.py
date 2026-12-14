#!/usr/bin/env python3
"""The booker stays Attending after a change of date or time (Howard, 14 Dec, "LOBBY - Meeting test 3": "i don't see a check
mark on my profile" - Google showed the booker as awaiting).

Move v61 already sends the booker as accepted on a change, but a booking with a Google Meet is changed in place (Move v60) and
Google resets every guest's answer when an event's time changes - its "please answer again" - so the booker came back
needsAction. Move v63 sets the booker back to Attending with a second, quiet save (sendUpdates=none) only when Google reset it.

  Move Booking v62 -> v63   Create Replacement -> Booker Back (Code) -> Booker Back? (IF) -> Set Booker Attending (PATCH, never
                            fails the change) -> Pass On (Create Replacement's answer, unchanged) -> In Place? as before
Builds on the imported download.
"""
import json, os, re, uuid
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
mv = json.load(open(W('imported/move-booking-v62-imported.json')))
N = {n['name']: n for n in mv['nodes']}
cr = N['Create Replacement']; x, y = cr['position']
cn = mv['connections']
assert [[t['node'] for t in (o or [])] for o in cn['Create Replacement']['main']] == [['In Place?'], ['Return Rejection']]

BACK = r"""// Booker Back (v63, Howard 14 Dec): Google resets every guest's answer when an event's date or time changes; the booker of a
// meeting / an event is on it Attending (Book Session v142) - set them back, only when Google reset them
const R = $('Resolve Booking').first().json || {}, ev = $('Create Replacement').first().json || {};
const bk = [].concat(R.booker_emails || []).map(e => String(e || '').trim().toLowerCase()).filter(Boolean);
const at = Array.isArray(ev.attendees) ? ev.attendees : [];
const isBk = a => !!a && bk.indexOf(String(a.email || '').trim().toLowerCase()) !== -1;
const go = !!ev.id && !ev.error && bk.length > 0 && at.some(a => isBk(a) && a.responseStatus !== 'accepted');
return [{ json: { go, id: String(ev.id || ''), body: go ? { attendees: at.map(a => isBk(a) ? Object.assign({}, a, { responseStatus: 'accepted' }) : a) } : {} } }];"""
PASS = "// Pass On (v63): what Create Replacement answered, exactly - every node after it reads as before\nreturn [{ json: $('Create Replacement').first().json }];"

nid = lambda: str(uuid.uuid4())
new = [
    {'parameters': {'jsCode': BACK}, 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': [x + 220, y - 200], 'id': nid(), 'name': 'Booker Back'},
    {'parameters': {'conditions': {'options': {'caseSensitive': True, 'leftValue': '', 'typeValidation': 'strict', 'version': 3},
        'conditions': [{'id': 'bb1', 'leftValue': '={{ $json.go === true }}', 'rightValue': '', 'operator': {'type': 'boolean', 'operation': 'true', 'singleValue': True}}],
        'combinator': 'and'}, 'options': {}}, 'type': 'n8n-nodes-base.if', 'typeVersion': 2.3, 'position': [x + 440, y - 200], 'id': nid(), 'name': 'Booker Back?'},
    {'parameters': {'method': 'PATCH',
        'url': "=https://www.googleapis.com/calendar/v3/calendars/{{ encodeURIComponent('c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com') }}/events/{{ encodeURIComponent($json.id) }}?sendUpdates=none",
        'authentication': 'predefinedCredentialType', 'nodeCredentialType': 'googleCalendarOAuth2Api', 'sendBody': True, 'specifyBody': 'json',
        'jsonBody': '={{ JSON.stringify($json.body) }}', 'options': {}},
     'type': 'n8n-nodes-base.httpRequest', 'typeVersion': 4.2, 'position': [x + 660, y - 300], 'id': nid(), 'name': 'Set Booker Attending',
     'credentials': cr['credentials'], 'onError': 'continueRegularOutput'},
    {'parameters': {'jsCode': PASS}, 'type': 'n8n-nodes-base.code', 'typeVersion': 2, 'position': [x + 880, y - 200], 'id': nid(), 'name': 'Pass On'},
]
for n in new: assert n['name'] not in N
mv['nodes'] += new
link = lambda to: [{'node': to, 'type': 'main', 'index': 0}]
cn['Create Replacement']['main'][0] = link('Booker Back')
cn['Booker Back'] = {'main': [link('Booker Back?')]}
cn['Booker Back?'] = {'main': [link('Set Booker Attending'), link('Pass On')]}
cn['Set Booker Attending'] = {'main': [link('Pass On')]}
cn['Pass On'] = {'main': [link('In Place?')]}
mv['name'] = re.split(r'\s+—\s+v\d+', mv['name'])[0] + ' — v63 (booker stays Attending)'
names = [n['name'] for n in mv['nodes']]; assert len(names) == len(set(names))
json.dump(mv, open(W('move-booking-v63.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote move-booking-v63.json', len(mv['nodes']), 'nodes')
