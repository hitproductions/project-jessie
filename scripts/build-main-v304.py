#!/usr/bin/env python3
"""Builds workflows/project-jessie-v304.json - Project Jessie — v304 (day layout as a grid), 10 Dec.

Howard, 10 Dec, on "is studio X free today" answers: the day layout is cluttered and repeats itself on every line
("⚠️ Studio 1: booked 9:00 AM – 9:00 PM, free the rest of the day."). Decided: option B, a two-column grid.

Build Reply only (Room Availability's text is unchanged, so every other reader of it is too). When the reply holds
Room Availability's day layout - a "🗓️ <Month> <day> (<Weekday>)" line followed by "✅ Free all day:" and / or
"⚠️ <room>: booked <times>, free the rest of the day." lines - the Slack blocks become, per day:
  🗓️ *Thursday, December 10*
  ✅ *Free all day*            (the free lines as they were)
  ⚠️ *Booked* – free outside these times
  a grid of fields, two across: *Studio 1* / 9 AM – 9 PM  (Slack allows 10 fields a section; more go on in the next)
  a divider between days.
Times are shortened in the grid only: ":00" dropped, and "1 – 8 PM" when both ends share AM / PM.
Anything else in the reply (a closing question, "❌ Nothing free.", a heading) stays as text where it was. The
notification text (reply.text) is unchanged. Any reply without a "⚠️ ...: booked ..., free the rest of the day." line
is sent exactly as before; so is one that would need more than 45 blocks.
Built on workflows/imported/project-jessie-v303-imported.json (the live download; Build Reply identical to v303).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "project-jessie-v303-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
OUT = os.path.join(ROOT, "workflows", "project-jessie-v304.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:120])
    return js.replace(a, b)


br = by["Build Reply"]["parameters"]["jsCode"]
OLD = """const blocks = chunks.map(c => ({ type: 'section', text: { type: 'mrkdwn', text: c } })).concat([{ type: 'actions', elements: ["""
NEW = """// v304 (Howard, 10 Dec): Room Availability's day layout as a grid - one heading per state, the booked rooms two across
// with short times, instead of "⚠️ Studio 1: booked 9:00 AM – 9:00 PM, free the rest of the day." on every line
function __grid(t) {
  const PART = /^⚠️ (.+?): booked (.+), free the rest of the day\\.$/;
  const lines = String(t).split('\\n');
  if (!lines.some(l => PART.test(l.trim()))) return null;
  const _t = s => String(s).replace(/:00(?=\\s*[AP]M)/g, '');
  const _span = s => { const m = _t(s).match(/^(\\d{1,2}(?::\\d{2})?) ([AP]M) – (\\d{1,2}(?::\\d{2})?) ([AP]M)$/); return m && m[2] === m[4] ? m[1] + ' – ' + m[3] + ' ' + m[4] : _t(s); };
  const _times = s => String(s).split(' and ').map(x => _span(x.trim())).join(', ');
  const _day = l => { const m = l.match(/^🗓️ (\\w+ \\d{1,2}) \\((\\w+)\\)(.*)$/); return m ? '🗓️ *' + m[2] + ', ' + m[1] + '*' + m[3] : null; };
  const out = []; let txt = [], cells = [], days = 0;
  const flushTxt = () => { const s = txt.join('\\n').replace(/^\\n+|\\n+$/g, ''); if (s.trim()) out.push({ type: 'section', text: { type: 'mrkdwn', text: s } }); txt = []; };
  const flushCells = () => { if (!cells.length) return;
    out.push({ type: 'section', text: { type: 'mrkdwn', text: '⚠️ *Booked* – free outside these times' } });
    for (let i = 0; i < cells.length; i += 10) out.push({ type: 'section', fields: cells.slice(i, i + 10).map(c => ({ type: 'mrkdwn', text: c })) });
    cells = []; };
  for (const raw of lines) {
    const l = raw.trim(), d = _day(l), p = l.match(PART);
    if (d) { flushTxt(); flushCells(); if (days++) out.push({ type: 'divider' }); out.push({ type: 'section', text: { type: 'mrkdwn', text: d } }); continue; }
    if (p) { flushTxt(); cells.push('*' + p[1] + '*\\n' + _times(p[2])); continue; }
    if (cells.length && l) flushCells();
    txt.push(l === '✅ Free all day:' ? '✅ *Free all day*' : raw);
  }
  flushTxt(); flushCells();
  return out.length && out.length <= 45 ? out : null;
}
let __g = null; try { __g = __grid(text); } catch (e) { __g = null; }
const blocks = (__g || chunks.map(c => ({ type: 'section', text: { type: 'mrkdwn', text: c } }))).concat([{ type: 'actions', elements: ["""
br = sub(br, OLD, NEW)
by["Build Reply"]["parameters"]["jsCode"] = br

wf["name"] = "Project Jessie — v304 (day layout as a grid)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT)
