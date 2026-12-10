#!/usr/bin/env python3
"""Builds workflows/slack-interactions-v103.json - Jessie — Slack Interactions — v103 (Book a room in My bookings), 10 Dec.

Howard, 10 Dec: after checking My bookings the next thing is usually Book a room, and the My bookings message (opened from the
button) had none - only Change / Cancel per booking and the week's navigation. Typed "my bookings" (main's Mine Reply) already
ends with it. Render My Bookings now ends with its own row: a green Book a room (value "menu", step 1 as from the menu),
below the date navigation and the "Further ahead?" line, so it reads as being about the whole list, not the last booking.
It stays through Previous / Next / Jump (the same renderer) and on an empty week. block_id my_book; open_book is the only
button with that action_id in the message (gotcha 42). After Cancel / After Move see the open_book and add no second nav.
Built on workflows/imported/slack-interactions-v102-imported.json (the live download).
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
wf = json.load(open(os.path.join(ROOT, "workflows", "imported", "slack-interactions-v102-imported.json")))
by = {n["name"]: n for n in wf["nodes"]}
OUT = os.path.join(ROOT, "workflows", "slack-interactions-v103.json")


def sub(js, a, b):
    assert js.count(a) == 1, (js.count(a), a[:120])
    return js.replace(a, b)


c = by["Render My Bookings"]["parameters"]["jsCode"]
c = sub(c, """blocks.push({ type: 'context', elements: [md('Further ahead? Pick a date, or type it, like _"what do I have in November next year?"_')] });
return [""", """blocks.push({ type: 'context', elements: [md('Further ahead? Pick a date, or type it, like _"what do I have in November next year?"_')] });
// v103 (Howard, 10 Dec): Book a room on its own row at the end - the usual next step after checking My bookings
blocks.push({ type: 'actions', block_id: 'my_book', elements: [
  { type: 'button', style: 'primary', action_id: 'open_book', value: 'menu', text: { type: 'plain_text', text: 'Book a room' } } ] });
return [""")
by["Render My Bookings"]["parameters"]["jsCode"] = c
wf["name"] = "Jessie — Slack Interactions — v103 (Book a room in My bookings)"
json.dump(wf, open(OUT, "w"), indent=2, ensure_ascii=False)
print("wrote", OUT)
