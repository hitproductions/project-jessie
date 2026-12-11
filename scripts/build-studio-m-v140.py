#!/usr/bin/env python3
"""Studio M round, part 2 (PENDING 176, 11 Dec 2026) - Book Session v140, Move v54, Slack Interactions v106, main v308,
Reminders v14.

Found in the live test (11 Dec ~15:58): #studio-m's Calendar Bot ran "Booked by" and the note together on one line. The
zap turns the description from HTML into Slack text, so plain line breaks become spaces (every hand-made post in the
channel is flattened the same way); the one post that kept its lines (30 Oct) carried HTML line breaks. So:
  1. a Studio M booking's description uses <br> for its line breaks. Google Calendar shows them as line breaks;
     __jd (every reader, since the Studio M round) already turns <br> back into a line break, so nothing else changes
  2. (Howard, 11 Dec) a Studio M booking's title starts "STUDIO M - " (the channel's own titles do), added once - never
     twice on a change

  3. (Howard, 11 Dec ~16:05: "when changing the booking, the notes disappeared") the Change form opened with an empty Note -
     the Change button never carried the note. Move kept it (an empty box sends nothing), but the form read as if it was gone.
     Now every Change button carries the booking's note when it fits Slack's 2,000-character value (bkValue: SI, Reminders,
     main), the form opens with it filled in, only an edited note is sent, and a note cleared on the form is taken off
     (NotesCleared -> Move v54; Move v53 ignores the flag and keeps the note, so the import order cannot lose one)

Builds on the imported downloads (v139 / v53 / v105 / v307 / v13). Writes workflows/book-session-v140.json,
workflows/move-booking-v54.json, workflows/slack-interactions-v106.json, workflows/project-jessie-v308.json, workflows/reminders-v14.json.
"""
import json, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)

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

PREFIX_NOTE = ("// PENDING 176 (Howard, 11 Dec): a Studio M booking's title starts \"STUDIO M - \", like the channel's own - once,\n"
               "// whatever case it was typed in (\"Studio M - …\" is left as it is)\n")

# ---------------------------------------------------------------- Book Session v140
d = json.load(open(W('imported/book-session-v139-imported.json')))
cc = node(d, 'Check Conflicts')
cc['parameters']['jsCode'] = sub(cc['parameters']['jsCode'],
    "  if (String(REQ.session_type || '').trim() && _p.length >= 2) { _p[0] = _p[0].trim().toUpperCase(); finalSummary = _p.join(' / '); }\n}\n",
    "  if (String(REQ.session_type || '').trim() && _p.length >= 2) { _p[0] = _p[0].trim().toUpperCase(); finalSummary = _p.join(' / '); }\n}\n"
    + PREFIX_NOTE +
    "if (String(REQ.rooms || '').split(/,|\\band\\b|&|\\+/i).some(r => r.trim().toLowerCase() === 'studio m') && finalSummary.trim()\n"
    "    && !/^\\s*studio\\s*m\\b/i.test(finalSummary)) finalSummary = 'STUDIO M - ' + finalSummary.trim();\n",
    'Check Conflicts')
me = node(d, 'Studio M Event')
me['parameters']['jsCode'] = sub(me['parameters']['jsCode'],
    "const body = { summary: CC.final_summary, description: hide ? 'Booked by: ' + by + (note ? '\\n\\n' + note : '') : legacy,",
    "// v140: line breaks as <br> - #studio-m's Calendar Bot reads the description as HTML and runs plain line breaks together;\n"
    "// Google Calendar shows <br> as a line break, and __jd turns it back for every reader\n"
    "const _br = x => String(x).replace(/\\r?\\n/g, '<br>');\n"
    "const body = { summary: CC.final_summary, description: hide ? 'Booked by: ' + by + (note ? '<br><br>' + _br(note) : '') : legacy,",
    'Studio M Event')
retitle(d, 140, 'Studio M line breaks + title'); save(d, 'book-session-v140.json')

# ---------------------------------------------------------------- Move v54
d = json.load(open(W('imported/move-booking-v53-imported.json')))
rb = node(d, 'Resolve Booking'); c = rb['parameters']['jsCode']
c = sub(c, "      return { studio_m: true, gdesc: 'Booked by: ' + by + (nt ? '\\n\\n' + nt : ''), gprops:",
        "      // v54: <br> line breaks (the channel bot runs plain ones together); the title starts \"STUDIO M - \" (below)\n"
        "      return { studio_m: true, gdesc: 'Booked by: ' + by + (nt ? '<br><br>' + nt.replace(/\\r?\\n/g, '<br>') : ''), gprops:",
        'Resolve Booking gdesc')
