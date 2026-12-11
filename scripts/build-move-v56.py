#!/usr/bin/env python3
"""Move Booking v56 (11 Dec 2026, PENDING 176) - the #studio-m change post easier to read (Howard, ~17:40): "Was ... / Now ..."
becomes "_Previously: ..._" (italic) / "Now: ...". A change that keeps the time shows the time alone, as before.
And "Changed by: NAME", no "through Jessie." (Howard, ~17:44, on the cancel post; the same here).
And the description again under it - "Booked by: NAME" and the note as the booking has them now (Howard, ~17:48: in case the
note was changed too), as on the new-booking post.
Builds on the imported download of v55. Writes workflows/move-booking-v56.json.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/move-booking-v55-imported.json')))
n = next(x for x in d['nodes'] if x['name'] == 'Studio M Notice'); c = n['parameters']['jsCode']
old = "(was === now ? now : 'Was ' + was + '\\nNow ' + now)"
if c.count(old) != 1: raise SystemExit('anchor %d' % c.count(old))
c = c.replace(old, "(was === now ? now : '_Previously: ' + was + '_\\nNow: ' + now)   /* v56 (Howard): the old time in italics */ + ''")
old2 = "'\\nChanged by ' + who + ' through Jessie.'"
if c.count(old2) != 1: raise SystemExit('anchor2 %d' % c.count(old2))
c = c.replace(old2, "'\\nChanged by: ' + who")
old3 = "  + '\\nChanged by: ' + who;\n"
if c.count(old3) != 1: raise SystemExit('anchor3 %d' % c.count(old3))
c = c.replace(old3, """  + '\\nChanged by: ' + who
  + (function () {   // v56 (Howard): the description as it is now - Booked by and the note - in case the note changed too
      try {
        const g = R.gdesc ? String(R.gdesc).replace(/<br\\s*\\/?>/gi, '\\n') : '';
        const d = g || String(R.description || '');
        const by = ((d.split('\\n')[0].match(/Booked by:\\s*([^|\\n]+)/) || [])[1] || '').trim();
        const nt = (g ? (g.match(/^[^\\n]*\\n\\s*\\n([\\s\\S]*)$/) || [])[1] : (d.match(/\\n\\s*\\n\\s*Notes?:\\s*([\\s\\S]*)$/i) || [])[1]) || '';
        return (by ? '\\n\\nBooked by: ' + by : '') + (nt.trim() ? '\\n\\n' + nt.trim() : '');
      } catch (e) { return ''; }
    })();
""")
n['parameters']['jsCode'] = c
d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v56 (Studio M post: Previously / Now)'
json.dump(d, open(W('move-booking-v56.json'), 'w'), indent=2, ensure_ascii=False)
print('wrote move-booking-v56.json', len(d['nodes']), 'nodes')
