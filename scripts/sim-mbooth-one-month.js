#!/usr/bin/env node
// PENDING 179 (23 Dec): an M booth repeats for one month at most - Slack Interactions v120's step 1 through the real Build Step 1,
// Note Toggle and Read Step 1: How many times / Or until list only what fits in a month from the first date, follow the first
// date, the days and the booking type, a pick that no longer fits is cleared and explained, Find rooms refuses a longer one;
// every other booking type as before (six months, the date picker).
// Usage: node scripts/sim-mbooth-one-month.js [slack interactions] [slack interactions before]
const fs = require('fs');
const load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const si = load(process.argv[2] || 'workflows/slack-interactions-v120.json'), old = load(process.argv[3] || 'workflows/imported/slack-interactions-v119-imported.json');
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL', m, x === undefined ? '' : JSON.stringify(x)); } };
async function j1(wf, name, outs) {
  const $ = n => ({ first: () => { if (!(n in outs)) throw new Error('not run: ' + n); return outs[n][0]; }, all: () => outs[n] || [] });
  const r = await new Function('$', '$input', 'return (async function(){' + wf.nodes.find(x => x.name === name).parameters.jsCode + '\n}).call(this);').call({ helpers: {} }, $, { first: () => undefined, all: () => [] });
  return r && r[0] ? r[0].json : null;
}
const cache = [{ json: { cache_key: 'jessie-reference', refreshed_at: new Date().toISOString(), payload: JSON.stringify({ rooms: [{ id: 'r1', fields: { 'Room Name': 'Studio 1' } }],
  sessionTypes: ['Localization Dubbing', 'Meeting', 'Event'].map((Type, i) => ({ id: 's' + i, fields: { Type } })), bookers: [{ fields: { Name: 'Ana Test', 'Slack User ID': 'U1' } }] }) } }];
const chk = [{ json: { user: 'U1', triggerId: 'T1', channel: 'D1' } }];
const blk = (v, k) => v.blocks.find(b => new RegExp('^' + k + '(~\\d+)?$').test(b.block_id || ''));
const vals = b => (b.element.options || []).map(o => o.value), note = v => ((blk(v, 'rep_note') || {}).elements || [{}])[0].text;
const step1 = (wf, pre) => j1(wf, 'Build Step 1', { 'Check Signature': chk, 'Read Cache': cache, 'Read Request': [{ json: { payload: { actions: [{ value: pre ? JSON.stringify(pre) : 'menu' }] } } }] }).then(x => x.view);
// what Slack would hold: every pick shown on the form, by block_id (a block redrawn under a new id starts from its initial value)
function stateOf(v, over) { const st = {};
  for (const b of v.blocks) for (const e of [].concat(b.element || [], b.type === 'actions' ? b.elements : [])) {
    const s = {}; if (e.initial_option) s.selected_option = { value: e.initial_option.value }; if (e.initial_date) s.selected_date = e.initial_date; if (/checkboxes/.test(e.type)) s.selected_options = (e.initial_options || []).map(o => ({ value: o.value }));
    st[b.block_id] = { [e.action_id]: s }; }
  return Object.assign(st, over || {}); }
const act = async (wf, v, action) => { const nv = (await j1(wf, 'Note Toggle', { 'Read Cache 9': cache, 'Read Request': [{ json: { payload: { type: 'block_actions', actions: [action],
  view: Object.assign({ id: 'V1', hash: 'h' }, v, { state: { values: stateOf(v) } }) } } }] })).view;
  // Slack keeps what was just picked while the field keeps its block_id, though the state it sent did not have it yet
  if (action.action_id === 'purpose_pick') { const e = blk(nv, 'purpose').element; e.initial_option = [].concat(...e.option_groups.map(g => g.options)).find(o => o.value === action.selected_option.value); }
  return nv; };
const pick = (id, value) => ({ action_id: id, selected_option: { value } });
const read = (wf, v, over) => j1(wf, 'Read Step 1', { 'Check Signature': chk, 'Read Request': [{ json: { payload: { view: Object.assign({}, v, { state: { values: stateOf(v, over) } }) } } }] });
const REP = { action_id: 'repeat_toggle', selected_options: [{ value: 'rep' }] };
const uniq = v => { const ids = v.blocks.map(b => b.block_id).filter(Boolean); return new Set(ids).size === ids.length; };

