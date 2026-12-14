#!/usr/bin/env python3
"""Guests on the Change form (Howard, 14 Dec, PENDING 177): "add editing guests during Change booking! retain the ones
already selected when the form opens".

Builds on the RSVP + Google Meet candidates (never imported, so they are folded in):
  Slack Interactions v108 -> v109   Guests / Other guests (emails) on the Change form of a meeting / an event, filled in with
                                    who is invited (people in Bookers picked, anyone else typed); the change sends the new list
  Move Booking v58 -> v59           the guest list set from the form (the organizer never taken off; answers kept for whoever
                                    stays); new guests told and asked to RSVP, removed guests told; the others told only
                                    when something besides the guests changed; guest_emails returned

Where the button does not say who is invited (an older message, a reminder, main's typed change), the fields open empty
and only add people ("Anyone already invited stays").
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = lambda p: os.path.join(ROOT, 'workflows', p)


def node(d, name):
    return next(x for x in d['nodes'] if x['name'] == name)


def sub(d, name, old, new, count=1, key='jsCode'):
    n = node(d, name); c = n['parameters'][key]
    k = c.count(old)
    if k != count: raise SystemExit('%s: anchor found %d times (want %d): %s' % (name, k, count, old[:120]))
    n['parameters'][key] = c.replace(old, new)


def retitle(d, label):
    d['name'] = re.split(r'\s+—\s+v\d+', d['name'])[0] + ' — ' + label


def save(d, f):
    names = [x['name'] for x in d['nodes']]
    if len(names) != len(set(names)): raise SystemExit('duplicate node names in ' + f)
    json.dump(d, open(W(f), 'w'), indent=2, ensure_ascii=False)
    print('wrote', f, len(d['nodes']), 'nodes')


# ---------------------------------------------------------------- Slack Interactions v109
si = json.load(open(W('slack-interactions-v108.json')))
G_EXPR = ("g: (e.attendees || []).filter(a => a && a.email && !a.self && !a.organizer && a.resource !== true && !/@resource\\.calendar\\.google\\.com$/i.test(String(a.email)))"
          ".map(a => String(a.email).trim().toLowerCase()).join(',')")
NODES14 = ['After Book', 'Booked Notices', 'Series Notices', 'My Window', 'Render My Bookings', 'After Cancel', 'Build Change', 'Read Change',
           'To Move', 'After Move', 'Fix Message', 'Change Notices', 'Note Toggle', 'Build Change C']
for nm in NODES14:
    # v109: who is invited (g) - the Change form opens with them; mt (v108) before it
    sub(si, nm, "conferenceData.conferenceId)) ? 1 : 0", "conferenceData.conferenceId)) ? 1 : 0, " + G_EXPR, count=2)
    sub(si, nm, "if (b.mt === 0 || b.mt === 1) v.mt = b.mt;   // v108: has a Google Meet",
        "if (b.mt === 0 || b.mt === 1) v.mt = b.mt;   // v108: has a Google Meet\n"
        "  // v109: who is invited - for a meeting / an event (or any booking with guests), when it fits beside the note\n"
        "  if (typeof b.g === 'string' && (b.g || /^(meeting|event)$/i.test(String(b.st || ''))) && JSON.stringify(Object.assign({}, v, { g: b.g }, b.nt ? { nt: String(b.nt).trim() } : {})).length <= 1950) v.g = b.g;")
# the Change form's metadata: who is invited leaves first after the note when it is too long (then the form only adds)
META_OLD = "if (s.length > 2900 && meta && meta.b && meta.b.nt) { const m2 = Object.assign({}, meta, { b: Object.assign({}, meta.b) }); delete m2.b.nt; s = JSON.stringify(m2); }"
META_NEW = META_OLD + "\n      if (s.length > 2900 && meta && meta.b && 'g' in meta.b) { const m3 = JSON.parse(s); delete m3.b.g; s = JSON.stringify(m3); }   // v109"
for nm in ['Build Change', 'Read Change', 'To Move', 'After Move', 'Note Toggle', 'Build Change C']:
    sub(si, nm, META_OLD, META_NEW)
    # the Guests fields, between the title and the Google Meet tick box
    sub(si, nm, "    return [inp('det_title', T === 'Event' ? 'Event title' : 'Meeting title', txt('det_title_in', V.title)), _mIn, notes]; }",
        r"""    // v109 (Howard, 14 Dec): the guests - who is invited, filled in (people in Bookers picked, anyone else typed); an older
    // button does not say, so the fields open empty and only add people
    const _bk = ((data && data.bookers) || []).map(x => x.fields || {}), _known = typeof b.g === 'string';
    const _sid = f => String((f && f['Slack User ID']) || '').split(/[\s,]+/).filter(Boolean)[0] || '';
    const _emOf = f => [f.Email, f['Alt email']].map(x => String(x || '').trim().toLowerCase()).filter(x => /@/.test(x));
    let _gu = [], _ge = '';
    if (vals && 'gu' in vals) { _gu = String(vals.gu || '').split(',').filter(Boolean); _ge = String(vals.ge || ''); }
    else if (_known) { const _ty = [];
      for (const e of String(b.g || '').split(',').map(x => x.trim()).filter(Boolean)) { const f = _bk.find(f => _emOf(f).indexOf(e) !== -1 && _sid(f));
        if (f) { if (_gu.indexOf(_sid(f)) === -1) _gu.push(_sid(f)); } else _ty.push(e); }
      _ge = _ty.join(', '); }
    const _gp = st.slice().sort((x, y) => x.name.localeCompare(y.name)), _po = p => ({ text: pt(p.name.slice(0, 75)), value: p.slack });
    const _gSel = { type: 'multi_static_select', action_id: 'det_guests_pick', placeholder: pt('Select people') };
    if (_gp.length <= 100) _gSel.options = _gp.map(_po);
    else { const _gd = {}; for (const p of _gp) { const dd = p.dept[0] || 'Other'; (_gd[dd] = _gd[dd] || []).push(_po(p)); }
      _gSel.option_groups = Object.keys(_gd).sort().slice(0, 100).map(dd => ({ label: pt(dd.slice(0, 75)), options: _gd[dd].slice(0, 100) })); }
    const _gOn = [].concat(_gSel.options || [], ...(_gSel.option_groups || []).map(g => g.options)).filter(o => _gu.indexOf(o.value) !== -1);
    if (_gOn.length) _gSel.initial_options = _gOn;
    const _gIn = inp('det_guests', 'Guests', _gSel, true), _geIn = inp('det_guest_emails', 'Other guests (emails)', txt('det_guest_emails_in', ''), true);
    if (_ge.trim()) _geIn.element.initial_value = _ge.trim().slice(0, 2900);
    _gIn.hint = pt(_known ? 'New guests get the invite and a message from Jessie. Anyone you take off is told.' : 'Anyone already invited stays – add people here.');
    _geIn.hint = pt('For guests outside Hit. Separate emails with commas.');
    return [inp('det_title', T === 'Event' ? 'Event title' : 'Meeting title', txt('det_title_in', V.title)), _gIn, _geIn, _mIn, notes]; }""")
sub(si, 'Read Change', "|forname|meet)$/", "|forname|meet|guests|guest_emails)$/")
sub(si, 'Read Change', "const extra = Object.assign({}, stChanged ? { SType: d.st } : {}, _ntEx, _mtEx);",
    r"""// v109 (Howard, 14 Dec): the guests - the list on the form (picked: the email they were invited with, else their Bookers
