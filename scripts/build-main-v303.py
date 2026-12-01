#!/usr/bin/env python3
"""Builds workflows/project-jessie-v303.json - Project Jessie — v303 (all bookings: a month), 1 Dec (PENDING 162).

Howard, 1 Dec (after v302 went live): "show ALL bookings" with no dates should show a month, not 7 days.
1. Mine Check: a list asked for with "all" in it ("show all bookings", "can you show all bookings", "all bookings") and no dates
   typed -> today to the same day next month (1 Dec -> 31 Dec). "show bookings" / "my bookings" keep the 7 days with
   Previous / Next 7 days; any dates typed are used as before.
2. Mine Reply: a long list is split - 20 bookings a message (each has Change / Cancel; Slack allows 50 blocks), at most 100
   bookings in all ("Showing the first 100 of N."); the header on the first message, the buttons on the last. Before: the
   first 20 and "Showing the first 20 of N.", the rest never shown.
3. Mine Sent (new, after Send Mine): the turn goes on with one item (gotcha 2) - Clear Ack ran once per message otherwise.
Built on workflows/imported/project-jessie-v302-imported.json (the live download).
"""
import copy
import json
import os
import uuid

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "project-jessie-v302-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
C = wf["connections"]
OUT = os.path.join(ROOT, "workflows", "project-jessie-v303.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:120])
    return js.replace(a, b)


# ---- 1. Mine Check: "all bookings" with no dates -> a month
mc = by["Mine Check"]["parameters"]["jsCode"]
mc = sub(mc, """    // v279: a room named narrows the list ("do i have studio 8 bookings")""",
         """    // v303 (Howard, 1 Dec): "show ALL bookings" with no dates typed -> a month, today to the same day next month
    if (mc.ask === 'list' && /\\ball\\b/.test(t) && week && start === today && !/\\bweek\\b/.test(t)) {
      const _y = +today.slice(0, 4), _m = +today.slice(5, 7) - 1, _d = +today.slice(8, 10);
      let _e = new Date(Date.UTC(_y, _m + 1, _d)); if (_e.getUTCMonth() !== (_m + 1) % 12) _e = new Date(Date.UTC(_y, _m + 2, 1));
      end = _e.toISOString().slice(0, 10); week = false; mc.month = true;
    }
    // v279: a room named narrows the list ("do i have studio 8 bookings")""")
by["Mine Check"]["parameters"]["jsCode"] = mc

# ---- 2. Mine Reply: split a long list over messages
mr = by["Mine Reply"]["parameters"]["jsCode"]
mr = sub(mr, """  for (const b of rows.slice(0, 20)) blocks.push({ type: 'section', block_id: 'bk_' + b.id, text: md('*' + b.t + '*\\n' + whenLine(b) + noteRow(b.nt)) }, bkButtons(b));
  if (rows.length > 20) blocks.push({ type: 'context', elements: [md('Showing the first 20 of ' + rows.length + '.')] });""",
         """  // v303: 20 bookings a message (2 blocks each - Slack allows 50), at most 100 in all; the rest of the messages in _more
  rows.slice(0, 100).forEach((b, i) => { if (i && i % 20 === 0) { _more.push(blocks.splice(0)); }
    blocks.push({ type: 'section', block_id: 'bk_' + b.id, text: md('*' + b.t + '*\\n' + whenLine(b) + noteRow(b.nt)) }, bkButtons(b)); });
  if (rows.length > 100) blocks.push({ type: 'context', elements: [md('Showing the first 100 of ' + rows.length + '. Ask for fewer dates to see the rest.')] });""")
mr = sub(mr, """let count = 0;""", """let count = 0;
const _more = [];   // v303: the messages before the last one""")
mr = sub(mr, """return [{ json: { channel: mc.channel, text: 'Your bookings: ' + head, blocks, count } }];""",
         """const _msgs = _more.concat([blocks]);   // v303: the header on the first, the buttons on the last
return _msgs.map((bl, i) => ({ json: { channel: mc.channel, text: 'Your bookings: ' + head + (i ? ' (cont.)' : ''), blocks: bl, count } }));""")
by["Mine Reply"]["parameters"]["jsCode"] = mr

# ---- 3. Mine Sent: one item after Send Mine
code_t = by["Schedule Sent"]
mine_sent = copy.deepcopy(code_t)
mine_sent["id"] = str(uuid.uuid4())
mine_sent["name"] = "Mine Sent"
mine_sent["parameters"]["jsCode"] = """// Mine Sent (main v303): Send Mine posts one message per item since a long list is split; the turn goes on with one item
// (gotcha 2) - the first message's answer, which Turn Log Row reads.
return [$input.first()];
"""
sx, sy = by["Send Mine"]["position"]
mine_sent["position"] = [sx + 200, sy + 160]
wf["nodes"].append(mine_sent)
C["Mine Sent"] = {"main": [copy.deepcopy(C["Send Mine"]["main"][0])]}
C["Send Mine"]["main"] = [[{"node": "Mine Sent", "type": "main", "index": 0}]]

# Turn Log Row reads Send Mine's first item - unchanged (Send Mine still runs; $('Send Mine').first() is the first message)
wf["name"] = "Project Jessie — v303 (all bookings: a month)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT, len(wf["nodes"]), "nodes")