c = sub(c, "const __wasM = (ev.attendees || []).some(",
        PREFIX_NOTE +
        "if (__g.studio_m && String(__title || '').trim() && __title !== '(no title)' && !/^\\s*studio\\s*m\\b/i.test(__title)) __title = 'STUDIO M - ' + String(__title).trim();\n"
        "const __wasM = (ev.attendees || []).some(",
        'Resolve Booking title')
c = sub(c, "    if ('Notes' in nd) _notes = String(nd.Notes || '').trim() || _notes;",
        "    // v54 (11 Dec): a note cleared on the Change form (Slack Interactions v106 sends NotesCleared) is taken off; an empty Notes\n"
        "    // alone still keeps the note\n"
        "    if ('Notes' in nd) _notes = String(nd.Notes || '').trim() || (nd.NotesCleared ? '' : _notes);",
        'Resolve Booking notes')
rb['parameters']['jsCode'] = c
retitle(d, 54, 'Studio M line breaks + title, notes'); save(d, 'move-booking-v54.json')

# ---------------------------------------------------------------- the Change button carries the note
BK_SI = "function bkValue(b) { return JSON.stringify({ id: b.id, d: b.d, s: b.s || '', e: b.e || '', r: b.r || '', t: String(b.t || '').slice(0, 150), st: b.st || '' }); }"
BK_SI_NEW = ("function bkValue(b) { const v = { id: b.id, d: b.d, s: b.s || '', e: b.e || '', r: b.r || '', t: String(b.t || '').slice(0, 150), st: b.st || '' };\n"
             "  // v106 (11 Dec): the booking's note, for the Change form - only when the whole value fits Slack's 2,000 characters\n"
             "  const nt = String(b.nt || '').trim(); if (nt) { const w = JSON.stringify(Object.assign({}, v, { nt })); if (w.length <= 1950) return w; }\n"
             "  return JSON.stringify(v); }")
def patch_bk(d, old, new, where):
    k = 0
    for n in d['nodes']:
        c = n.get('parameters', {}).get('jsCode') or ''
        if old in c:
            if c.count(old) != 1: raise SystemExit('bkValue twice in ' + n['name'])
            n['parameters']['jsCode'] = c.replace(old, new); k += 1
    print(where, 'bkValue patched in', k, 'nodes'); return k

# ---------------------------------------------------------------- Slack Interactions v106
d = json.load(open(W('imported/slack-interactions-v105-imported.json')))
assert patch_bk(d, BK_SI, BK_SI_NEW, 'SI') == 14
NOTES_OLD = "  const notes = inp('det_notes', 'Note', txt('det_notes_in', '', { multiline: true }), true);"
NOTES_NEW = ("  // v106 (11 Dec): the Note starts with the booking's note (what was typed, when the form comes back) - an empty box read as\n"
             "  // \"the note is gone\"\n"
             "  const _ntv = String((vals && vals.notes != null) ? vals.notes : (b.nt || '')).trim();\n"
             "  const _ntE = { type: 'plain_text_input', action_id: 'det_notes_in', multiline: true, placeholder: pt('\\u2800') }; if (_ntv && _ntv.length <= 2900) _ntE.initial_value = _ntv;\n"
             "  const notes = inp('det_notes', 'Note', _ntE, true);")
PM_OLD = "    private_metadata: JSON.stringify(meta), blocks };"
PM_NEW = ("    private_metadata: (function () { let s = JSON.stringify(meta);   // v106: the note leaves the metadata first when it is too long\n"
          "      if (s.length > 2900 && meta && meta.b && meta.b.nt) { const m2 = Object.assign({}, meta, { b: Object.assign({}, meta.b) }); delete m2.b.nt; s = JSON.stringify(m2); }\n"
          "      return s; })(), blocks };")
k = 0
for n in d['nodes']:
    c = n.get('parameters', {}).get('jsCode') or ''
    if 'function detBlocks' in c:
        c = sub(c, NOTES_OLD, NOTES_NEW, n['name'] + ' notes'); c = sub(c, PM_OLD, PM_NEW, n['name'] + ' metadata')
        n['parameters']['jsCode'] = c; k += 1
assert k == 6, k
rc = node(d, 'Read Change')
rc['parameters']['jsCode'] = sub(rc['parameters']['jsCode'],
    "const extra = Object.assign({}, stChanged ? { SType: d.st } : {}, d && d.notes ? { Notes: d.notes.replace(/\\|/g, '/') } : {});",
    "// v106 (11 Dec): the form starts with the booking's note - only an edited note travels; a note cleared on the form is taken\n"
    "// off (Move v54), and only when the form showed it (the note was in the metadata and the Note box was on the form)\n"
    "const _ntWas = String(b.nt || '').trim(), _ntShown = typeof b.nt === 'string' && !!_ntWas && !!v.det_notes;\n"
    "const _ntEx = !d ? {} : (d.notes && d.notes !== _ntWas) ? { Notes: d.notes.replace(/\\|/g, '/') } : (!d.notes && _ntShown) ? { Notes: '', NotesCleared: 1 } : {};\n"
    "const extra = Object.assign({}, stChanged ? { SType: d.st } : {}, _ntEx);",
    'Read Change extra')