// email; typed: every email), sent only when it changed; when the button did not say who was invited, only additions
let _gEx = {};
if (d && (v.det_guests || v.det_guest_emails)) {
  const _bk = (data.bookers || []).map(x => x.fields || {}), _okE = x => /^[^\s@,;<>()"']+@[^\s@,;<>()"']+\.[A-Za-z]{2,}$/.test(x) && !/@resource\.calendar\.google\.com$/i.test(x);
  const _emOf = f => [f.Email, f['Alt email']].map(x => String(x || '').trim().toLowerCase()).filter(_okE);
  const _known = typeof b.g === 'string', _was = _known ? String(b.g || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean) : [];
  const _pick = pmsel('det_guests', 'det_guests_pick').split(',').filter(Boolean), _typed = txt('det_guest_emails', 'det_guest_emails_in');
  d.gu = _pick.join(','); d.ge = _typed;
  const out = [], noEm = [];
  for (const id of _pick) { const f = _bk.find(f => String(f['Slack User ID'] || '').split(/[\s,]+/).indexOf(id) !== -1);
    const em = f ? _emOf(f) : []; const e = em.find(x => _was.indexOf(x) !== -1) || em[0];
    if (!e) { noEm.push((f && f.Name) || id); continue; } if (out.indexOf(e) === -1) out.push(e); }
  const _ty = _typed.match(/[^\s@,;<>()"':]+@[^\s@,;<>()"']+\.[A-Za-z]{2,}/g) || [];
  const _left = _ty.reduce((t, e) => t.split(e).join(' '), _typed).split(/[\s,;]+/).filter(x => /@/.test(x));
  for (const e of _ty) { const x = e.toLowerCase(); if (_okE(x) && out.indexOf(x) === -1) out.push(x); }
  if (noEm.length) errors.det_guests = 'No email on file for ' + noEm.join(', ') + ' – type it under Other guests.';
  if (_left.length) errors.det_guest_emails = 'Check ' + (_left.length > 1 ? 'these emails: ' : 'this email: ') + _left.slice(0, 3).join(', ');
  if (_known) { if (out.slice().sort().join(',') !== _was.slice().sort().join(',')) _gEx = { Guests: out.join(',') }; }
  else if (out.length) _gEx = { GuestsAdd: out.join(',') };
}
const extra = Object.assign({}, stChanged ? { SType: d.st } : {}, _ntEx, _mtEx, _gEx);""")
# the Booked card's Change button knows who is invited; the Changed card shows the guests and its button knows them
sub(si, 'After Book', "  mt: (String(r.hangout_link || '')",
    "  g: (R.s && R.s.kind === 'meeting') ? String(R.guests || '') : undefined,   // v109: who is invited\n  mt: (String(r.hangout_link || '')")
sub(si, 'After Move', "mt: String(r.hangout_link || '') ? 1 : 0 };   // v108: mt",
    "mt: String(r.hangout_link || '') ? 1 : 0, g: Array.isArray(r.guest_emails) ? r.guest_emails.join(',') : b.g };   // v108: mt; v109: g")
sub(si, 'After Move', "const card = bkCard(nb, '✅ *Changed.*') + /* v108: the Meet */",
    "// v109: a meeting's / an event's guests on the Changed card (as on the Booked card) - a Bookers name, else the email\n"
    "  const _gN = (function () { try { const L = Array.isArray(r.guest_emails) ? r.guest_emails : []; if (!L.length) return '';\n"
    "    const B = (((readCache($('Read Cache 7').all().map(i => i.json || {})) || {}).bookers) || []).map(x => x.fields || {}); return '\\n*Guests:* ' + L.map(e => { const f = B.find(f => [f.Email, f['Alt email']].some(y => String(y || '').trim().toLowerCase() === e));\n"
    "      return f && f.Name ? String(f.Name).trim() : e; }).join(', '); } catch (e) { return ''; } })();\n"
    "  const card = bkCard(nb, '✅ *Changed.*') + _gN + /* v108: the Meet */")
retitle(si, 'v109 (RSVP + Google Meet + guests on Change)')
save(si, 'slack-interactions-v109.json')

# ---------------------------------------------------------------- Move Booking v59
mv = json.load(open(W('move-booking-v58.json')))
sub(mv, 'Resolve Booking', "__timeChanged ? { responseStatus: 'needsAction' } : (a.responseStatus ? { responseStatus: a.responseStatus } : {}))));",
    r"""__timeChanged ? { responseStatus: 'needsAction' } : (a.responseStatus ? { responseStatus: a.responseStatus } : {}))));
