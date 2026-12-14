#!/usr/bin/env python3
"""My bookings: the booking's links, small, under its details - "🔗 GCal • Google Meet" (Howard, 14 Dec: "i think the GCal and Google
Meet links should also show in My bookings! But i think they should be smaller ... at the bottom with smaller text and just the
hyperlinks"). Replaces the "📞 Go to Google Meet" line in the text (SI v110, main v309).

  Slack Interactions v112 -> v113   Render My Bookings (the My bookings button, Previous / Next 7 days)
  main v309 -> v310                 Mine Reply (typed "my bookings"); Send Mine without link previews

The line is a context block `bkn_<id>` - the block id every row-editing node already treats as the booking's own small line
(After Cancel and Fix Message take it off with the booking, Restore Message / Restore Asked put it back), so nothing else changes.
GCal = your own copy when you are on the guest list (works without access to KDC Bookings), else the booking's link (htmlLink, as
the Booked card). Slack allows 50 blocks a message: the button's list puts the links in the text when a busy week would not fit
with the extra line (no booking left out); the typed list already splits over messages.
Builds on the imported downloads.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)

HELPERS = r"""// SI v113 / main v310 (Howard, 14 Dec): a booking's links, small, under its details - "🔗 GCal • Google Meet"
function __b64u(s) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; let o = '';
  for (let i = 0; i < s.length; i += 3) { const n = (s.charCodeAt(i) << 16) | ((s.charCodeAt(i + 1) || 0) << 8) | (s.charCodeAt(i + 2) || 0);
    o += A[n >> 18 & 63] + A[n >> 12 & 63] + (i + 1 < s.length ? A[n >> 6 & 63] : '') + (i + 2 < s.length ? A[n & 63] : ''); } return o; }
// your own copy when you are on the guest list (works without access to KDC Bookings), else the booking's own link
function __gl(e, myEm) { try { if (!e || !e.id) return '';
  const me = (e.attendees || []).find(a => a && !a.resource && !a.organizer && (myEm || []).indexOf(String(a.email || '').trim().toLowerCase()) !== -1);
  if (me) return 'https://www.google.com/calendar/event?eid=' + __b64u(String(e.id) + ' ' + String(me.email).trim().toLowerCase());
  if (/^https:\/\/www\.google\.com\/calendar\/event\?eid=[A-Za-z0-9_-]+(?:&[^\s|<>]*)?$/.test(String(e.htmlLink || ''))) return String(e.htmlLink);
  return 'https://www.google.com/calendar/event?eid=' + __b64u(String(e.id) + ' c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com'); } catch (x) { return ''; } }
function __links(b) { const p = [];
  if (/^https:\/\/www\.google\.com\/calendar\/event\?eid=[A-Za-z0-9_-]+(?:&[^\s|<>]*)?$/.test(String(b.gl || ''))) p.push('<' + b.gl + '|GCal>');
  if (/^https:\/\/meet\.google\.com\/[A-Za-z0-9_-]+(?:\?[^\s|<>]*)?$/.test(String(b.ml || ''))) p.push('<' + b.ml + '|Google Meet>');
  return p.length ? '🔗 ' + p.join(' • ') : ''; }
"""


def build(src, dst, node, label, edits, extra=None):
    d = json.load(open(W(src)))
    n = next(x for x in d['nodes'] if x['name'] == node)
    c = HELPERS + n['parameters']['jsCode']
    for old, new, k in edits:
        if c.count(old) != k: raise SystemExit('%s: anchor found %d times (want %d): %s' % (node, c.count(old), k, old[:140]))
        c = c.replace(old, new)
    n['parameters']['jsCode'] = c
    if extra: extra(d)
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label
    names = [x['name'] for x in d['nodes']]; assert len(names) == len(set(names))
    json.dump(d, open(W(dst), 'w'), indent=2, ensure_ascii=False)
    print('wrote', dst)


# ---- Slack Interactions v113: Render My Bookings
SI_ROWS_OLD = """  for (const x of rows.slice(0, 20)) blocks.push({ type: 'section', block_id: 'bk_' + x.b.id, text: md('*' + x.b.t + '*\\n' + whenLine(x.b) + noteRow(x.b.nt) + (x.note ? '\\n_' + x.note + '_' : '') + (/^https:\\/\\/meet\\.google\\.com\\/[A-Za-z0-9_-]+(?:\\?[^\\s|<>]*)?$/.test(String(x.b.ml || '')) ? '\\n📞 Go to <' + x.b.ml + '|Google Meet>' : '')) }, ...(x.inv ? __rsvpRow(x) : [bkButtons(x.b)]));
  if (rows.length > 20) blocks.push({ type: 'context', elements: [md('Showing the first 20 of ' + rows.length + '.')] });