# v106: a Van Recording needs no engineer on Change either (v105 made it optional on Book a room) - Read Change asked "Pick the
# engineer" / "Pick an engineer or an arranger" of a van booked without one
rc['parameters']['jsCode'] = sub(rc['parameters']['jsCode'],
    "  if (KD === 'studio' || KD === 'loc' || KD === 'atmos') {   // v25: + Atmos",
    "  if ((KD === 'studio' || KD === 'loc' || KD === 'atmos') && !/^van recording$/i.test(String(d.st || b.st || '').trim())) {   // v25: + Atmos; v106: not a van",
    'Read Change van')
k = 0
for n in d['nodes']:
    c = n.get('parameters', {}).get('jsCode') or ''
    if 'function detBlocks' in c:
        n['parameters']['jsCode'] = sub(c, "engIn(R.either)", "engIn(R.either || /^van recording$/i.test(T))   /* v106: a van's engineer optional */", n['name'] + ' van engIn'); k += 1
assert k == 6
# v106: the "STUDIO M - " Book Session v140 / Move v54 put on a Studio M title is not part of the project on the Change form; the
# same title without it is no change (Move v54 puts it back while the booking is in Studio M)
PT_OLD = "  return { kind: 'studio', project: segs[0], client: segs.length >= 3 ? segs.slice(1, -1).join(' / ') : '', ei: ini[0] || '', ai: ini[1] || '' };"
PT_NEW = ("  return { kind: 'studio', project: segs[0].replace(/^\\s*studio\\s*m\\s+-\\s+/i, ''),   /* v106: not the Studio M prefix */\n"
          "    client: segs.length >= 3 ? segs.slice(1, -1).join(' / ') : '', ei: ini[0] || '', ai: ini[1] || '' };")
k = 0
for n in d['nodes']:
    c = n.get('parameters', {}).get('jsCode') or ''
    if 'function parseTitle' in c: n['parameters']['jsCode'] = sub(c, PT_OLD, PT_NEW, n['name'] + ' parseTitle'); k += 1
assert k == 6
rc['parameters']['jsCode'] = sub(rc['parameters']['jsCode'], "const newTitle = detTitle(b, data, d || {},", "let newTitle = detTitle(b, data, d || {},", 'Read Change newTitle')
rc['parameters']['jsCode'] = sub(rc['parameters']['jsCode'], "const _n = x => (x && x !== 'none') ? x : '';\nconst teamChanged",
    "// v106: the same title without \"STUDIO M - \" is no change\n"
    "if (/^\\s*studio\\s*m\\s+-\\s+/i.test(String(b.t || '')) && newTitle && String(b.t).replace(/^\\s*studio\\s*m\\s+-\\s+/i, '') === newTitle) newTitle = b.t;\n"
    "const _n = x => (x && x !== 'none') ? x : '';\nconst teamChanged", 'Read Change title compare')
retitle(d, 106, 'Change keeps the note'); save(d, 'slack-interactions-v106.json')

# ---------------------------------------------------------------- Reminders v14
d = json.load(open(W('imported/reminders-v13-imported.json')))
assert patch_bk(d, BK_SI, BK_SI_NEW, 'Reminders') == 1
retitle(d, 14, 'Change keeps the note'); save(d, 'reminders-v14.json')

# ---------------------------------------------------------------- main v308
d = json.load(open(W('imported/project-jessie-v307-imported.json')))
BK_MAIN = ("function bkValue(b, n) { const v = { id: b.id, d: b.d, s: b.s || '', e: b.e || '', r: b.r || '', t: String(b.t || '').slice(0, 150), st: b.st || '' };   // v274: st\n"
           "  if (n && Object.keys(n).length) v.n = n; return JSON.stringify(v); }")
BK_MAIN_NEW = ("function bkValue(b, n) { const v = { id: b.id, d: b.d, s: b.s || '', e: b.e || '', r: b.r || '', t: String(b.t || '').slice(0, 150), st: b.st || '' };   // v274: st\n"
               "  if (n && Object.keys(n).length) v.n = n;\n"
               "  // v308 (11 Dec): the booking's note, for the Change form - only when the whole value fits Slack's 2,000 characters\n"
               "  const nt = String(b.nt || '').trim(); if (nt) { const w = JSON.stringify(Object.assign({}, v, { nt })); if (w.length <= 1950) return w; }\n"
               "  return JSON.stringify(v); }")
assert patch_bk(d, BK_MAIN, BK_MAIN_NEW, 'main') == 2
retitle(d, 308, 'Change keeps the note'); save(d, 'project-jessie-v308.json')