// v59 (Howard, 14 Dec): the guests from the Change form - Guests: the whole list (whoever stays keeps their answer), GuestsAdd:
// only additions (the form did not know who was invited); the event's organizer is never taken off
let __nd59 = {}; try { __nd59 = JSON.parse(String(REQ.new_details || '') || '{}') || {}; } catch (e) { __nd59 = {}; }
const __eml = x => String(x || '').split(/[\s,;]+/).map(y => y.trim().toLowerCase()).filter(y => /^[^\s@,;<>()"']+@[^\s@,;<>()"']+\.[a-z]{2,}$/.test(y) && !/@resource\.calendar\.google\.com$/.test(y));
let __gAdded = [], __gRemoved = [];
if ('Guests' in __nd59 || 'GuestsAdd' in __nd59) {
  const __org = (ev.attendees || []).filter(a => a && a.organizer).map(a => String(a.email || '').toLowerCase());
  const __rm = outAttendees.filter(a => isRoom(a)), __cur = outAttendees.filter(a => !isRoom(a)), __ce = __cur.map(a => String(a.email).toLowerCase());
  let __want = 'Guests' in __nd59 ? __eml(__nd59.Guests) : __ce.concat(__eml(__nd59.GuestsAdd));
  __want = __want.concat(__ce.filter(e => __org.indexOf(e) !== -1)).filter((e, i, a) => a.indexOf(e) === i);
  __gRemoved = __ce.filter(e => __want.indexOf(e) === -1); __gAdded = __want.filter(e => __ce.indexOf(e) === -1);
  outAttendees = __rm.concat(__want.map(e => __cur.find(a => String(a.email).toLowerCase() === e) || { email: e }));
}""")
sub(mv, 'Resolve Booking', "const __what = /^event$/i.test(__stp) ? 'an event' : 'a meeting';",
    "const __what = /^event$/i.test(__stp) ? 'an event' : 'a meeting';\n"
    "// v59: added / taken off on the Change form; whoever stays is told only when something besides the guests changed\n"
    "const __pOf = e => { const p = _Pe[e]; return p && p[0] ? { id: String(p[0]), name: String(p[1] || ''), email: e } : null; };\n"
    "const __gNew = __gAdded.map(__pOf).filter(Boolean), __gOff = __gRemoved.map(__pOf).filter(Boolean);\n"
    "const __onlyGuests = ('Guests' in __nd59 || 'GuestsAdd' in __nd59) && !__timeChanged && !String(REQ.new_rooms || '').trim() && !String(REQ.new_summary || '').trim() && Object.keys(__nd59).every(k => /^Guests(?:Add)?$/.test(k));\n"
    "const __gStay = __guests.filter(g => __gRemoved.indexOf(g.email) === -1);")
sub(mv, 'Resolve Booking', "  notify: notify || __guests.some(g => g.id !== me), guests: __guests,",
    "  notify: notify || __gStay.concat(__gNew, __gOff).some(g => g.id !== me), guests: __onlyGuests ? [] : __gStay, guests_added: __gNew, guests_removed: __gOff,   // v59\n"
    "  only_guests: __onlyGuests,")
sub(mv, 'Build Recipients', "if (!out.length) return [{ json: { to: '', text: '', skip: true } }];",
    r"""// v59: guests added on the Change form - invited, with the RSVP buttons; taken off - told
const _what = co.what === 'an event' ? 'an event' : 'a meeting';
const _one = (g, body, rsvp, btns) => { if (!g || !g.id || g.id === actorId || told.has(g.id)) return; told.add(g.id);
  const to = route(g.id, true);
  out.push({ to, text: body + ' ' + title, blocks: [{ type: 'section', text: { type: 'mrkdwn', text: (card(body) + (_ml && rsvp ? '\n*Google Meet:* <' + _ml + '|Join>' : '')).slice(0, 2900) } }]
    .concat(rsvp ? _rsvp(g.id, g.email).map(x => x.block_id === 'rsvp_q' ? Object.assign({}, x, { text: { type: 'mrkdwn', text: '*RSVP:*' } }) : x) : []).concat([btns])
    .concat(to !== g.id ? [{ type: 'context', elements: [{ type: 'mrkdwn', text: '_Test: this is for ' + (g.name || g.id) + ' (' + g.id + ')._' }] }] : []) }); };
for (const g of [].concat(co.guests_added || [])) _one(g, actor + ' invited you to ' + _what + ':', true, BUTTONS);
for (const g of [].concat(co.guests_removed || [])) _one(g, 'You were taken off ' + _what + ' by ' + actor + ':', false, BUTTONS);
if (!out.length) return [{ json: { to: '', text: '', skip: true } }];""")
sub(mv, 'Return Moved', "  from: R.old_start, to: R.new_start, hangout_link:",
    "  guest_emails: (created.attendees || []).filter(a => a && a.email && !a.self && !a.organizer && a.resource !== true && !/@resource\\.calendar\\.google\\.com$/i.test(String(a.email))).map(a => String(a.email).toLowerCase()),   // v59\n"
    "  from: R.old_start, to: R.new_start, hangout_link:")
retitle(mv, 'v59 (Google Meet, guests told, guests on Change)')
save(mv, 'move-booking-v59.json')


# ---------------------------------------------------------------- 📞 Go to Google Meet (Howard, 14 Dec)
# "let's also add: 📞 Go to Google Meet - this should be the google meet link that is produced, if ever a google meet was
# created". Replaces v108's "*Google Meet:* <link|Join>" everywhere: the Booked card (and so the notices that copy it - the
# guests' invite), the Changed card, My bookings, Move's guest messages; a series lists each date's own link.
si = json.load(open(W('slack-interactions-v109.json')))
MRX = r"/^https:\/\/meet\.google\.com\/[A-Za-z0-9_-]+(?:\?[^\s|<>]*)?$/"
sub(si, 'After Book',
    "  + (" + MRX + ".test(String(r.hangout_link || '')) ? '\\n*Google Meet:* <' + r.hangout_link + '|Join>'\n"
    "     : /^(1|true)$/i.test(String((A.book || {}).meet || '')) ? '\\n*Google Meet:* the link will be in My bookings' : '')   // v108 (PENDING 177)\n"
    "  + noteLine(evNote({ description: (A.book || {}).description }));",
    "  + noteLine(evNote({ description: (A.book || {}).description }))\n"
    "  // v109 (Howard, 14 Dec): 📞 Go to Google Meet - the link Google made, under the card (v108: \"Google Meet: Join\")\n"
    "  + (" + MRX + ".test(String(r.hangout_link || '')) ? '\\n\\n📞 <' + r.hangout_link + '|Go to Google Meet>'\n"
    "     : /^(1|true)$/i.test(String((A.book || {}).meet || '')) ? '\\n\\n📞 The Google Meet link will be in My bookings.' : '');")
sub(si, 'After Book', "? '\\n\\n🗓️ View booking in <' + _gl + '|GCal>' : '');",
    "? (/\\n📞 [^\\n]*$/.test(card) ? '\\n' : '\\n\\n') + '🗓️ View booking in <' + _gl + '|GCal>' : '');   // v109: right under the Meet line")
sub(si, 'After Move',
    "_gN + /* v108: the Meet */ (" + MRX + ".test(String(r.hangout_link || '')) ? '\\n*Google Meet:* <' + r.hangout_link + '|Join>' : '') + _links +",
    "_gN + /* v109: 📞 Go to Google Meet, the GCal link right under it */ (" + MRX + ".test(String(r.hangout_link || '')) ? '\\n\\n📞 <' + r.hangout_link + '|Go to Google Meet>' + _links.replace(/^\\n\\n/, '\\n') : _links) +")
sub(si, 'Render My Bookings', "? '\\n*Google Meet:* <' + b.ml + '|Join>' : ''); }", "? '\\n📞 <' + b.ml + '|Go to Google Meet>' : ''); }   // v109")
sub(si, 'After Book Series', "  + noteLine(evNote({ description: T.description }))   // v44: the note",
    "  + noteLine(evNote({ description: T.description }))   // v44: the note\n"
    "  // v109 (Howard, 14 Dec): 📞 Go to Google Meet - one link, or each date's own (Book Series v14's meet_links, in booked order)\n"
    "  + (function () { let L = []; try { L = [].concat($('Book Series').first().json.meet_links || []).map(String); } catch (e) { L = []; }\n"
    "      const P = booked.map((d, i) => [d, L[i] || '']).filter(p => " + MRX + ".test(p[1])); if (!P.length) return '';\n"
    "      if (P.every(p => p[1] === P[0][1])) return '\\n\\n📞 <' + P[0][1] + '|Go to Google Meet>';\n"
    "      return '\\n\\n📞 Go to Google Meet: ' + P.slice(0, 12).map(p => '<' + p[1] + '|' + sh(p[0]) + '>').join(' · ') + (P.length > 12 ? ' · +' + (P.length - 12) + ' more in My bookings' : ''); })()")
save(si, 'slack-interactions-v109.json')

mv = json.load(open(W('move-booking-v59.json')))
sub(mv, 'Build Recipients', "'\\n*Google Meet:* <' + _ml + '|Join>'", "'\\n\\n📞 <' + _ml + '|Go to Google Meet>'", count=2)
save(mv, 'move-booking-v59.json')
