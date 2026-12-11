// Preload for the Studio M round (PENDING 176): `node -r ./scripts/sim-hidden-mode.js scripts/sim-x.js ...`
//
// Every calendar event a sim hands to a node is rewritten the way Book Session v139 / Move v53 write a Studio M booking:
// the description becomes "Booked by: <name>" + the note, and Jessie's first line and the session type move to
// extendedProperties.private (jline, jstype). A reader that goes through __jd() sees the same text as before, so a sim's
// output in this mode must equal its output in the normal mode (scripts/test-studio-m compares the two).
//
// It works by wrapping the Function constructor the sims compile node code with: the $ / $input / $json arguments are
// wrapped so whatever they return is converted. Nothing else about a sim changes.
'use strict';
const FLAG = Symbol('hiddenWrapped');
let converted = 0;

function isEvent(o) {
  return o && typeof o === 'object' && !Array.isArray(o) && typeof o.description === 'string'
    && o.start && typeof o.start === 'object' && (o.start.dateTime || o.start.date) && !o.extendedProperties;
}

function hide(o) {
  const m = o.description.match(/^([^\n]*)(?:\nSType:[ \t]*([^\n]*))?(?:\n\s*\n\s*Notes?:\s*([\s\S]*))?$/);
  if (!m) return;
  // Jessie's line always has "Booked by"; many fixtures leave it out, so any Jessie-style first line is converted (more cover)
  if (!/(?:^|\|)\s*(?:Booked by|ref|team|Dept|Engineer|Arranger|Type|Rooms):/i.test(m[1])) return;
  const by = ((m[1].match(/Booked by:\s*([^|\n]+)/) || [])[1] || '').trim();
  const nt = String(m[3] || '').trim();
  o.extendedProperties = { private: { jline: m[1], jstype: String(m[2] || '').trim() } };
  o.description = (by ? 'Booked by: ' + by + (nt ? '\n\n' : '') : '') + nt;
  converted++;
}

function conv(v, seen) {
  if (!v || typeof v !== 'object') return v;
  seen = seen || new WeakSet();
  if (seen.has(v)) return v;
  seen.add(v);
  if (Array.isArray(v)) { v.forEach(x => conv(x, seen)); return v; }
  if (isEvent(v)) hide(v);
  for (const k of Object.keys(v)) {
    const x = v[k];
    if (typeof x === 'function') { if (!x[FLAG]) { try { v[k] = wrapFn(x); } catch (e) {} } }
    else if (x && typeof x === 'object') conv(x, seen);
  }
  return v;
}

function wrapFn(f) {
  if (f[FLAG]) return f;
  const w = function (...a) { return conv(f.apply(this, a)); };
  w[FLAG] = true;
  return w;
}

const WRAP = new Set(['$', '$input', '$json', 'items', '$items']);
// NEWEST=1: a sim that names an older build of one of the round's workflows gets the newest build instead, so both modes
// run the new readers (a sim's "before" comparisons then compare the new build with itself). HIDDEN=0: no conversion.
// BEFORE=1 (with NEWEST=1): the build before the newest - scripts/test-studio-m --regress compares the two.
if (process.env.NEWEST === '1') {
  const fs = require('fs'), path = require('path');
  const ROUND = ['slack-interactions', 'project-jessie', 'book-session', 'move-booking', 'cancel-booking', 'reminders', 'room-availability', 'find-booking'];
  const dir = path.join(__dirname, '..', 'workflows');
  const newest = {};
  // BEFORE=1: the build before the newest instead (the round's baseline, for comparing results)
  const all = {};
  for (const f of fs.readdirSync(dir)) { const m = f.match(/^([a-z-]+)-v(\d+)\.json$/); if (m && ROUND.indexOf(m[1]) !== -1) (all[m[1]] = all[m[1]] || []).push({ v: +m[2], f: path.join(dir, f) }); }
  for (const k of Object.keys(all)) { const l = all[k].sort((a, b) => b.v - a.v); newest[k] = process.env.BEFORE === '1' && l[1] ? l[1] : l[0]; }
  const real = fs.readFileSync;
  fs.readFileSync = function (p, ...a) {
    const m = typeof p === 'string' && p.match(/(?:^|[\/])([a-z-]+)-v(\d+)(?:-imported)?\.json$/);
    if (m && newest[m[1]] && /workflows[\/]/.test(p)) p = newest[m[1]].f;
    return real.call(this, p, ...a);
  };
}
const RealFunction = Function;
function HiddenFunction(...args) {
  const fn = RealFunction(...args);
  const names = args.slice(0, -1).join(',').split(',').map(s => s.trim()).filter(Boolean);
  if (!names.some(n => WRAP.has(n))) return fn;
  const g = function (...a) {
    const b = a.map((x, i) => !WRAP.has(names[i]) ? x : typeof x === 'function' ? wrapFn(x) : conv(x));
    return fn.apply(this, b);
  };
  return g;
}
HiddenFunction.prototype = RealFunction.prototype;
if (process.env.HIDDEN !== '0') global.Function = HiddenFunction;
process.on('exit', () => { if (process.env.HIDDEN_REPORT) process.stderr.write('[hidden-mode] events converted: ' + converted + '\n'); });