(async () => {
  // M booth picked, first date Wed 23 Dec 2026, Repeats ticked: weekly on Wed
  let v = await step1(si); v = await act(si, v, pick('purpose_pick', '__booth')); blk(v, 'date').element.initial_date = '2026-12-23';
  v = await act(si, v, REP);
  const u = blk(v, 'rep_until');
  ok(u.element.type === 'static_select' && vals(u)[0] === '2026-12-24' && vals(u).slice(-1)[0] === '2027-01-23' && vals(u).length === 31, 'Or until: a dropdown, 24 Dec to 23 Jan', vals(u));
  ok(u.element.options[0].text.text === 'Thu 24 Dec' && u.element.options[30].text.text === 'Sat 23 Jan 2027', 'its dates read plainly, the year when it changes', [u.element.options[0].text.text, u.element.options[30].text.text]);
  ok(vals(blk(v, 'rep_count')).join() === '2,3,4,5,0', 'How many times, weekly: 2-5 (and Use the end date)', vals(blk(v, 'rep_count')));
  ok(/up to one month – until Sat 23 Jan\./.test(note(v)) && !/6 months/.test(JSON.stringify(v)), 'the line says one month', note(v));
  // Daily -> 32 dates fit
  let w = await act(si, v, pick('rep_freq_pick', 'daily'));
  ok(vals(blk(w, 'rep_count')).slice(-2).join() === '32,0', 'Daily: up to 32 times', vals(blk(w, 'rep_count')).slice(-3));
  w = await act(si, w, pick('rep_count_pick', '32'));
  ok(/Books 32 dates:\* Wed 23 Dec – Sat 23 Jan 2027/.test(note(w)) && blk(w, 'rep_count').element.initial_option.value === '32', 'Daily x32 fits', note(w));
  let r = await read(si, w); ok(r.valid && r.s.series.dates.length === 32, 'Find rooms takes it', r.answer);
  // back to weekly: 32 no longer fits -> cleared, explained, a new block id
  const id0 = blk(w, 'rep_count').block_id; let x = await act(si, w, pick('rep_freq_pick', 'weekly'));
  ok(blk(x, 'rep_count').block_id !== id0 && !blk(x, 'rep_count').element.initial_option && vals(blk(x, 'rep_count')).join() === '2,3,4,5,0', 'a count that no longer fits is cleared', blk(x, 'rep_count').block_id);
  ok(/⚠️ M booths can repeat for up to one month/.test(note(x)) && uniq(x), 'and the line says why', note(x));
  // an end date in the dropdown
  let e = await act(si, v, pick('rep_until_pick', '2027-01-20'));
  ok(/Books 5 dates:\* Wed 23, Wed 30 Dec, Wed 6, Wed 13, Wed 20 Jan/.test(note(e)) && blk(e, 'rep_until').block_id === blk(v, 'rep_until').block_id, 'an end date picked: counted, its id kept', note(e));
  r = await read(si, e); ok(r.valid && r.s.series.dates.join() === '2026-12-23,2026-12-30,2027-01-06,2027-01-13,2027-01-20', 'Find rooms reads the dropdown', r.answer);
  // the first date moved: the dropdown follows; the end date still fits -> kept; a month earlier -> cleared
  let m = await act(si, e, { action_id: 'date_pick', selected_date: '2027-01-06' });
  ok(vals(blk(m, 'rep_until'))[0] === '2027-01-07' && vals(blk(m, 'rep_until')).slice(-1)[0] === '2027-02-06' && blk(m, 'rep_until').element.initial_option.value === '2027-01-20', 'first date moved: the dates follow, the pick kept');
  m = await act(si, e, { action_id: 'date_pick', selected_date: '2026-12-01' });
  ok(!blk(m, 'rep_until').element.initial_option && blk(m, 'rep_until').block_id !== blk(e, 'rep_until').block_id && /until Fri 1 Jan/.test(note(m)), 'an end date out of the month: cleared, explained', note(m));
  m = await act(si, v, { action_id: 'date_pick', selected_date: '2027-01-31' });
  ok(vals(blk(m, 'rep_until')).slice(-1)[0] === '2027-02-28', '31 Jan -> 28 Feb');
  // another type, three months out, then switched to M booth and back
  let s = await step1(si); s = await act(si, s, pick('purpose_pick', 'Localization Dubbing')); blk(s, 'date').element.initial_date = '2026-12-23'; s = await act(si, s, REP);
  ok(blk(s, 'rep_until').element.type === 'datepicker' && vals(blk(s, 'rep_count')).length === 60, 'other types: the date picker, 2-60');
  s = await act(si, s, { action_id: 'rep_until_pick', selected_date: '2027-03-23' });
  ok(/Books 13 dates/.test(note(s)), 'other types: three months fine', note(s));
  let b = await act(si, s, pick('purpose_pick', '__booth'));
  ok(blk(b, 'rep_until').element.type === 'static_select' && !blk(b, 'rep_until').element.initial_option && /⚠️ M booths can repeat for up to one month – until Sat 23 Jan/.test(note(b)) && uniq(b), 'switched to M booth: the dropdown, the reason', note(b));
  const back = await act(si, b, pick('purpose_pick', 'Meeting'));
  ok(blk(back, 'rep_until').element.type === 'datepicker' && vals(blk(back, 'rep_count')).length === 60 && /6 months/.test(note(back)) && uniq(back), 'and back: the date picker, six months', note(back));
  // Find rooms is the backstop: a window opened before the import (date picker, three months)
  r = await read(si, v, { rep_until: { rep_until_pick: { selected_date: '2027-03-23' } } });
  ok(!r.valid && /up to one month – until Sat 23 Jan\. Pick an earlier end date/.test(JSON.stringify(r.answer)), 'three months refused at Find rooms, in words', r.answer);
  r = await read(old, await (async () => { let o = await step1(old); o = await act(old, o, pick('purpose_pick', '__booth')); blk(o, 'date').element.initial_date = '2026-12-23'; return act(old, o, REP); })(), { rep_until: { rep_until_pick: { selected_date: '2027-03-23' } } });
  ok(r.valid && r.s.series.dates.length === 13, 'v119 took three months (the gap closed here)');
  // typed: "book an m booth every wednesday until march 23"
  const T = await step1(si, { p: '__booth', d: '2026-12-23', ad: 1, rep: { f: 'weekly', days: ['WE'], u: '2027-03-23' } });
  ok(blk(T, 'rep_until').element.type === 'static_select' && !blk(T, 'rep_until').element.initial_option && /⚠️ M booths can repeat for up to one month/.test(note(T)), 'typed three months: not filled in, explained', note(T));
  const T2 = await step1(si, { p: '__booth', d: '2026-12-23', ad: 1, rep: { f: 'weekly', days: ['WE'], n: 4 } });
  ok(blk(T2, 'rep_count').element.initial_option.value === '4' && /Books 4 dates/.test(note(T2)), 'typed 4 times: filled in');
  // other types: v119's form exactly
  for (const pre of [null, { p: 'Meeting', d: '2026-12-23', s: '10:00', e: '11:00', rep: { f: 'weekdays', u: '2027-03-23' } }]) {
    const strip = z => JSON.stringify(z).replace(/~\d+/g, '~');
    ok(strip(await step1(si, pre)) === strip(await step1(old, pre)), 'other types: step 1 as v119');
  }
  let a1 = await step1(si), a0 = await step1(old);
  for (const ac of [pick('purpose_pick', 'Event'), { action_id: 'date_pick', selected_date: '2026-12-23' }, REP, pick('rep_freq_pick', 'daily'), pick('rep_count_pick', '40'), pick('rep_count_pick', '0'), { action_id: 'rep_until_pick', selected_date: '2027-07-30' }]) {
    if (ac.action_id === 'date_pick') { for (const q of [a1, a0]) blk(q, 'date').element.initial_date = ac.selected_date; continue; }
    a1 = await act(si, a1, ac); a0 = await act(old, a0, ac);
    ok(JSON.stringify(a1).replace(/~\d+/g, '~') === JSON.stringify(a0).replace(/~\d+/g, '~'), 'Event, ' + ac.action_id + ': as v119', [note(a1), note(a0)]);
  }
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
