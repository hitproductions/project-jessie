#!/usr/bin/env python3
"""Slack Interactions v120 (Howard, 23 Dec, launch day): an M booth repeats for one month at most (PENDING 179).
  - Step 1, "What's it for?" = M booth: "How many times" lists only the numbers that fit in a month from the first date, and
    "Or until" is a dropdown of the dates in that month (Slack's date picker has no latest date). Both follow the first date, the
    days ticked and the booking type; a pick that no longer fits is cleared and the line under Repeats says why.
  - Find rooms refuses a longer one with the same line (Read Step 1), whatever the form showed.
Every other booking type: six months, the date picker, as v119. Built on the imported v119 (live 18 Dec ~17:10).
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)
d = json.load(open(W('imported/slack-interactions-v119-imported.json')))


def node(name): return next(x for x in d['nodes'] if x['name'] == name)


def rep(name, old, new, n=1):
    x = node(name); c = x['parameters']['jsCode']
    if c.count(old) != n: raise SystemExit('%s: anchor found %d times, wanted %d: %r' % (name, c.count(old), n, old[:80]))
    x['parameters']['jsCode'] = c.replace(old, new)


LIMIT = r"""// v120 (Howard, 23 Dec): an M booth repeats for one month at most, from the first date (31 Jan -> 28 Feb); others six months
function repLimit(date) { const [y, m, dd] = String(date).split('-').map(Number), last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(dd, last))).toISOString().slice(0, 10); }
function repMonth(date) { return 'M booths can repeat for up to one month – until ' + repList([repLimit(date)]) + '.'; }
"""
for nm in ('Build Step 1', 'Read Step 1', 'Note Toggle'):
    rep(nm, "function repTooMany(n) { return 'That runs", LIMIT + "function repTooMany(n, booth, date) { return booth ? repMonth(date) + ' Pick an earlier end date or fewer times.' : 'That runs")
    rep(nm, "function repTooLong(ds) { if (!ds || !ds.length) return false; const l",
        "function repTooLong(ds, booth) { if (!ds || !ds.length) return false; if (booth) return ds[ds.length - 1] > repLimit(ds[0]); const l")
    rep(nm, "function repNote(date, freq, days, count, until) {", "function repNote(date, freq, days, count, until, booth) {")
    rep(nm, "return 'Pick the first date. Up to 6 months.';", "return 'Pick the first date. Up to ' + (booth ? 'one month.' : '6 months.');")
    rep(nm, "return 'Pick *How many times* or an end date. Up to 6 months.';", "return 'Pick *How many times* or an end date. ' + (booth ? repMonth(date) : 'Up to 6 months.');")
    rep(nm, "if (repTooLong(ds)) return '⚠️ ' + repTooMany(ds.length);", "if (repTooLong(ds, booth)) return '⚠️ ' + repTooMany(ds.length, booth, date);")

for nm in ('Build Step 1', 'Note Toggle'):
    rep(nm, "function repBlocks(date, rep) {", "function repBlocks(date, rep, booth) {")
    rep(nm, "const counts = []; for (let i = 2; i <= 60; i++)",
        "const _d0 = /^\\d{4}-\\d{2}-\\d{2}$/.test(String(date || '')) ? String(date) : ''; booth = !!booth && !!_d0;   // v120\n"
        "  const _dk = [].concat(rep.days || []).filter(k => K.indexOf(k) !== -1);\n"
        "  const _max = booth ? Math.max(2, repSeries(_d0, rep.f || 'weekly', _dk.length || (rep.f && rep.f !== 'weekly') ? _dk : [K[wd]], 0, repLimit(_d0)).length) : 60;\n"
        "  const counts = []; for (let i = 2; i <= _max; i++)")
    rep(nm, "placeholder: pt('Select a date') }, u0 ? { initial_date: u0 } : {});",
        "placeholder: pt('Select a date') }, u0 ? { initial_date: u0 } : {});\n"
        "  if (booth) {   // v120: Slack's date picker cannot stop at a date - a dropdown of the month's dates can\n"
        "    const _lim = repLimit(_d0), _us = [];\n"
        "    for (let t = Date.parse(_d0 + 'T12:00:00Z') + 86400000; new Date(t).toISOString().slice(0, 10) <= _lim; t += 86400000) { const x = new Date(t).toISOString().slice(0, 10);\n"
        "      _us.push({ text: pt(repList([x]) + (x.slice(0, 4) !== _d0.slice(0, 4) ? ' ' + x.slice(0, 4) : '')), value: x }); }\n"
        "    const _ui = _us.find(o => o.value === u0);\n"
        "    delete until.initial_date; until.type = 'static_select'; until.options = _us; if (_ui) until.initial_option = _ui;\n"
        "  }")
    rep(nm, "hint: pt('Only applies if \"How many times\" is empty.')", "hint: pt((booth ? 'M booths repeat for up to one month. ' : '') + 'Only applies if \"How many times\" is empty.')")
    rep(nm, "days.length ? days : preset, rep.n, u0) }] }];", "days.length ? days : preset, rep.n, u0, booth) }] }];")

rep('Build Step 1', "pre.d : today, pre.rep)); }", "pre.d : today, pre.rep, !!purposeOpt && purposeOpt.value === '__booth')); }   // v120")

# Read Step 1: the end date from the picker or the dropdown; one month for an M booth
rep('Read Step 1', "const until = count ? '' : ((v[ruK] && v[ruK].rep_until_pick && v[ruK].rep_until_pick.selected_date) || '');",
    "const _ru = (v[ruK] && v[ruK].rep_until_pick) || {}, _boo = purpose === '__booth';   // v120: an M booth's is a dropdown\n"
    "  const until = count ? '' : (_ru.selected_date || (_ru.selected_option && _ru.selected_option.value) || '');")
rep('Read Step 1', "if (repTooLong(dates)) errors[until ? ruK : rcK] = repTooMany(dates.length);", "if (repTooLong(dates, _boo)) errors[until ? ruK : rcK] = repTooMany(dates.length, _boo, date);")

# Note Toggle: the two fields follow the booking type, the first date and the days
rep('Note Toggle', "blocks.splice(at + 1, 0, ...repBlocks(date, null));",
    "blocks.splice(at + 1, 0, ...repBlocks(date, null, (((((blocks.find(b => b.block_id === 'purpose') || {}).element || {}).initial_option) || {}).value) === '__booth'));   // v120")
rep('Note Toggle', "    blocks[ni] = { type: 'context', block_id: 'rep_note', elements: [{ type: 'mrkdwn', text: repNote(el('date').initial_date || '', f0, dy, n0, el('rep_until').initial_date || '') }] };\n",
    "    // v120: M booth -> only what fits in a month from the first date; any other type -> the full list and the date picker. A field\n"
    "    // whose pick still fits keeps its block_id (Slack keeps the pick); one that no longer fits is cleared under a new one (gotcha 47)\n"
    "    const d1 = el('date').initial_date || '', _boo = (which === 'purpose_pick' ? String((a.selected_option || {}).value || '') : (el('purpose').initial_option || {}).value) === '__booth' && !!d1;\n"
    "    const u1 = el('rep_until').initial_date || (el('rep_until').initial_option || {}).value || '';\n"
    "    if (_boo || el('rep_until').type === 'static_select') {\n"
    "      const fr = repBlocks(d1, { f: f0, days: dy, n: (el('rep_count').initial_option || {}).value, u: _boo ? u1 : '' }, _boo), sig = e => (e.type || '') + (e.options || []).map(o => o.value).join();\n"
    "      for (const k of ['rep_count', 'rep_until']) {\n"
    "        const i = blocks.findIndex(b => new RegExp('^' + k + '(~\\\\d+)?$').test(b.block_id || '')), nb = fr.find(b => b.block_id === k);\n"
    "        if (i === -1 || !nb || sig(blocks[i].element) === sig(nb.element)) continue;\n"
    "        const had = !!(blocks[i].element.initial_option || blocks[i].element.initial_date), same = blocks[i].element.type === nb.element.type && (!had || !!nb.element.initial_option);\n"
    "        nb.block_id = same ? blocks[i].block_id : k + '~' + Math.max(Date.now(), (Number(String(blocks[i].block_id).split('~')[1]) || 0) + 1);\n"
    "        blocks[i] = nb;\n"
    "      }\n"
    "    }\n"
    "    const n2 = Number((el('rep_count').initial_option || {}).value || 0), u2 = el('rep_until').initial_date || (el('rep_until').initial_option || {}).value || '';\n"
    "    const lost = _boo && !n2 && !u2;   // a pick just cleared: say why\n"
    "    blocks[ni] = { type: 'context', block_id: 'rep_note', elements: [{ type: 'mrkdwn', text: repNote(d1, f0, dy, lost ? n0 : n2, lost ? u1 : u2, _boo) }] };\n")

d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — v120 (M booth: one month)'
assert len({x['name'] for x in d['nodes']}) == len(d['nodes'])
json.dump(d, open(W('slack-interactions-v120.json'), 'w'), indent=2, ensure_ascii=False)
print('built', d['name'], len(d['nodes']), 'nodes')
