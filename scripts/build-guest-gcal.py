#!/usr/bin/env python3
"""The guests' messages get "View booking in GCal" (Howard, 14 Dec, from a guest's message: "the View in Gcal is not showing
here ... it should show there above Go to Google Meet"); no meet.google.com preview box under Jessie's messages.

  Slack Interactions v111 -> v112   Booked Notices: each guest's "invited you to a meeting" gets
                                    "🗓️ View booking in <link|GCal>" above "📞 Go to Google Meet" - the link opens the guest's
                                    OWN copy of the event (eid = event id + their email), so it still works once access to KDC
                                    Bookings closes; Send Booked Notices / Send Series Notices / DM Series / Post List / Send
                                    Change Notices post with unfurl_links / unfurl_media false
  Move Booking v61 -> v62           Build Recipients: the guests told of a change and the guests invited on Change get the same
                                    line, their own copy; Send DMs without link previews
Builds on the imported downloads.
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


def no_unfurl(d, name, field):
    p = node(d, name)['parameters']
    old = 'blocks: $json.blocks }) }}'
    if p['jsonBody'].count(old) != 1: raise SystemExit(name + ': jsonBody anchor')
    p['jsonBody'] = p['jsonBody'].replace(old, 'blocks: $json.blocks, unfurl_links: false, unfurl_media: false }) }}')
    if field not in p['jsonBody']: raise SystemExit(name + ': channel field')


# the guest's own copy of the event: Google's eid is base64(event id + " " + calendar id); a guest's calendar id is their email
EID = ("const __eid = (id, em) => { try { return id && /@/.test(String(em || '')) ? 'https://www.google.com/calendar/event?eid=' + Buffer.from(String(id) + ' ' + String(em).trim().toLowerCase())"
       ".toString('base64').replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '') : ''; } catch (e) { return ''; } };\n")

# ---------------------------------------------------------------- Slack Interactions v112
si = json.load(open(W('imported/slack-interactions-v111-imported.json')))
sub(si, 'Booked Notices', "return __n1.concat(notices(_ids(R.guestIds).filter(id => !__told.has(id)).map(id => ({ id, line: 'invited you to ' + __what, name: whoIs(data, id), after: __rsvp(bk && bk.id ? [bk.id] : [], __emailOf(data, id, R.guests), id) })),\n  me, whoIs(data, me) || 'Someone', body, null));",
    "// v112 (Howard, 14 Dec): \"View booking in GCal\" above the Meet line - each guest's OWN copy of the event (works without access\n"
    "// to KDC Bookings), so one message per guest\n" + EID +
    "const __gBody = em => { const L = bk && bk.id ? __eid(bk.id, em) : ''; if (!L) return body; const g = '🗓️ View booking in <' + L + '|GCal>', m = body.match(/\\n\\n(📞 [^\\n]*)$/);\n"
    "  return m ? body.slice(0, body.length - m[0].length) + '\\n\\n' + g + '\\n' + m[1] : body + '\\n\\n' + g; };\n"
    "return __n1.concat(...[...new Set(_ids(R.guestIds))].filter(id => !__told.has(id)).map(id => { const em = __emailOf(data, id, R.guests);\n"
    "  return notices([{ id, line: 'invited you to ' + __what, name: whoIs(data, id), after: __rsvp(bk && bk.id ? [bk.id] : [], em, id) }], me, whoIs(data, me) || 'Someone', __gBody(em), null); }));")
for nm, f in [('Send Booked Notices', 'channel'), ('Send Series Notices', 'channel'), ('Send Change Notices', 'channel')]:
    no_unfurl(si, nm, f)
for nm in ['DM Series', 'Post List']:
    p = node(si, nm)['parameters']; b = p['jsonBody']
    m = re.search(r'blocks: (\$json\.blocks|[^,}]+?) \}\) \}\}$', b)
    if not m: raise SystemExit(nm + ': ' + b[-160:])
    p['jsonBody'] = b[:m.end(1)] + ', unfurl_links: false, unfurl_media: false }) }}'
retitle(si, 'v112 (GCal link for guests)')
save(si, 'slack-interactions-v112.json')

# ---------------------------------------------------------------- Move Booking v62
mv = json.load(open(W('imported/move-booking-v61-imported.json')))
sub(mv, 'Build Recipients', "const _rsvp = (id, email) => {",
    "// v62 (Howard, 14 Dec): \"View booking in GCal\" above the Meet line - the guest's own copy of the event\n" + EID +
    "const _links = (g, meet) => { const L = __eid(_nid, g && g.email); return (L ? '\\n\\n🗓️ View booking in <' + L + '|GCal>' : '') + (meet && _ml ? (L ? '\\n' : '\\n\\n') + '📞 Go to <' + _ml + '|Google Meet>' : ''); };\n"
    "const _rsvp = (id, email) => {")
sub(mv, 'Build Recipients', "text: (card(body) + (_ml ? '\\n\\n📞 Go to <' + _ml + '|Google Meet>' : '')).slice(0, 2900)",
    "text: (card(body) + _links(g, true)).slice(0, 2900)")
sub(mv, 'Build Recipients', "text: (card(body) + (_ml && rsvp ? '\\n\\n📞 Go to <' + _ml + '|Google Meet>' : '')).slice(0, 2900)",
    "text: (card(body) + (rsvp ? _links(g, true) : '')).slice(0, 2900)")
no_unfurl(mv, 'Send DMs', 'channel')
retitle(mv, 'v62 (GCal link for guests)')
save(mv, 'move-booking-v62.json')
