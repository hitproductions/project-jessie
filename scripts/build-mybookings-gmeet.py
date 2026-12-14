#!/usr/bin/env python3
"""My bookings: the Meet on the date line - "Thu, Dec 17 · 10:00 AM – 1:00 PM · Likha • 📞 GMeet" - and no GCal link (Howard, 14 Dec:
"changed my mind. don't show the GCal link ... we could just add it to the same line ... right after Likha"; asked: Google Meet only,
on the date line, "📞 GMeet"). Replaces SI v113 / main v310's small "🔗 GCal • Google Meet" line.

  Slack Interactions v113 -> v114   Render My Bookings (the My bookings button)
  main v310 -> v311                 Mine Reply (typed "my bookings"); Send Mine keeps no link previews

Nothing is drawn for a booking without a Meet. No extra block any more (the bkn_ line is gone), so a row is 2 blocks (3 invited):
the typed list is 20 a message again; the button's list keeps v113's 50-block cap (20 invited rows no longer pass 50).
Builds on the imported downloads.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)

# the helpers v113 / v310 put at the top of the node, read from the build that wrote them
src = open(os.path.join(ROOT, 'scripts', 'build-mybookings-links.py'), encoding='utf-8').read()
OLD_HELPERS = re.search(r'HELPERS = r"""(.*?)"""', src, re.S).group(1)
NEW_HELPERS = r"""// SI v114 / main v311 (Howard, 14 Dec): the Meet on the date line - "… · Likha • 📞 GMeet"; no GCal link
function __gm(b) { return /^https:\/\/meet\.google\.com\/[A-Za-z0-9_-]+(?:\?[^\s|<>]*)?$/.test(String(b.ml || '')) ? ' • 📞 <' + b.ml + '|GMeet>' : ''; }
"""


def build(src_f, dst, node, label, edits):
    d = json.load(open(W(src_f)))
    n = next(x for x in d['nodes'] if x['name'] == node)
    c = n['parameters']['jsCode']
    for old, new, k in [(OLD_HELPERS, NEW_HELPERS, 1)] + edits:
        if c.count(old) != k: raise SystemExit('%s: anchor found %d times (want %d): %s' % (node, c.count(old), k, old[:140]))
        c = c.replace(old, new)
    assert '__links' not in c and '__gl(' not in c and '__b64u' not in c, node
    n['parameters']['jsCode'] = c
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label
    names = [x['name'] for x in d['nodes']]; assert len(names) == len(set(names))
    json.dump(d, open(W(dst), 'w'), indent=2, ensure_ascii=False)
    print('wrote', dst)


SI_OLD = """  // v113: "🔗 GCal • Google Meet" small under the details (block bkn_<id>: cancel / change take it off with the booking). Slack allows
  // 50 blocks a message - 6 go to the header and the buttons below; when the rows would not fit with that line, the links go in the
  // text instead, so no booking is left out (and 20 invited rows no longer go past 50, as in v110-v112)
  const _rowN = (x, sm) => 1 + (sm && __links(x.b) ? 1 : 0) + (x.inv ? 2 : 1);
  const _fit = sm => { let n = 0, k = 0; for (const x of rows.slice(0, 20)) { if (n + _rowN(x, sm) > 44) break; n += _rowN(x, sm); k++; } return k; };
  const _small = _fit(true) === Math.min(rows.length, 20), _show = _small ? Math.min(rows.length, 20) : _fit(false);
  for (const x of rows.slice(0, _show)) { const lk = __links(x.b);
    blocks.push({ type: 'section', block_id: 'bk_' + x.b.id, text: md('*' + x.b.t + '*\\n' + whenLine(x.b) + noteRow(x.b.nt) + (x.note ? '\\n_' + x.note + '_' : '') + (!_small && lk ? '\\n' + lk : '')) },
      ...(_small && lk ? [{ type: 'context', block_id: 'bkn_' + x.b.id, elements: [md(lk)] }] : []), ...(x.inv ? __rsvpRow(x) : [bkButtons(x.b)])); }
"""
SI_NEW = """  // v114: the Meet on the date line (" • 📞 GMeet"), no GCal link, no extra line. Slack allows 50 blocks a message - 6 go to the header
  // and the buttons below, so rows stop at 44 blocks (v113: 20 invited rows no longer go past 50, as in v110-v112)
  let _nb = 0, _show = 0; for (const x of rows.slice(0, 20)) { const k = x.inv ? 3 : 2; if (_nb + k > 44) break; _nb += k; _show++; }
  for (const x of rows.slice(0, _show)) blocks.push({ type: 'section', block_id: 'bk_' + x.b.id, text: md('*' + x.b.t + '*\\n' + whenLine(x.b) + __gm(x.b) + noteRow(x.b.nt) + (x.note ? '\\n_' + x.note + '_' : '')) },
      ...(x.inv ? __rsvpRow(x) : [bkButtons(x.b)]));
"""
build('imported/slack-interactions-v113-imported.json', 'slack-interactions-v114.json', 'Render My Bookings', 'v114 (GMeet on the date line)', [
    ("rows.push({ b: Object.assign(evBooking(e), { gl: __gl(e, _myEm) }), ", "rows.push({ b: evBooking(e), ", 2),
    (SI_OLD, SI_NEW, 1),
])

build('imported/project-jessie-v310-imported.json', 'project-jessie-v311.json', 'Mine Reply', 'v311 (GMeet on the date line)', [
    ("    _b.gl = __gl(e, _myEm);   // v310: the GCal link\n", "", 1),
    ("  // v310: \"🔗 GCal • Google Meet\" small under the details (block bkn_<id>: cancel / change take it off with the booking) - a row is 3\n"
     "  // blocks (4 invited), so about 15 a message\n",
     "  // v311: the Meet on the date line (\" • 📞 GMeet\"), no GCal link, no extra line - a row is 2 blocks (3 invited) again\n", 1),
    ("'*' + b.t + '*\\n' + whenLine(b) + noteRow(b.nt)", "'*' + b.t + '*\\n' + whenLine(b) + __gm(b) + noteRow(b.nt)", 1),
    ("      .concat(__links(b) ? [{ type: 'context', block_id: 'bkn_' + b.id, elements: [md(__links(b))] }] : [], b.inv ? __rsvpRow(b) : [bkButtons(b)]);",
     "      .concat(b.inv ? __rsvpRow(b) : [bkButtons(b)]);", 1),
])