"""
SI_ROWS_NEW = """  // v113: "🔗 GCal • Google Meet" small under the details (block bkn_<id>: cancel / change take it off with the booking). Slack allows
  // 50 blocks a message - 6 go to the header and the buttons below; when the rows would not fit with that line, the links go in the
  // text instead, so no booking is left out (and 20 invited rows no longer go past 50, as in v110-v112)
  const _rowN = (x, sm) => 1 + (sm && __links(x.b) ? 1 : 0) + (x.inv ? 2 : 1);
  const _fit = sm => { let n = 0, k = 0; for (const x of rows.slice(0, 20)) { if (n + _rowN(x, sm) > 44) break; n += _rowN(x, sm); k++; } return k; };
  const _small = _fit(true) === Math.min(rows.length, 20), _show = _small ? Math.min(rows.length, 20) : _fit(false);
  for (const x of rows.slice(0, _show)) { const lk = __links(x.b);
    blocks.push({ type: 'section', block_id: 'bk_' + x.b.id, text: md('*' + x.b.t + '*\\n' + whenLine(x.b) + noteRow(x.b.nt) + (x.note ? '\\n_' + x.note + '_' : '') + (!_small && lk ? '\\n' + lk : '')) },
      ...(_small && lk ? [{ type: 'context', block_id: 'bkn_' + x.b.id, elements: [md(lk)] }] : []), ...(x.inv ? __rsvpRow(x) : [bkButtons(x.b)])); }
  if (rows.length > _show) blocks.push({ type: 'context', elements: [md('Showing the first ' + _show + ' of ' + rows.length + '.')] });
"""
build('imported/slack-interactions-v112-imported.json', 'slack-interactions-v113.json', 'Render My Bookings', 'v113 (links in My bookings)', [
    ("rows.push({ b: evBooking(e), ", "rows.push({ b: Object.assign(evBooking(e), { gl: __gl(e, _myEm) }), ", 2),
    (SI_ROWS_OLD, SI_ROWS_NEW, 1),
])


# ---- main v310: Mine Reply, Send Mine
def no_unfurl(d):
    s = next(x for x in d['nodes'] if x['name'] == 'Send Mine')
    old = "={{ JSON.stringify({ channel: $json.channel, text: $json.text, blocks: $json.blocks }) }}"
    assert s['parameters']['jsonBody'] == old, s['parameters']['jsonBody']
    s['parameters']['jsonBody'] = "={{ JSON.stringify({ channel: $json.channel, text: $json.text, blocks: $json.blocks, unfurl_links: false, unfurl_media: false }) }}"


build('imported/project-jessie-v309-imported.json', 'project-jessie-v310.json', 'Mine Reply', 'v310 (links in my bookings)', [
    ("    const _b = evBooking(e);\n", "    const _b = evBooking(e);\n    _b.gl = __gl(e, _myEm);   // v310: the GCal link\n", 1),
    ("  const _ml = b => /^https:\\/\\/meet\\.google\\.com\\/[A-Za-z0-9_-]+(?:\\?[^\\s|<>]*)?$/.test(String(b.ml || '')) ? '\\n📞 Go to <' + b.ml + '|Google Meet>' : '';\n"
     "  // v303: 20 bookings a message, at most 100 in all; v309: also before Slack's 50 blocks (an invited row is 3)\n",
     "  // v303: 20 bookings a message, at most 100 in all; v309: also before Slack's 50 blocks (an invited row is 3);\n"
     "  // v310: \"🔗 GCal • Google Meet\" small under the details (block bkn_<id>: cancel / change take it off with the booking) - a row is 3\n"
     "  // blocks (4 invited), so about 15 a message\n", 1),
    (" + (b.inv ? '\\n_You’re invited_' : '') + _ml(b)) }]\n      .concat(b.inv ? __rsvpRow(b) : [bkButtons(b)]);",
     " + (b.inv ? '\\n_You’re invited_' : '')) }]\n      .concat(__links(b) ? [{ type: 'context', block_id: 'bkn_' + b.id, elements: [md(__links(b))] }] : [], b.inv ? __rsvpRow(b) : [bkButtons(b)]);", 1),
], extra=no_unfurl)
