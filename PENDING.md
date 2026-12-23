# Pending

Everything still open on Jessie, in one place: things blocked on Airtable, Slack, Google or the server,
known behaviour gaps, and pre-launch work. Each item says how it was found and what it breaks. First raised
2026-08-30; every item was checked against the live build when it was written.

**Item numbers are permanent**; other docs cite "PENDING 15". New items get the next number, and resolved
ones move to the bottom instead of being renumbered.

**29 Oct: approved for launch** by management, on the "JESSIE Launch Update 1029" deck (`docs/eod/EOD-2026-10-29.md`); launch date to be set. The roll-out items from that deck are 143-146 on the launch board.

**27 Oct:** QA round 4 is done and every fix from it is live; the launch review's findings are on the **launch board** at the top of the triage. **29 Oct: approved for launch; the launch switches were flipped ~17:48-17:55 PHT (all seven builds live, OK: LAUNCH) - real year, real recipients. Roll-out: Localization first. Post-flip checks: `docs/launch-checklist.md` *After flipping*.** (Earlier status lines live in git history and the EODs.)

---

## Triage: start here

### 🚀 Launch board (27 Oct, after QA round 4 and the launch review) - start here

The older tables below are kept for the record; this board is what is open for launch. Launch steps:
[`docs/launch-checklist.md`](docs/launch-checklist.md).

**Builds (Claude)**

| # | What | Status |
|---|---|---|
| 125 | **A failure mid-booking leaves the person waiting for a DM that never comes** - no workflow has an error path; a Calendar / Sheets / sub-workflow error on Book, Prepare, Change or Cancel stops the run after "⏳ … we'll let you know in your DM" | **Imported 27 Oct ~15:23-15:26** (SI v46, Move v39, Cancel v33, Reminders v7, main v284 - all confirmed) (`scripts/build-launch-fixes-27oct.py`, sim-launch-fixes 51); Slack test owed |
| 127 | **Reminders / My bookings read people from the note** - since the note has its own block (Book Session v122), `team:` / "for" / Engineer are read across the whole description: a note with "URGENT" or "USB" becomes a reminder recipient, a name in a note can be read as the engineer | **Imported 27 Oct ~15:23-15:26** (SI v46, Move v39, Cancel v33, Reminders v7, main v284 - all confirmed) (`scripts/build-launch-fixes-27oct.py`, sim-launch-fixes 51); Slack test owed |
| 128 | **The Change form's "Did you mean …?" is lost when the window was closed** (`Ask Again` is a views.update only - gotcha 49), and several in-form Slack updates fail silently | **Imported 27 Oct ~15:23-15:26** (SI v46, Move v39, Cancel v33, Reminders v7, main v284 - all confirmed) (`scripts/build-launch-fixes-27oct.py`, sim-launch-fixes 51); Slack test owed |
| 129 | **Notices drifted** - Series / Change Notices lack the "for" line (the "for" person reads "booked you as the arranger"), a details change drops the "for" person from `team:`, Move's notice says "moved" for any change and tells a removed engineer "a session you are on was moved" | **Imported 27 Oct ~15:23-15:26** (SI v46, Move v39, Cancel v33, Reminders v7, main v284 - all confirmed) (`scripts/build-launch-fixes-27oct.py`, sim-launch-fixes 51); Slack test owed |
| 121 | Room requests: a change to the booking in the way ends the request | **Imported 27 Oct ~17:01-17:02** (Move v40, Sweep v4, SI v49 confirmed) - **Claim header added 28 Oct afternoon (AD1, read back) - the claim step has not run live yet: re-test a request answer in Slack**; Slack test owed |
| 122 | Room requests: two answers within seconds both count | **Imported 27 Oct ~17:01-17:02** (Move v40, Sweep v4, SI v49 confirmed) - **Claim header added 28 Oct afternoon (AD1, read back) - the claim step has not run live yet: re-test a request answer in Slack**; Slack test owed |
| 115 | Coordinators cannot find someone else's booking by typing | **Built 20 Nov** - main v296 (typed changes that name a title word / date / room also look through the coordinator's department; HAIST Dev every department; My bookings unchanged). **LIVE 20 Nov** (before / after MATCH); Slack test owed |
| 126 | **No engineer / arranger notice for a booking placed by a room request** (noted 21-22 Oct, not built) | **Imported 27 Oct ~17:02** (confirmed) - Request Messages v5 (with who the booking is for; `scripts/build-request-messages-v5.py`, sim-request-for 15) |
| 133 | **A new client kept through Change is never logged** - only a new booking writes the New Clients sheet; and a row gives no hint it may be a misspelling | **Imported 27 Oct ~15:49-15:50** - Log Booking v3, Book Session v123, SI v47 (all confirmed; Slack test owed) (`scripts/build-new-clients-27oct.py`, sim-new-clients 14) |
| 134 | **A slash typed in a project / client goes into the title** (Howard's Slack test 27 Oct ~18:02: "Backyard Live // Test Session" -> `BACKYARD LIVE // TEST SESSION / SONY MUSIC / AEG x BPV`) - titles are split on " / ", so one typed " / " breaks Change and Book Session's checks | **Imported 28 Oct ~09:51** - Slack Interactions v50 confirmed (slashes in typed title parts -> " - "); Slack test owed |
| 135 | **A new client booked by a non-studio department is typed Internal** (Howard's Slack test 27 Oct ~18:02: Kristine (Business Development) booked Band Recording for Sony Music, not in Airtable -> `Type: Internal`). Book Session's Check Conflicts decides the type from the client record, else the booker's department - Marketing, BD, P&C, IT, Management, Finance and Video Post -> Internal - even when a client is named. Proposed: a client named but not in Airtable -> client work (Advertising, or Entertainment for Localization), the department fallback only when there is no client | **Decided 28 Oct (Howard): a new client is client work** - **Imported 28 Oct ~10:16-10:18** (Book Session v124, Move v41, Slack Interactions v51 - confirmed); Slack test owed |
| 136 | **Atmos Mixing (renamed from Localization Atmos Mixing in Airtable, 28 Oct - every department) never got its own form** - Read Step 1 had no Atmos rule, so the Atmos form (Project title or code + engineer, Studio C) never showed; the old name got the Localization form, the new one would get the studio form (client, arranger). Also main's Session Types list and Book Session's type order used the old name | **Built 28 Oct** - Slack Interactions v51 (Atmos form from step 1, a required Department: Localization / Audio Post / Music, set to the booker's own), Book Session v124, main v285 - **imported 28 Oct ~10:16-10:18, confirmed**; Slack test owed |
| 137 | **Hand-made bookings at launch** (Howard, 28 Oct): a booking made by hand in Google Calendar (no `ref:`, `Booked by:` or `SType:`, e.g. NET-BONJOUR6, M7 - Letty) still blocks its rooms (rooms are read from the room resources), but is in nobody's My bookings, gets no reminders, can't be changed / cancelled in Jessie, and can't be asked for - an M booth hold needs only who holds it, a studio booking also its type (priority). Proposed, no backfill: who from `ref:`, then `Booked by:`, then an M booth title's name ("M7 - Letty") in Bookers, then the event's creator email in Bookers Email / Alt email (Jessie's own are created by calendar@; a creator is sometimes a coordinator - M4 - Ate Weng was created by tel@); backfill `SType:` only for standing holds / long series where priority matters (Apps Script, as 23 Sep). Also: Room Availability counts a room that declined an event as taken (ISR - P4ALL, all rooms declined) | **Decided 28 Oct (Howard): a backfill after the formal launch, no code build.** An Apps Script (as 23 Sep) writes Jessie's first line (`Booked by: … \| ref: U… \| Type \| Dept`, then `SType:`) on every booking from launch on with no `ref:`, and moves any existing description text under `Notes:` (people are read from the first line only); recurring bookings set once on the series. First a read-only list for review (who from the M booth title name or the creator email in Bookers; unclear ones, e.g. M4 - Ate Weng by tel@, filled in by Howard), run on one event first. A description-only edit by script sends no update emails (CalendarApp / `sendUpdates: none`); whether the Google Calendar Slack app posts on it is unchecked - the one-event run shows it. Events organised outside the shared calendar may not be editable from it - the list flags them. Re-run (or a daily trigger) if hand bookings continue. **DONE 29 Oct ~18:10 PHT (after the flip):** the review list agreed, then an Apps Script (kept out of the repo - it lists staff and their bookings) wrote the first line on all 40 hand-made bookings from 29 Oct to 30 Jan (32 one-offs + 8 series; preview 40 / not found 0, runAll Done 40), existing text kept under `Notes:`, description only; read back from the calendar - every booking tagged except the 2 Envoy copies (left out on purpose) and one booked by hand after the list (tagged by hand). Bookings made by hand from now on are untagged until the next run. **Run 3, 1 Dec:** 12 hand-made bookings (9 one-offs + 3 series) tagged, read back - 0 untagged to 1 Mar but one company invite left out on purpose; lines carry `team:` when a title's initials are someone else's (PENDING 161). **Decided 29 Oct (Howard): the backfill stays manual - maybe weekly, and only after asking Howard first; nothing automated (no daily trigger, no self-running script).** |
| 138 | **One-room types at a taken time are a guess** (Howard's Slack test of SI v51, 28 Oct): Atmos (Studio C) / Van Recording (Studio M) said only "Studio C is taken then" | **Imported 28 Oct ~10:32** - Slack Interactions v52 confirmed (that room's bookings that day under the notice; "M6 · Marketing" in Booked – ask to use); Slack test owed |
| 139 | **Questions about what the rooms have go unanswered** (Howard's Slack test 28 Oct ~10:31: "what rooms have symphony?" -> only "Use Book a room or My bookings below.") - the AI cannot see Equipment / Workstation / Paired with / Capacity, and Build Reply threw away a whole answer that ended with a booking question | **Built 28 Oct** - main v286 (`scripts/build-main-v286.py`, sim-room-facts 72): answered in code from the cached Airtable fields; the details in the prompt only for room / gear messages; Build Reply keeps the answer. **Imported 28 Oct ~12:09** (confirmed); Slack test owed |
| 140 | **Two rooms asked about, one answered** (Howard's Slack test of v286, 28 Oct 1:40 PM: "is studio f and c free tomorrow?" -> "✅ Studio C is free all day.", F only in the free list) - which rooms Room Availability is asked about was the AI's choice; a room booked all day would have been left out of the answer | **Built 28 Oct afternoon** - main v287 (`scripts/build-main-v287.py`, sim-asked-rooms 66): the rooms typed (two or more) go to Room Availability whatever the AI passes; one room or none as before. **Imported 28 Oct ~13:51** (confirmed); Slack test owed |
| 141 | **One project in several studios can't be one booking** (Howard, 28 Oct): the form offered one studio and one vocal booth, so it took duplicate bookings; on Change a second studio was read as a holding room and could be dropped | **Built 28 Oct afternoon** - Slack Interactions v53 + Reminders v8 (sim-multiple-rooms 65): "+ Multiple studios" / "+ Multiple rooms" on Book and Change, every room on one calendar event; Vocal booths a multi-select. **Imported 28 Oct ~14:12** (both confirmed). Slack test 28 Oct: picks lost when step 2 came back with a problem -> **SI v54 built** (picks kept on every path back; Change keeps every room). **Imported 28 Oct ~14:24** (confirmed). Slack test: every pick kept, the Note lost on the DM's Continue booking -> **SI v55 built** (the note on the button). **Imported 28 Oct ~14:31** (confirmed); Slack test owed |
| 147 | **Room Check's "room turned this booking down" DM never arrived** (29 Oct ~18:15, after the flip): an M4 booking was declined by the room and removed (Log: ROOM_DECLINED "M4 declined; removed"), but the booker got no message - Slack has no record of it. The DM is built correctly offline (to the booker's `ref:`); Send DM continues on error, so the failure was silent. Needs the Room Check execution from that time (Send DM's output: `ok:false` and the error) | **Built 20 Nov** - Room Check v4: a refused DM sends an alert to the ops channel with the booking, the booker and Slack's error (the 29 Oct run itself was never read). **LIVE 20 Nov** (before / after MATCH) |
| 148 | **A room booked from someone's own calendar is invisible to Jessie** (29 Oct): "M4 - Ate Weng" (30 Oct, all day) was booked from a personal calendar by inviting the M4 room - it is on M4's own calendar, not on KDC Bookings. Room Availability and Book Session read KDC Bookings only, so Jessie offered M4 as free; the room declined and Room Check removed the booking. Of M1-M4 for the following month, this was the only one. **Built 3 Nov (Howard's go): Room Availability v25 + Book Session v125** (`scripts/build-outside-bookings-3nov.py`, sim-outside-bookings 24) - both read the rooms' own calendars (free/busy); time busy there that no KDC booking covers is "Booked outside KDC Bookings" (taken, never requested); a failed read changes nothing. **Both live 4 Nov** (Room Availability v25 ~13:13; Book Session v125 after-download 13:38 MATCHES); Slack test owed. Before that, rooms had to be booked on KDC Bookings for Jessie to see them (worth saying when onboarding Localization) | **Live 4 Nov**; Slack test owed |
| 149 | **The Localization coordinator's first week** (3 Nov, passed on by Howard): "book studio 1 and a" filled Studio 1 only; a phone shows a multi-select's picks as "2 items"; "You can close this window" during the series date check (closing lost it); bookings far ahead hard to find ("my bookings for november next year" listed this November); My bookings' headline; Studio E now a vocal booth in Airtable (paired for Localization Dubbing) but refused by Book Session unless Post Processing. Checked, nothing to build: My bookings includes bookings someone is tagged on (`team:`); the new Airtable initials (JP, KC) are read live, nothing hard-coded | **Built 4 Nov** - main v289, Slack Interactions v64, Book Session v126 (`scripts/build-main-v289.py`, `build-slack-interactions-v64.py`, `build-book-session-v126.py`; sim-loc-feedback 69). **Imported 4 Nov ~13:41-13:42** (all three: before MATCH, after MATCH, ids checked, none deactivated; sim-loc-feedback 69 on the downloads; switches OK: LAUNCH); then main v290 (Studio M note) and SI v65 (taken booths named), LIVE ~13:51. Slack 4 Nov: "studios a and 1" -> Studio 1 + Studio A and the new headline / Jump to a date work; the rest owed - `docs/qa/slack-tests-owed-2026-11-04.md` A |
| 150 | **Series: no 16-date cap, faster checks, a review screen** (3-4 Nov): the cap becomes six months' worth, with "You're about to book N appointments" from 20 dates; the per-date checks (~3 s a date) and per-date bookings get slow at that size; Howard: a review screen where a date that is taken can be changed before booking ("C"). One design for the three - `docs/eod/EOD-2026-11-04.md` *Series by design* | **Built 4 Nov** (Howard: go) - Room Availability v26, Book Series v9, Slack Interactions v66 (`scripts/build-room-availability-v26.py`, `build-book-series-v9.py`, `build-slack-interactions-v66.py`; sim-series-span 17, sim-series-review 35). **Imported 4 Nov ~14:30-14:33** (all three: before MATCH, after MATCH, ids checked, none deactivated; sim-series-span 17 and sim-series-review 35 on the downloads; switches OK: LAUNCH). Slack 4 Nov (NET-TESTT): the review right against the calendar; fixed the same day - Book Series v10 (a later time ended at midnight, LIVE ~14:44), Book Series v11 + SI v67 (a moved date can be changed, LIVE ~14:52-14:57). Owed: Book all with a changed date, the DM, 20+ dates - `docs/qa/slack-tests-owed-2026-11-04.md` A2. Booking itself is still one Book Session per date (in the background, DM at the end) - making that parallel is the follow-up |
| 151 | **Calendar colours by department** (Howard, 4 Nov; new bookings only, no backfill): Localization cobalt, Audio Post blueberry, Music amethyst, M booths basil, celebrity bookings tomato, no department / several departments their own colours, the rest any. Google's event colours are a fixed 11 - cobalt and amethyst are calendar colours, not event colours | **Built 4 Nov** (Howard: go, Peacock and Grape fine) - Book Session v127 + Move v43 (`scripts/build-book-session-v127.py`, `build-move-booking-v43.py`, rule `scripts/jessie_colour.py`; sim-colours 26). **Imported 4 Nov ~15:12** (both: before MATCH, after MATCH, ids checked, none deactivated; sim-colours 26 on the downloads); Slack test owed - book one of each kind and check the colours |
| 152 | **Skip step 1 when the typed request is complete** (exploratory, from the Localization feedback): date, time and booking type all typed -> straight to the free rooms, with a way back to change the date / time | **Built 4 Nov** (Howard: go) - Slack Interactions v68 (`scripts/build-slack-interactions-v68.py`, sim-skip-step1 18): a complete Book a room goes straight to the free rooms; step 2 has Change date or time. **Imported 4 Nov ~15:33** (before MATCH v67, after MATCH, id checked, none deactivated; sim-skip-step1 18 on the download). **Slack-tested 4 Nov (passed)**; v69 shortened the wait line |
| 153 | **Several engineers / arrangers on one booking** (Howard, 6 Nov): the Engineer and Arranger dropdowns took one person; the title's initials one each. Decided: multi-selects outside Localization (one engineer there), title "HL AEG x MV", every engineer / arranger told and reminded | **Built 6 Nov** - Book Session v128, Slack Interactions v70, Reminders v10, Open Consent Request v15, Request Messages v7 (`scripts/build-book-session-v128.py`, `build-slack-interactions-v70.py`, `build-engineer-lists-6nov.py`; sim-several-engineers 21). **Imported 6 Nov ~15:58-16:00** (all five: before MATCH, after MATCH, ids checked, none deactivated; sim-several-engineers 21 and test-consent 25 on the downloads; switches OK: LAUNCH). Slack 6 Nov 4:12 PM: "TWO-ENG TEST / HL AEG" booked right; a typed "engineers howard and eli" pre-filled Howard only -> **main v291 built** (typed lists read); on a phone a one-pick multi-select reads "1 selected" -> **Slack Interactions v71 built** (one engineer dropdown + "Add more engineers"; arrangers multi with a Picked: line from one pick; Music one engineer). **Both LIVE 6 Nov ~16:27** (before / after MATCH). Then Slack Interactions v72 ("Multiple engineers" / "Multiple studios" ticks), LIVE ~16:37 - too slow in use (each tick a round trip): **Slack Interactions v73 built** - back to v70's fields (engineers multi-select except Localization, studios list without a tick) with the Picked: line from one pick, **LIVE ~16:41** (before / after MATCH). Picked: line on people / studios redundant (Howard) -> **Slack Interactions v74 built** (no Picked: under Engineer / Arranger / + Multiple studios); then booths / holding rooms too - each pick loaded the form -> **Slack Interactions v75 built** (no Picked: lines, no multi-select sends its picks; includes v74); **LIVE 6 Nov ~16:51** (before / after MATCH) |
| 154 | **A real booking cancelled after a typed cancel** (12 Nov, Music): "cancel my booking on nov 12 2028" (meant: a test booking on 1 Nov 2028) was answered "I couldn't find a booking of yours on Sun, Nov 12 from today on." - no year, and 12 Nov was today - and within the minute the same day's real Likha booking (2-4 PM, booked 9 Nov) was cancelled with a button (Booking Log 11:54, done by the booker). Also found: the typed search reached only 61 days ahead, so the 2028 booking could never be found. Details: `docs/eod/EOD-2026-11-12.md` | **Built 12 Nov** (Howard: no cancelling from typed text, and the other fixes) - main v292 (`scripts/build-project-jessie-v292.py`, sim-no-typed-cancel 14): a typed cancel points to My bookings with no card; the year on dates not in this year; the typed change search reaches the date typed. **LIVE 12 Nov ~18:10** (before / after MATCH, id checked); Slack test owed (type "cancel …" -> the My bookings line); then the Likha booking re-made (if still wanted) and the 2028 test booking cancelled |
| 155 | **Bookings made by hand don't show in My bookings** (19 Nov, the Music coordinator books studios by hand in Google Calendar, often for others): My bookings counted only `ref:` / `team:`, and Cancel / Change refused a booking with no `ref:` ("has to be cancelled by hand"). Google records the event's creator; Bookers has Email / Alt email (her calendar account is the Alt email) | **Built 19 Nov** - Slack Interactions v81, main v293, Cancel v35, Move v44 (`scripts/build-creator-owner-19nov.py`, sim-hand-made 27): an event created by one of the person's emails is theirs - listed, cancellable, changeable; Move writes `ref:` on the replacement. **LIVE 19 Nov ~14:15** (all four before / after MATCH, ids checked); Slack test owed. Reminders: **Reminders v11 built 19 Nov** (`scripts/build-reminders-v11.py`, sim-reminders-hand-made 6) - the creator gets the reminder too; **LIVE 20 Nov ~14:05** (before / after MATCH) |
| 156 | **A booking refused for an event with no room on it** (15 Nov, a Localization series VSI-TRES, Studio 2 + B, 24-28 Nov): "New Event" (24 Nov 9-10 AM, made by hand, no room / location / description) made Book Session refuse UNVERIFIABLE, shown as "Couldn't check the calendar. Press Book again in a moment." - retrying could never work; the booker gave up and booked by hand at 18:09 | **Built 19 Nov** - Book Session v130 (no refusal when every room was read on its own calendar), Slack Interactions v81 (UNVERIFIABLE names the event). **LIVE 19 Nov ~14:15** (before / after MATCH). "New Event" itself is still on the calendar - its owner can delete it |
| 157 | **Typed booking requests from the Localization coordinator's week** (12 / 15 Nov, Turn Log): "dec 9 to 25" / "december 9 to 25" / "november 24 to nov 28" - a date range - came out as no date or "from Thursday, November 12" (today); "every wed to fri" as "Every Wednesday and Friday" (Thursday lost); the same message sent again got "I can only help with bookings."; a Localization code shown as Project, Code and Client at once | **Built 19 Nov** - main v294 (`scripts/build-project-jessie-v294.py`, sim-typed-ranges 19): spans and day ranges read, "days:" lists a series, a resent request re-offered, the code once, "engr" = engineer. **LIVE 19 Nov ~14:43** (before / after MATCH); **Slack-tested 19 Nov (passed)** |
| 158 | **Post Processing renamed Multimedia Post** (Airtable Session Types, 20 Nov; Post Mixing unchanged). Every rule written for Post Processing named it in code - Studio E only for it, its own fields (Booker, Who is it for?) and title, no client lookups, the Lavender colour; department **Marketing** (Howard - its Airtable role Multimedia Specialist mapped to no department, so bookings had none) - so with Airtable already renamed, a Multimedia Post booking in Studio E was refused ("Studio E is only for Post Processing") and the form did not offer Studio E for it. Also (Howard, same day): Bookings first in What's it for? | **Built 20 Nov** - Slack Interactions v82, main v295, Book Session v131, Move v45, Book Series v12, Room Check v3 (`scripts/build-multimedia-post-20nov.py`, sim-multimedia-post 33). New titles "MULTIMEDIA POST - …"; old "POST PROCESSING - …" titles still read and kept on change. **LIVE 20 Nov ~14:02-14:05** (SI v82, main v295, Book Session v131, Room Check v3: before / after MATCH; Move v45, Book Series v12 too); **Slack-tested 20 Nov (passed)** |
| 159 | **Events with no room booked on them blocked bookings** (20 Nov, after John's "New Event"): Jessie read a room as taken from its resource on the event **or** the location text **or** the first words of the title, and counted a resource that had declined. From 20 Nov on: "New Event" (24 Nov, no room), "Studio F session" (20 Nov, Studio F declined), "test booking" (21 Nov, M2 declined), "Hit Productions Christmas Party 2026" (17 Dec, location only). Howard: an event without a room resource booked should not block at all | **Built 20 Nov** - Book Session v132, Room Availability v27, Move v46 (`scripts/build-20nov-round2.py`, sim-rooms-booked 25): a room is held only by its resource on the event, not declined; each room's own calendar (free/busy) still catches a room really held (own-calendar / Envoy bookings). **LIVE 20 Nov** (before / after MATCH, ids checked); **Slack-tested 20 Nov ~14:42 (passed)** - Studio 8 booked 24 Nov 9 AM-12 PM over "New Event" (9-10 AM) |
| 160 | **Before the commercial roll-out (S&A, BD, Marketing - 23 Nov): their typed requests and bookings reviewed** (20 Nov). Typed: "an m booth" with no number got no type (and "all day" became 12:00 AM - 11:59 PM); "mon to fri next week" / "every day next week" kept one date or had no end; "for a client presentation" made the client "Presentation". Not code, for a decision: (a) the Monday reminder lists standing holds every week (KATHA - S&A, SALIN - BD, M-booth holds - since Reminders v11 also the hand-made ones; next Monday 1-6 per person); (b) PENDING 118 - cancel / change a whole repeating booking - matters most to this team (standing weekly meeting and booth holds); (c) Jessie's bookings carry no guests, so a meeting's invitees are still added in Google Calendar - which stops working if the calendar goes view-only (PENDING 143) | **Built 20 Nov** - main v297 (`scripts/build-project-jessie-v297.py`, sim-commercial-typed 14). **LIVE 20 Nov** (before / after MATCH). Then main v298 (an M booth with no times typed is All day - Howard), **LIVE 20 Nov** (after MATCH). (c) decided 20 Nov: guests on meetings and events only; outside emails allowed; a guest in Bookers gets a Slack DM and the Google invite, anyone else the invite only - **built 20 Nov** (`scripts/build-guests-20nov.py`, sim-guests 49): Slack Interactions v83, Book Session v133, Book Series v13, Move v47 (guests kept on a change), Cancel v36 / Room Check v5 (guests told), **LIVE 20 Nov evening** (all six before / after MATCH), Slack test owed. (a) decided 20 Nov: the Monday reminder keeps listing standing holds - no change. Slack-tested 20 Nov (Slack message + email received). Guests typed in the first message: main v299 (built 20 Nov). Not in it: editing guests on Change, guests on a room request ("Booked - ask to use") once it is placed. (a)-(c): `docs/design/series-and-guests.md` |
| 161 | **A booking made by hand for someone doesn't show in their My bookings** (24 Nov): a coordinator made "ATE / Client / HL" in Google Calendar for an engineer; since PENDING 155 a hand-made booking belongs only to its creator, so it showed in the coordinator's My bookings, not the engineer's. Decided 24 Nov: the title's initials count, **only on events Jessie did not make** (no `ref:`, no `team:`) - Jessie's own bookings keep their own fields, so the standard of booking through Jessie is unchanged; option (b) - the initials' owner may also change / cancel it, and gets its reminders when nobody is named on it; shared initials (two people have LS) go to the one with Client Booking authority - no Airtable change | **LIVE 1 Dec ~10:24-10:28 PHT** (Cancel v38, Move v50, Reminders v12, Slack Interactions v88, main v301 - all before / after MATCH, ids checked; Slack test owed). **Built 24 Nov** - Slack Interactions v88, Cancel v37, Move v49, Reminders v12, main v301 (`scripts/build-initials-24nov.py`, `scripts/sim-initials.js` 55): only a last title part after " / " or " | " that is all initials counts ("M1 - Rico", "SALIN - MUSIC DEPT" never); the creator is told when the engineer changes / cancels it, and Move's replacement keeps both ("Booked by: creator | ref | team: engineer"). Import order: Cancel, Move, Reminders, Slack Interactions, main - **since 1 Dec Cancel v38 / Move v50** (they include v37 / v49 and fix the Booking Log's "Invalid Date" on cancelled rows); Slack test owed |
| 162 | **Room schedule questions answered by the AI** (30 Nov - 1 Dec): "who is booked at M6 per day this week" - the AI read the calendar and said the M6 hold "doesn't show a named individual" (its `ref:` names the holder); "can you show all bookings" (twice) - a long question about timeframe and scope; the answers ("Show all bookings today", "today until 3 weeks from now") - a booking offer for today. Decided 1 Dec (Howard): answered in code, not by the AI; "show all bookings" with no room means the person's own bookings; no dates = the rest of this week; at most 31 days, split over messages; everyone sees every booking's title and Booked by (as Room Availability and the calendar already show) | **Built 1 Dec** - main v302 (`scripts/build-main-v302.py`, `scripts/sim-schedule.js` 48): Schedule Check / List Schedule / Schedule Reply after Mine?, Mine Check takes "show (all) bookings" and relative ranges, a new date range after a list updates it, Form Offer leaves list questions alone. **LIVE 1 Dec ~14:22 PHT** (before / after MATCH, id checked, none deactivated); Slack test owed. Then main v303 (Howard: "show ALL bookings" = a month; `scripts/build-main-v303.py`, sim-schedule 56): today to the same day next month, a long list split over messages (20 a message, at most 100; was the first 20 only). Not literally every booking - standing holds recur with no end. **LIVE 1 Dec ~14:29 PHT** (after MATCH); Slack test owed |
| 163 | **Maintenance (IT) as a booking type, before it is in Airtable** (Howard, 2 Dec): Session Types can't be edited in Airtable for now, so it has to work without the row and keep working once it is added. Decided: every room; title "[ROOM] - MAINTENANCE"; under Bookings with one "Choose a room" multi-select (no recommendations) and the Note; everyone sees it; a taken room stays taken | **Built 2 Dec** - Slack Interactions v89 + Book Session v135 (`scripts/build-maintenance-2dec.py`, `scripts/sim-maintenance.js` 40). **LIVE 2 Dec ~11:04-11:05 PHT** (Book Session v135, Slack Interactions v89 - before / after MATCH, ids checked; Howard checked it in Slack). Then (Howard): "Already booked – Ask to use" in Choose a room, and Tel added Maintenance to Session Types (2 Dec, no other columns) - **built** Slack Interactions v90 + Book Session v136 (`scripts/build-maintenance-ask-2dec.py`, sim-maintenance 54): every booked room with one booking by someone else (or a standing M-booth hold) can be asked for, by anyone; one room per request; the code copies of the type taken out. **LIVE 2 Dec ~11:19 PHT** (before / after MATCH, ids checked). Then Slack Interactions v91 (Howard's check): "Taken then" names every booked room, the request line removed, "all day" / no repeated room in the ask labels - **LIVE 2 Dec ~11:25 PHT** (after MATCH). A booking made by hand with no description ("M2 - GM") cannot be asked for - nobody to ask on it; asking its creator (Bookers Email / Alt email, as PENDING 155 does for ownership) would need Room Availability, Book Session and Slack Interactions. Then Book Session v137 (Howard's test: "Engineer: Howard Luistro" on his Maintenance booking - the v71 self-engineer rule): no engineer on a Maintenance booking - **LIVE 2 Dec ~11:32 PHT** (after MATCH). Then Slack Interactions v92: the ask list labels every booking by its title (Jessie's own bookings showed their session type) - **LIVE 2 Dec ~11:38 PHT** (before / after MATCH). Then Slack Interactions v93: Maintenance titles with commas and the studios together ("STUDIOS 7, 8, F, SALIN - MAINTENANCE") - **LIVE 2 Dec ~11:44 PHT** (before / after MATCH). Typed "maintenance" in a DM works since the Airtable row (main reads the types from it). Not in it: a changed Maintenance booking keeps Move's colour rule (Graphite unless it is only M booths or a conference room first) |
| 164 | **Patchbay instead of Google Calendar** (Howard, 2 Dec): the goal is not to look things up in GCal - Patchbay's Studio Board (the company's own board, Cloud Run, reads KDC Bookings) shows Jessie's bookings already. Patchbay keeps its view in the browser (the last view reopens, even after closing the tab) and its address never changes, so a link cannot open a given day or room. Asked of Patchbay's developer (not decided): read the address once on load (e.g. `?view=board&mode=day&date=2026-12-09&room=Studio%205`), open that view, then strip it from the address bar (`history.replaceState`) - or a `#…` part - so their URLs stay as they are. No permissions needed on either side; Patchbay users already have access | **Proof of concept built 2 Dec** - Slack Interactions v94: "🔗 View booking in Patchbay" (the board's address) under the Booked card's GCal link (kept for now). **LIVE 2 Dec ~17:42 PHT** (after MATCH). Then Slack Interactions v95: one line, "🔗 View booking: GCal • Patchbay" - **LIVE 2 Dec ~17:48 PHT** (after MATCH). Then Slack Interactions v96: the same line on the Changed card - **LIVE 2 Dec ~17:58 PHT** (after MATCH). Then v97: no link preview under the Changed DM, and 🗓️ instead of 🔗 on the links line - **LIVE 2 Dec ~18:05 PHT** (before / after MATCH). Next, once Patchbay reads the address: the day / room on the Booked card, a "Studio Board" link in the menu, My bookings, the room schedules (main v302) and the reminders **4 Dec:** Patchbay's developer added a share link (Studio Board -> Share link; opens with no sign-in - a secret) that takes `?booking=<event id>` (the day, the room, the booking's details) or `?day=YYYY-MM-DD&room=<board room name>` (`&view=room`). **Built 4 Dec** - Slack Interactions v98: "Patchbay" on the Booked / Changed cards -> <share link>?booking=<event id>; the link kept only in n8n (Jessie Reference Cache row `patchbay-link`), never in the repo. **LIVE 4 Dec ~16:55 PHT** (before / after MATCH; the row added in n8n). **Slack-tested 4 Dec ~17:01 (Booked card, passed)** - "Patchbay" opened 4 Dec, Studio 7 and the booking's details; the Changed card still to test. **Patchbay issue (for its developer, 4 Dec):** a booking starting before 8 AM PHT (all-day ones too) opens the board on the day before - the day seems worked out in UTC ("M8 - Howard", all day Sat 5 Dec, opened Fri 4 Dec; a `day=2026-12-05` in the link is replaced with 2026-12-04); the details panel is right. Nothing to change in Jessie. Next: the same link in My bookings, the reminders and the room schedules (main v302) **Closed 4 Dec:** Patchbay's developer will not change how the platform works out dates (other departments use it too), so Jessie links to Google Calendar only - Slack Interactions v99 takes every Patchbay link out ("🗓️ View booking in GCal" on Booked / Changed) - **LIVE 4 Dec ~20:53 PHT** (before / after MATCH). The `patchbay-link` row in the Jessie Reference Cache was deleted in n8n (4 Dec); the GCal link Slack-tested ~21:00. |
| 165 | **A change into a taken room offered nothing** (Howard's Slack test, 4 Dec): moving the all-day "M8 - Howard" to a date when M8 was taken came back "⚠️ M8 is taken then." with every M booth in the Room dropdown, taken ones included, and no suggestion. The Change form's room list was never checked against the calendar; Move Booking only reports the one room taken | **Built 4 Dec** - Slack Interactions v100: on ROOM_OCCUPIED, Room Availability is asked about the new time (Room Taken C? -> To RA Change -> Room Availability C -> After Move); the form comes back with "M8 is taken then. Free then: M1, M3, M5 – M1 is picked below." (usual rooms for the type first), only the free rooms in the Room dropdown, taken ones out of + Additional studios / + Multiple rooms; none free -> "No other M booth is free then – pick another date or time."; a room held only by the booking itself is free; a failed read -> as before. **LIVE 4 Dec ~21:08 PHT** (before / after MATCH). **Slack-tested ~21:15 (passed):** "M8 is taken then. Free then: M2, M3, M5 – M2 is picked below.", the dropdown M2 / M3 / M5. |
| 166 | **M booths: ask to use, on Book and Change; only the owner hands a booth over** (Howard, 4 Dec): the Slack test of SI v100 showed no "ask" section for taken M booths - an M booth could be asked for only during a standing hold, and Change could not ask at all. Decided 4 Dec: any one booking in an M booth (hold or one-off) can be asked for, by anyone; Jessie asks its owner; a yes hands it over, **no answer keeps their booking - standing holds too** (before: no answer booked it for the requester); Book and Change both | **Built 4 Dec** (`scripts/build-mbooth-ask-4dec.py`): Slack Interactions v101 ("Already booked – Ask to use" with "M8 · Glenn, all day" on Book; on Change after a taken booth, then "Request sent"), Book Session v138 / Move Booking v51 (the MBOOTH request; Move passes the kind to Open Consent Request), Finalize v12 (the booth's booking cancelled before a move), Consent Sweep v5 (no answer -> EXPIRED), Request Messages v8 (wording; no "I've cleared it with them" on M booth requests - only the owner hands it over). `scripts/sim-mbooth-ask.js` 37. **LIVE 4 Dec ~21:30-21:32 PHT** (all six before / after MATCH, ids checked); Slack test owed. Gaps: a booking with no `ref:` (hand-made, Booked by only) can be asked for on Book but not on Change; an M booth booking that also holds other rooms is cancelled whole on a yes |
| 167 | **"Does Topet have any bookings today?" got a vague, wordy answer** (Howard, 4 Dec; Turn Log row 1732): the model called Find Booking with title=Topet and replied "Nothing titled \"Topet\" is booked today … There is one booking with Topet in the title, but it's past … Topet Concepcion is listed as the booker on *NET - S. I. Mixing / TC* today, 8:00 AM – 5:00 PM in Studio 3." A question about a person (engineer, booker, who it is for) should be answered from Bookers: that person's bookings for the day / time asked, as a short code-written list - no talk of titles | **LIVE 10 Dec ~15:55 PHT - main v306** (after MATCH) (`scripts/build-main-v306.py`, `scripts/sim-person-questions.js` 40): Schedule Check finds the person in Bookers (full name, first name, a "Goes by" nickname, initials typed in capitals; a first name that is also a common word - May, Joy, Mark - only with a capital) in a question about bookings ("does Topet have any bookings today", "is X booked tomorrow", "what does X have this week", "where is X today", "may booking ba si X bukas"); Schedule Reply lists their bookings in code, read-only - made (ref:), on (team:), engineer / arranger, made by hand (creator), initials on a hand-made title - time, room, title, their part ("engineer", "booked by Y"), never the note; up to 3 people; a shared first name -> "Which X?" with the full names; "tomorrow?" / "what about Y?" follow on; no date = the rest of this week. Booking requests, changes, rooms and my bookings unchanged. Slack-tested ~16:40 (a person's day: passed); the follow-ups not yet tried |
| 168 | **Bookers has staff who have left** (Howard, 9 Dec): the current staff list (the "Members" board, 9 Dec) has 53 people in 8 departments; Airtable Bookers has 58 rows, so some are retired staff. Jessie still offers them as engineers, guests and "Who is it for?", and counts them in reports. Also some departments differ from Bookers (e.g. a Finance booker now under S&A, P&C now Finance & Admin). Fix: compare Bookers to the board and mark the leavers in Airtable (only Tel has Airtable access since 2 Dec); confirm the list with Howard first, never delete rows | Open - after the usage report |
| 169 | **A change that keeps the room at an overlapping time can be declined by the room** (found 9 Dec in the usage report): Move creates the changed booking before deleting the original, so for a moment the original still holds the room. Studio F declined "OUTSIDE PROJ - 1Z Entertainment" on 8 Dec ~16:23 PHT (a hand-made booking for 9 Dec 1-3 PM changed through Jessie to 1:30-5:30 PM, same room); the original was then deleted, leaving the booking with no room, and Room Availability called Studio F free that afternoon. Any booking can hit this, not only hand-made ones, in rooms that decline clashes. Fix (Move v52): when the room stays and the times overlap, update the original event in place (PATCH: times, title, description, attendees, colour) instead of create + delete; keep create-before-delete for a room change. Not delete-first: a failure in between would lose the booking | **LIVE 10 Dec ~15:34 PHT** - Move Booking v52 (`scripts/build-move-v52.py`, `scripts/sim-in-place-cancel-timing.js`): the rooms kept at an overlapping time -> the original updated in place (PATCH, same event id, no delete); anything else created then deleted as before. Only timed bookings the KDC Bookings calendar organizes (hand-made ones are). Imported (before / after MATCH); Slack test owed: change a booking to an overlapping time in the same room - the room stays accepted, the event id stays |
| 170 | **Cancellations are not timed** (Howard, 9 Dec, from the usage report): the Jessie Timings data table has running figures for show free rooms, book, change and repeating bookings, but none for cancel, so the report could not say how long a cancel takes. Fix: Slack Interactions writes a `cancel` row to Jessie Timings (button tap -> Cancelled card), the same way Book and Change do | **LIVE 10 Dec ~15:35 PHT** - Slack Interactions v104 (`scripts/build-slack-interactions-v104.py`): Timing Sample after Update Cancelled, scenario "cancel" (tap -> Cancelled card, only when it worked), fallback 10 s; the first cancel adds the row. Imported (after MATCH); Slack test owed: cancel one booking and check the Jessie Timings data table for a cancel row |
| 171 | **The day layout is cluttered** (Howard, 10 Dec, on a "free today" answer): every part-booked room on its own line with the same words ("⚠️ Studio 1: booked 9:00 AM – 9:00 PM, free the rest of the day."), hard to scan. Decided: option B, a two-column grid - one "⚠️ *Booked* – free outside these times" heading, each room as *Studio 1* / 9 AM – 9 PM, short times in the grid only | **Built 10 Dec** - main v304 (`scripts/build-main-v304.py`, `scripts/sim-day-grid.js` 20): Build Reply only, Room Availability unchanged. **LIVE 10 Dec ~13:40 PHT** (after MATCH); seen working in Slack ~13:46. Done |
| 172 | **An availability question about a group or named rooms showed every room** (Howard's Slack test, 10 Dec ~13:46): "what m booths are free today? i'd like to bok one" and "is m2 available today" were answered with Room Availability's all-rooms day layout - M booths held all day left out (that layout lists only part-booked rooms), nobody named. "If I ask about M booths, just show me M booths - same for studios, conference rooms and other groups." Decided: a room board, in code | **LIVE 10 Dec ~15:10 PHT** - main v305 (`scripts/build-main-v305.py`, `scripts/sim-room-board.js` 52): Schedule Check sends an availability question naming rooms or a group (M booths, studios, vocal booths, conference rooms, all rooms; singular too) to the board - only those rooms, Free all day, Booked two across with who (Booked by / ref:, else the title), all-day holds included, rooms booked outside KDC Bookings from each room's free/busy (new node Board Free Busy); no date = today, at most 7 days; a group with a time adds "Free 1 – 3 PM"; "tomorrow?" / "what about studios" next shows the board again; Book a room opens the form on that day. A named room with a time typed stays with Room Availability. Also the all-rooms grid grouped Studios / M booths / Rooms. Imported (before / after MATCH); Slack-tested ~15:16 (passed). Done |
| 173 | **No Book a room in My bookings** (Howard, 10 Dec): after checking My bookings the next step is usually booking, and the My bookings message opened from the button had only Change / Cancel per booking and the week's navigation | **LIVE 10 Dec ~15:10 PHT** - Slack Interactions v103 (`scripts/build-slack-interactions-v103.py`, `scripts/sim-my-book-button.js` 12): a green Book a room on its own row at the end, below the date navigation (stays through Previous / Next / Jump and on an empty week). Imported with main v305 (before / after MATCH); Slack-tested ~15:16 (passed). Done |
| 174 | **A booking declined because the room was taken from a personal calendar** (usage report 9 Dec: 12 Nov, Studio 6 - Jessie booked it, the room declined, a booking made in someone's own calendar held it). Book Session reads every room's free/busy before booking since v125 (PENDING 148), so either free/busy missed it or the personal booking was made after Jessie's check | To look into: the 12 Nov Booking Log row (ROOM_DECLINED) and the other event's created time from the room's calendar; if it came first, why free/busy said free. Room Check already deletes and tells the booker, so nothing wrong is left on the calendar |
| 175 | **Typed questions that missed on wording** (usage report 9 Dec: 10 of 99 typed replies). Checked 10 Dec through main v305's nodes: "Is studio F free tomorrow?" and "Ang available conference room?" now answered (v305's room board); missed: "change my booking to whole-day in M7" (twice - searched for a booking named "whole-day"), "Meron bang apogee sa studio F?", "is there a symphony in studio 8?", "may symphony ba sa studio 8?" (the AI listed every piece of equipment) | **LIVE 10 Dec ~15:55 PHT - main v306** (after MATCH) (with 167; `scripts/sim-person-questions.js`): Change Offer reads whole / all / full day (and "buong araw") as the new time - all day on the Change form - and leaves those words out of the title search; Facts Check takes "meron / may … (ba) sa <room>" and "is there a … in <room>" as a one-room gear question ("Airtable doesn't list *apogee* for *Studio F*." / "*Studio 8* has symphony:" first). Also "bukas" / "ngayon" in schedule and person questions, and "may" as Tagalog not the month. Import + Slack test owed |
| 176 | **Studio M bookings in #studio-m** (Howard, 10 Dec, before the van roll-out): the channel's Calendar Bot (Zapier, polls ~10 min; "New Studio M Booking" on a new or changed event with Studio M's room booked) posts the event description as it is, so a Jessie booking showed Jessie's machine line (Engineer | Booked by | ref: | team: | Type | Dept, SType); a cancel through Jessie was never said there (the bot only posts a cancel when someone reacts ❌); and Van Recording could not be All day, needed an engineer ("Who's the engineer?") and had no hint for the location / call time / contact | **LIVE 11 Dec ~15:46-15:49 PHT** (all eight: before MATCH, after MATCH, ids checked, none deactivated; sim-studio-m 93 on the downloads) - **#studio-m test owed**. **The live test (~15:58-16:05) found three things, LIVE 11 Dec ~16:12-16:14 PHT, #studio-m re-test owed** (Move v54, Book Session v140, Reminders v14, main v308, Slack Interactions v106 - all before / after MATCH); the re-test (~16:18) found the Booked card's Change button still without the note - Slack Interactions v107, LIVE ~16:26 PHT. **Then (Howard, ~16:45): the Zapier Calendar Bot is being switched off - Jessie does all of #studio-m's posts** (no calendar watcher: Google Calendar booking is being stopped): Room Check v6 posts each new Studio M booking in the bot's layout, Move v55 / Cancel v40 tag the van crew - LIVE ~17:27-17:28 PHT (before / after MATCH); the zap to be switched off, #studio-m test owed. Until Google Calendar booking is blocked, a hand-made Studio M booking is announced by nobody once the zap is off: the bot ran the description's lines together (now `<br>`), the title should start "STUDIO M - " (Howard), and the Change form opened with an empty Note (the note was kept, but read as lost - now filled in; a cleared note is taken off; a van's engineer optional on Change too) (`scripts/build-studio-m-round.py`): a Studio M booking's description is only "Booked by: <name>" and the note as typed; Jessie's line and the session type go in the event's private properties (`jline`, `jstype` - invisible in Google Calendar and to Zapier), and every reader reads them first (`__jd`), so My bookings, reminders, ownership, notices and schedules read a Studio M booking exactly as before. Book Session v139 (Studio M created by an HTTP call, Create Event M - the Google Calendar node cannot set private properties; every other booking unchanged; a van with no engineer is booked, titled "PROJECT / Client"), Move v53 (the replacement written the same way; a changed Studio M booking said in #studio-m), Cancel v39 (a cancelled one said in #studio-m), Slack Interactions v105 (Van Recording: All day, engineer optional, the Note's hint), main v307 / Reminders v13 / Room Availability v28 / Find v9 (readers only). No Zapier change. Tests: `node scripts/sim-studio-m.js` 93, `./scripts/test-studio-m` (every sim with every event written the Studio M way: same output), every sim and test-nodes the same as on the previous builds. Not done: a Pencil booking tick (write it in the Note), Lobby events (the bot posts those too). **Status (11 Dec ~18:00 PHT):** the Zapier bot is off (~17:50); Jessie posts everything - Room Check v8 (new booking: bold title, Date, Time span, Booked by, the note), Move v57 (Previously / Now, Changed by, the note), Cancel v41 (Cancelled by), the van crew tagged on all. Owed: a last #studio-m pass on the final posts; the "monitor this thread" line kept or not; block Google Calendar booking of Studio M (no watcher - hand-made bookings are not announced) |
| 177 | **GCal access is closing - meetings and events need what people used GCal for** (Howard, 14 Dec): RSVP to a meeting, a Google Meet link, being told when a meeting is changed or cancelled (and asked again on a new date or time, as Google does) | **The booker kept Attending on a change (Howard, 14 Dec), LIVE ~14:01 PHT** (Move v63, before / after MATCH; live test owed): Google resets every answer when a meeting's date or time changes in place - Move v63 sets the booker back, quietly (`scripts/build-booker-attending.py`; gotcha 54). **The guests' GCal link (Howard, 14 Dec), LIVE ~13:47 PHT** (both before / after MATCH): every guest message (invited, changed, invited on Change) gets "View booking in GCal" above the Meet line - the guest's own copy of the event - and no meet.google.com preview box - Slack Interactions v112, Move v62 (`scripts/build-guest-gcal.py`). **The booker on their meeting (Howard, 14 Dec), LIVE ~13:36 PHT** (all four before / after MATCH; live test owed: a meeting with no guests is in the booker's own calendar as Going, no email): a meeting's / an event's booker is added to the event as a guest, already Attending (on their own calendar with the Meet link once GCal access closes); kept out of the Change form's Guests and told once - Book Session v142, Slack Interactions v111, Move v61, Cancel v43 (`scripts/build-booker-guest.py`, `node scripts/sim-booker-guest.js` 28). **First live test 14 Dec ~13:10 PHT** (Howard): the Meet was made, but a change to a time that did not overlap lost it (Move made a new event; Google dropped the copied Meet), a second change opened with "What's it for?" empty, the wording / order of the Meet line; and invited meetings were missing from My bookings - **Slack Interactions v110 + Move v60 LIVE ~13:20 PHT** (before / after MATCH; re-test owed: a Meet booking changed to a non-overlapping time keeps its link, a guest's RSVP, My bookings as a guest) (`scripts/build-meet-fixes.py`, `node scripts/sim-meet-fixes.js` 32). Before that, **LIVE 14 Dec ~13:01-13:02 PHT** (every before / after MATCH): Book Session v141, Book Series v14, Move v59, Cancel v42, Slack Interactions v109 - see VERSIONS. **Live test owed:** a meeting with Create Google Meet ticked (KDC Bookings may not be allowed to make Meets - then the booking fails) and a guest tapping Attending (Google may not keep an answer set for a guest - the message says so) (`scripts/build-rsvp-meet.py`, then `scripts/build-guests-change.py`: guests edited on Change, filled in with who is invited - Howard, 14 Dec; v108 / v58 folded in). Decided: no DM to the booker on an answer; Meetings and Events; the tick box on Change too. Tests: `node scripts/sim-rsvp-meet.js` 92, `node scripts/sim-guests-change.js` 52. The Meet link reads "📞 Go to Google Meet" everywhere (Howard, 14 Dec). **First live test, before anything else:** (1) book a meeting with Create Google Meet ticked - if KDC Bookings may not create Meets, Google refuses and the booking fails (untick = as before); (2) a willing colleague as guest taps Attending - the answer is written by the calendar that organizes the event, and whether Google keeps an answer set that way is not proven: the message reads it back and says so if it did not stick (then the invite email is the way to answer). **No "You're invited" line on invitations in My bookings** (the RSVP says it; SI v115 + main v312, LIVE ~14:41 PHT). **My bookings: "• 📞 GMeet" at the end of a Meet booking's date line, no GCal link** (SI v114 + main v311, LIVE ~14:37 PHT; Howard changed his mind on v113 / v310's small "🔗 GCal • Google Meet" line, LIVE ~14:27 PHT). **RSVP proven live 14 Dec ~14:12 PHT** (a guest's Attending from My bookings saved and read back from Google). **Typed "my bookings" lists invitations too** (main v309, LIVE ~14:11 PHT - it did not: only the button's list had them). **My bookings lists only KDC Bookings events** (14 Dec): a meeting someone made in their own Google Calendar (organizer = that person, the room booked on a separate KDC Bookings event with no guests) never shows as "You're invited" - Jessie cannot read staff calendars. Showing those would need IT (domain-wide delegation for Jessie's Google account, or each calendar shared); meetings booked through Jessie with guests do show. Not done (candidates, see the EOD): the booker seeing who answered, a Meet link in reminders, the Booked card's GCal link once GCal is closed |
| 178 | **An M booth booked by hand vanished from Book a room** (Howard, 18 Dec: someone checking booth availability found M5 neither free nor bookable - "M5 - <first name>" on 17 Dec, "M5 - <initials>" on 18 Dec, both made in Google Calendar with no description). The booth's owner was read only from `ref:` or a Booked by line, so a booking with neither had no one to ask and was skipped from both lists. Not Bookers: the person who made today's was already in it. main's typed board already named them through the creator. | **LIVE 18 Dec ~16:58-17:00 PHT** (all four before / after MATCH), live test owed - Room Availability v29 (creator on each booked event), Slack Interactions v118 (the owner from the Booked by name, else the creator's Email / Alt email in Bookers, else the one person the title names; a booked booth nobody can be asked for named as "Also booked then: …"), Book Session v144 / Move v66 (the same owner when the request is opened). Import order: Room Availability v29, Move v66, Book Session v144, Slack Interactions v118. Live test owed: a booth booked by hand with no description shows under "Already booked – Ask to use" and the request reaches its maker; one made by someone not in Bookers shows under "Also booked then"; Let them use it hands the booth over. `scripts/sim-mbooth-owner.js`. **Live test 18 Dec ~17:10: M5 · GM listed to ask (passed).** M2 (the tester's own) and M7 (booked from a personal calendar, 5-10 AM) were not in the list: by design, but silent -> **Slack Interactions v119 LIVE ~17:10 PHT** (before / after MATCH; Slack-checked ~17:13: the M2 flag and the M7 line show): your own booth booking flagged above the rooms ("📌 You already have M2 booked then (all day)."), an outside booking named "booked outside Jessie" under Also booked then. Outside bookings can't be requested (Jessie can't edit an event in someone's own calendar); they stop once room booking is limited to Jessie. |
| 179 | **M booths repeat for one month at most** (Howard, 23 Dec, launch day): the form took any repeat up to six months for every booking type; a three-month M booth series got an error (its wording not seen yet - nothing in the DM, nothing booked). Slack's date picker has no latest date, so the form could not stop at a month with it | **LIVE 23 Dec ~11:16 PHT** (before / after MATCH), Slack-checked (Or until ends Sat 23 Jan 2027; a full booking not tried yet) - Slack Interactions v120: M booth's "How many times" lists only what fits in a month from the first date, "Or until" is a dropdown of that month's dates; a pick that no longer fits is cleared and explained; Find rooms refuses a longer one. Other types: six months, as before (`scripts/build-mbooth-one-month.py`, `scripts/sim-mbooth-one-month.js`). **The rule covers existing holds too (decided 23 Dec):** the five open-ended holds made by hand (M1 daily, M4 Thursdays, M6 weekdays, M7 Tuesdays and Thursdays) were ended by hand in Google Calendar from 23 Dec on; checked on KDC Bookings - none left from today, past dates and other bookings intact. Holders rebook through Jessie, a month at a time. **Open:** the holders to be told; the limit is per booking, so one-month repeats can still be booked back to back; what the three-month error said - other types can still repeat for six months |

**From the approval deck (29 Oct)**

| # | What | Owner |
|---|---|---|
| 143 | **Google Calendar permissions to view-only** for staff once Jessie takes the bookings ("GCalendar permissions: View-only" on the deck) - so the calendar stops being overwritten by hand. Jessie's own write access (the service account / credential behind Book Session, Move, Cancel, Room Check) must stay; check Envoy's and Zapier's access too (PENDING 42, 123) before narrowing anyone's | Howard / Google Workspace admin |
| 144 | **Roll-out shape** - the deck's "Consider: beta period (limited users)": a dual run of Jessie + Google Calendar for about two weeks. The backfill issue: bookings still made by hand during a dual run carry no `ref:` / `Booked by:` / `SType:` (PENDING 137 - they block their rooms, and since v124 can be asked for by a typed "Booked by" name, but not otherwise). Decide: beta group or everyone; how long; whether hand bookings are backfilled during it or once at the end. **29 Oct: Localization first, then Audio Post and Music; no announcement yet; no department gate in Jessie (open to anyone, the roll-out is who is onboarded) - `docs/launch-checklist.md` *Roll-out*.** **9 Nov: rolled out to the Music department first** (the pilot - each member greeted in a Jessie DM by Jessie — Say Hi, 6 / 9 Nov). **1 Dec: rolled out to Post (Audio Post)** - 12 members greeted by Jessie — Say Hi, all sent (the member already greeted with the Music pilot left out). **23 Nov: rolled out to the commercial team** (Sales & Accounts, Business Development, Marketing) - 10 members greeted by Jessie — Say Hi (the tester already using Jessie left out); main v297-v300 and the guests feature were built for them (PENDING 160). Still open: how long, and the backfill timing | Howard / management |
| 145 | **Video tutorial** - listed with the End-user Manual and the Quick Start under User Adoption; not made yet. Also the SOP's four gaps to the live build (EOD 29 Oct) | Howard |
| 146 | **Usage at full-scale volume** (the deck's first challenge: simultaneous bookings, many users). Only small overlapping bursts were ever measured (8 Sep: 10 messages at once doubled reply times, Airtable reads the slow part); the forms and the room-request Claim (122) were never run by several people at once. A short simultaneous test with a few testers before or during the beta | Howard + testers |

**Decisions (Howard)**

| # | What |
|---|---|
| 33 | HAIST Dev: keep (decided 28 Sep as an emergency backup) or pull at launch; the flip itself - [`docs/launch-checklist.md`](docs/launch-checklist.md) |
| 101 | The model: raise the Console spend limit from $50; accept the Gemini fallback (untested since memory was removed) or test it; delete the two Organization-scoped keys |
| 123 | Studio M bookings post to #isr--mrk--studio_m (Zapier): keep (announces van bookings) or change the tagging |
| 124 | A booking with no `ref:` cannot be asked for - **decided 28 Oct: fix it; built** (Book Session v124, Room Availability v24, Slack Interactions v51 - `ref:` first, then the "Booked by" name in Bookers) - **imported 28 Oct ~10:16-10:18**; Slack test owed |
| 118 | Cancel a whole repeating booking at once - **decided 15 Dec: before the calendar goes read-only; cancel built 15 Dec** (Book Series v15, Book Session v143, Cancel v44, Move v64, Slack Interactions v116, main v313); **change built 15 Dec** (Slack Interactions v117, Move v65 - on top); **LIVE 15 Dec ~22:21-22:27** (Cancel v44, Move v65, Book Session v143, Book Series v15, Slack Interactions v117, main v313; all MATCH) - live test owed; older series still to be tagged by hand with `scripts/gas/series-backfill.gs` |

**Accounts, IT and data (not code)**

| # | What | Owner |
|---|---|---|
| 15 | No external uptime monitor | Owner accounts (UptimeRobot) |
| 21 | Cloudflare: deliveries still 66-97 s late after the 1 Oct rule; the Security -> Events check was never recorded | Howard / Cloudflare |
| 42 | Envoy tablets: a tablet booking must reach KDC Bookings (release-then-delete test) | Howard |
| 43 | IT to confirm the old Studio E calendar id is retired | IT |
| 38, 16 | ~~Clear the QA test bookings (2027)~~ **Done 29 Oct (evening):** all 109 one-off 2027 test bookings deleted by hand in Google Calendar (no guests, nothing in Jessie watches deletions, so no one was notified). Left: the Booking Log sheet's test rows | Howard |
| 114, 120, 53 | Airtable: Booking Defaults rows, the Atmos rename, the Clients cleanup | Howard |
| 130 | QA round 4 results are not in the repo (`docs/qa/round4/` has the empty sheet) - share Camy's filled tab so nothing failed goes unfixed | Howard |

**After launch (safe to wait)**

| # | What |
|---|---|
| 131 | Main: dead chat-era paths run on every message - a Sheets read of the whole Consent Requests tab even for "hi", Slack history read twice per question, an unused data-table read; removing them speeds every reply (medium risk: nodes name each other) |
| 132 | Consistency and speed across the Slack app: one wording for "not booked", times "2:00 PM – 4:00 PM" everywhere, room names on notices ("Likha (Big Room)"), button order, Room Check's message as a card; Change / Cancel answer after their logging and engineer lookup (make them fire-and-forget like Log Booking); `Client Names` read on every Change; the hello test form (13 nodes), an unused route, raw error JSON in three Report messages |

### 🔴 Urgent before launch (the chat-era list, to 12 Oct - kept for the record; most rows are done or superseded by the Slack-app pivot, the open ones are on the launch board above)


| # | What | Blocked on / owner |
|---|---|---|
| 68 | **Move Direct: a yes to a move card moves once, in code, not through the model.** 30 Sep 17:18 (QASER, main v201): at the yes to the 9 Nov card the model called Move Booking twice in parallel - two replacements (one with the room declined), then "could not remove the original" (it was already removed by the first call). Bookings (Book Direct) and cancels (Cancel Direct) already skip the model at the yes; moves never did, so every series fix today worked around it | **LIVE 1 Oct ~11:04: main v202 (move direct + me fix)** - 11:07: the yes went to Move Booking once, directly (AMBIGUOUS_TITLE because of leftover test events - item 72). **Build first, before the 1 Oct Slack end-to-end run:** a Move Direct branch beside Cancel Direct - Booked For's approvedMove (v200) -> Move Booking once -> a code reply ('Moved ...' + the next series card). Cleanup: the extra 9 Nov 2027 QASER (Studio 8 declined, no location) |
| 97 | **Gemini temperature setting removed** (Google AI Studio notice, 7 Oct): upcoming Gemini models will reject `temperature`, `top_p`, `top_k` (400 INVALID_ARGUMENT) and `thinking_budget` (use `thinking_level`). Jessie set only temperature 0.2, on both model nodes; decided 8 Oct to remove it from both, so a model upgrade can never fail on it. The Fallback (3.8 Flash) already ignored it; the primary (3.5 Flash Lite) now runs at Google's default (1.0) and replies may vary more than at 0.2. The notice also says the project sent `thinking_budget` - nothing in Jessie sets it, so another app on the same API key does | **LIVE 8 Oct ~11:08 PHT: main v236 (hand import, before + after MATCH, id uVVYVB2M7kxpLleI, both model nodes `options: {}`).** Offline: test-nodes 534 ok, test-gate 69/69, check-fromai ok. **Slack round done 8 Oct 13:34-13:45 PHT (Tara's DM, by Claude): 14/14 passed** - book + yes, repeated yes, move + yes, cancel + yes, the same request twice (identical card), conditional yes, no, 4-date series + yes, cancel one series date, availability; calendar clean after. Median reply 12 s (Slack-measured; 9 s on 29 Sep). Two findings in 98. Key owner: check in AI Studio which app sends thinking_budget |
| 111 | **"project" kept in the title** (live 9 Oct 15:26-15:28, main v254): "vo recording, project blue bird, client is jem" -> card "*PROJECT BLUE BIRD / Jem Lim / HL*" - the word "project" is the requester's label, not part of the name (expected "BLUE BIRD / Jem Lim / HL"). Booked For keeps a model value whose words were all typed, so the label passed through | **LIVE 9 Oct (Book Session v104) - "BLUE BIRD" verified.** Build (Claude), batch 1: drop a leading "project" / "proj" / "project title" from the project and the title's first segment (Book Session, where the title is finalised; Booked For's project reader too) - unless the requester wrote it as part of a name in quotes |
| 113 | **Wide test 13 Oct (main v261): 12 of 20 scenarios failed or partial** - carry-over between requests (6: an old session type looping a question, a declined request's project and time on a vague one, an old time window on availability questions, a spurious heads-up on "thanks"), free-text gaps (4: "bukas", "stdio 7", "9am for 2 hours", two bookings in one message), model wording around code (2). Details: `docs/qa/wide-test-2026-10-13.md` | **Decided 13 Oct: Jessie becomes a Slack app** (Block Kit buttons and forms; typing kept for the first message and questions). Case: `docs/design/slack-forms-pivot.md`; design and keep / gain / lose per feature: `docs/design/slack-app-processes.md`. **Slice 1 built and live 15 Oct** (main v263-v268, Slack Interactions v8-v14): `docs/eod/EOD-2026-10-15.md` |
| 115 | **Coordinators cannot cancel or change someone else's booking by typing** (15 Oct, main v265): the typed search ("cancel ORANGE saturday") looks only at the requester's own bookings and ones they engineer / arrange, so a Dept Head, Client Booking or HAIST Dev typing it gets "I couldn't find a booking of yours". Cancel / Move still allow them; the buttons work when the booking is shown to them | Build (Claude): for requesters with that authority, the typed search also covers other people's bookings in their department (HAIST Dev: all), shown with the same buttons |
| 116 | **LIVE 15 Oct (main v271): booking details without "book" lead to the form.** **A request without "book" goes to the chat** (15 Oct, main v263-v268): Form Offer needs "book / rebook / reserve", so "I need studio 7 every monday 2-4pm" or "can we get studio 8 tomorrow?" reaches the agent and its chat card (a typed yes) | Decide whether to widen it ("need / want / get / can we have" + a room or a date), then build (Claude) |
| 119 | ~~**Slack app setting: Select Menus → Options Load URL**~~ **DONE 16 Oct; NO LONGER USED from Slack Interactions v25 (19 Oct: the project code is a text box) - harmless to leave, or clear it in the Slack app** (set by the Slack app owner, same URL as Interactivity) - the block_suggestion route is built with round 7** (needed for round 7, decided 16 Oct): the Localization project code becomes a type-to-search dropdown that matches Localization Projects and also accepts a code not in Airtable yet ("Use 'X' as a new code"), so a new project can still be booked. Slack sends the typing to the Options Load URL and wants the options back within 3 s | **Slack app owner:** api.slack.com → Your Apps → Jessie → Interactivity & Shortcuts → Select Menus → Options Load URL = the same Request URL as Interactivity (`…/webhook/jessie-interactions`, already on the Cloudflare exemption) → Save. Then Claude builds the `block_suggestion` route in Slack Interactions (answered from the cached project list). Until it is set, the dropdown shows no options |
| 118 | **Series in My bookings: "part of a series", and cancel the whole series** (parked 15 Oct, not urgent): **4 Nov: asked for again by the Localization coordinator (cancel / edit a whole series) - queued after 150.** **Design agreed 4 Nov (Howard), parked for the next session:** Book Series tags every date it books (`series: <id>`; series booked before have no tag and stay date by date); My bookings shows "🔁 Part of a series (N dates left)"; Cancel and Change offer "Just this date" or "This and all later dates" (decided: this date and later - past dates are left as they were); a new time / room for the later dates goes through the series review screen (moved / pick / skip); who may: the booker, plus the usual coordinators and HAIST Dev (decided: as for single bookings). each date of a series is its own event with nothing linking them, so My bookings shows them as separate bookings, and only one date at a time can be cancelled | Build later (Claude): Book Series stamps a series tag ("series: <id>") on every date it books; My bookings shows "🔁 Part of a series (N dates)" under those rows with a **Cancel series** button (Slack's pop-up lists the remaining dates, then Cancel Booking per date). Older series have no tag - leave them as single dates rather than guess. Changing a whole series stays after release **15 Dec (Howard): before launch - the calendar goes read-only for staff, so a series can no longer be cleared by hand. Cancel built 15 Dec, not imported:** Book Series v15 gives every date it books one series id and the last date, Book Session v143 writes them in the event's private properties (`jseries`, `jslast`; the HTTP create, the description unchanged), Move v64 keeps them on a changed date, Cancel v44 takes `quiet` / `series_more`, Slack Interactions v116 + main v313 show " • 🔁 Repeats until Tue, Mar 31" and a **Cancel series** button (Slack's pop-up: this date and every later date, earlier dates stay) - the later dates found by the id and cancelled quietly, then the date tapped with one notice to the engineer / guests and one #studio-m post ("Also cancelled: N later dates (…)"). `scripts/build-series-cancel.py`, `scripts/sim-series-cancel.js` 58. Changed from the 4 Nov design: My bookings says "Repeats until <last date>" (counting the dates left would read the calendar on every list) and Cancel series is its own button with Slack's pop-up (no choice form). Series booked before Book Series v15 carry no id and stay date by date. **Next: change this and later dates** (new time / room through the series review screen). **Change built 15 Dec, not imported:** the Change form of a series date with later dates asks "Which dates?" (Just this date / This date and every later date); every later date keeps its own date and takes the new time (only if the time changed), the new room (only if the room changed) and the same details; all or nothing - Move checks every date first (check only), and a later date that can't be changed (room taken, not theirs) changes nothing and the form names it; then the later dates quietly, the date tapped with one notice ("Also changed: N later dates (…)"). Slack Interactions v117 + Move v65 (quiet, series_more, no room request for a quiet date); `scripts/build-change-series.py`, `scripts/sim-change-series.js` 59. Changed from the 4 Nov design: no review screen (moved / pick / skip) - a taken date stops the change and is named, and the person picks another time / room or changes that date on its own; the date itself can't move for the whole series. **Older series:** `scripts/gas/series-backfill.gs` (Apps Script, run by hand: listSeries for a review sheet, applySeries for the ticked rows, undoSeries) writes the same tags on series booked before v15. Imported in that order 15 Dec ~22:21-22:27 PHT: Cancel v44, Move v65, Book Session v143, Book Series v15, Slack Interactions v117 + main v313 (all before / after MATCH; v116 / v64 never imported). Owed: the live test (EOD-2026-12-15) and the backfill |
| 117 | **LIVE 15 Oct (main v271): the booking tools are off the agent and its prompt answers questions only; every reply carries the buttons.** **The agent still holds the chat's booking tools** (15 Oct): Prepare Booking, Prepare Cancel, Move Booking and Prepare Series are still on the agent as a fallback; typed bookings, cancels, changes and series no longer reach them, but a phrasing nothing catches still can - and then a chat card and a typed yes | After the step C and series Slack tests pass: take the tools off the agent and reword the prompt and tool texts (gotchas 31, 34; run audit-model-text) |
| 114 | **Airtable data check before the Slack-app build** - the forms read Airtable more directly than the chat did, so a wrong or missing value shows up as a wrong or empty form. Known so far: **Booking Defaults, Marketing row: Engineer says "Ask (they book for Post / Music)"** - Marketing rarely books studio sessions, and the engineer field is for studio sessions only; it led to a wrong rule in the design docs (fixed 14 Oct) | **Howard** (Airtable owner since 19 Oct), before the first build slice. Checklist in the details below |
| 112 | **5.1 answer says "record" and mentions the paired booths** (Slack 9 Oct): "which rooms can do 5.1" -> "Rooms that record 5.1: Studio 3, Studio 4, Studio 5, Studio 6 and Studio C. Studio 3–6 are paired with Studio A, B or D." - 5.1 is for mixing, not recording, and the booth pairing is irrelevant | **LIVE 9 Oct (v255) - "Rooms that can handle 5.1" verified.** Build (Claude), batch 1: model-written from Rooms and Studios (prompt line "Formats come from Recording Format"). Answer format questions as "Rooms that can handle 5.1: ..." with no "record" and no booth pairing - prompt line + a Guard Probe rewrite, or written in code from Recording Format like the other room lists (v229) |
| 110 | **"mixing" taken as Post Mixing without asking** (live 9 Oct 15:09, main v254 on Haiku): "mixing, project QATEST1, client john johnson" -> "Post Mixing is a Post Engineer session ..." - with Gemini the model asked which kind of mixing; Haiku picks one. Nothing in code asks: Book Session takes the model's session type | **LIVE (Book Session v104/v105, main v256/v257/v258) - the kind question in code.** Build (Claude), with 109: Book Session (prepare) compares the session type with the requester's words (requester_text): when they typed only a generic word ("mixing", "recording", "editing", "dubbing") that several Session Types share in Airtable, and not the type's name or shorthand, refuse with "Ask exactly this: \"Which kind of mixing - Post Mixing, Music Mixing, Atmos Mixing, ...?\"" (options from the Session Types table, relayed word for word, v203). The requester's department may narrow the list; never pick for them |
| 109 | **The model leaked its own working notes** (live 9 Oct 15:02, main v254): "book studio f for japs next thursday 1pm-4pm, engineer daryl" -> heads-up (OK) -> "studio 8" -> "The current request is for Studio 8 on Thursday, October 14, 1:00 PM – 4:00 PM, for Japs Concepcion, with Daryl Reyes as engineer. The room check already confirmed Studio 8 is free at that time, so I need the session type, project, and client." + the details question. The question was then not rewritten (the paragraph holds times and "free"). Also "next thursday" from a Saturday -> 14 Oct (107) | **LIVE 12 Oct: booking questions written in code (v258), verified over a long exchange.** Build (Claude), with 107/108: Guard Probe drops a paragraph before the details question that restates the request or the room check ("The current request is", "The room check (already) confirmed", "so I need ..."); add those phrases to the leak filter; then the code line (108) says the booking back **More, 15:09-15:10:** "book studio 6 tomorrow" -> "What's the session type, project title, and client for this Studio 6 booking on Sunday, October 10? And what time should it run (room is free 8 AM – 10 PM)?" - not the v252 "What time works?" first (the bracket and "free" stop the rewrite); "mixing, project QATEST1, client john johnson" -> "Post Mixing is a Post Engineer session, so the department is Audio Post. I still need the start and end time, so I'll ask for it." + a second time question with "The room is free 8 AM – 10 PM." - v248's leak filter misses "is a Post Engineer session", "so the department is", "I still need ... so I'll ask". Wider fix: when the reply ends in a details question, keep only the question and let code write everything above it (the restated line, 108), instead of chasing phrases. |
| 108 | **The restated booking line: its own layout** (asked 9 Oct 14:25, on v252-v254's "Studio 7 · Thursday, October 14 · 1:00 PM – 4:00 PM" above the details question) | **LIVE 9 Oct (v255).** Build (Claude), with 107: a calendar emoji first and a blank line before the question - "🗓️ Studio 7 · Thursday, October 14 · 1:00 PM – 4:00 PM" + blank line + "What's the ...?". Same for the free form ("🗓️ ✅ Studio 7 is free · ..." or decide one form). Guard Probe's details rewrite (v249/v252); update the test-nodes / sim-v249 expectations |
| 107 | **"next next thursday" was read as next Thursday - Jessie offered 21 Oct, the requester said yes, and it went ahead with 14 Oct** (live 9 Oct 14:20-14:22 on main v254, Jessie's date Sat 9 Oct 2027): "book studio 7 next thurs from 1-4pm" -> heads-up for Thu 14 Oct (Studio 7 booked 2-5 PM); "next next thursday i mean" -> the model said "Thursday, October 21, 2027 ... Do you want me to check Studio 7 from 1-4 PM that day ...?"; "yes" -> code said back "Studio 7 · Thursday, October 14 · 1:00 PM – 4:00 PM"; the details answer then got the 14 Oct heads-up again (Book Session checked the 14th). Gate Context reads only "next thursday" inside "next next thursday", so every code path (restated line, early room check, Prepare Booking's date) used 14 Oct while the model meant 21 Oct | **LIVE 9 Oct (v255) - "next Thursday" rule verified in Slack.** Build (Claude): (1) Gate Context resolves "next next <day>", "<day> after next", "the following <day>", "<day> next next week" (+7 on next); (2) "next <day>" - **decided 9 Oct: from Friday onwards, "next Thursday" is the Thursday after the coming one** (from Sat 9 Oct: 21 Oct, not 14 Oct); Monday to Thursday it stays the Thursday of next week. Generalised for every weekday: when today is later in the week (Mon-Sun) than the day named, "next <day>" is the coming one + 7; otherwise the <day> of next week (unchanged). "next next <day>" is one week after that; (3) when the model's stated date and Gate's differ, code says the date it will use (or asks) instead of restating silently; (4) the model asked "Do you want me to check ...?" - availability is checked by code, the question should not be asked |
| 105 | **The details question asks for both "time" and "length"** (live 9 Oct 00:01 on main v248: "book studio f for me tomorrow please" -> "What's the time, length, session type, project and client? (or \"none\" for no client)") - redundant and too back-end: a time range already gives the length | **LIVE 9 Oct (v249-v254, main v249 (Guard Probe)). Slack 11:39-11:43: taken-room options, 11-1 read right, day spacing, Management title OK; three follow-ups in main v250 / Book v102 (candidates).** Build (Claude): Guard Probe's fixed details question (v247) asks for "time" only when both are wanted ("What's the time, session type, project and client?"); "length" alone stays for a start time with no end. Also check the prompt asks for a time or time range, never a duration on top |
| 106 | **Conference-room titles: the department stood in for the meeting** (QA round 3, B6: "Book salin on monday with sir vic at 12pm-1pm" -> card "SALIN - Management", For: Vic Icasas; the tester expected the title to be Vic Icasas and had no way to know "Management" was the department) | **LIVE 9 Oct (v249-v254, Book Session v101 + main v249 (prompt)). Slack 11:39-11:43: taken-room options, 11-1 read right, day spacing, Management title OK; three follow-ups in main v250 / Book v102 (candidates).** Build (Claude): an internal-room title is the room and the meeting title - "SALIN - <title>"; with no title given, the person named ("SALIN - Vic Icasas", honorific dropped), else ask "What's the meeting title?"; for a meeting of Management alone the department is left out of the title (it stays in the event description) - joint meetings ("KATHA - Mgmt x BD") and other departments keep the title convention. Check Book Session's internal-room title rule and the prompt's title format, and Guard Probe's card rewrites |
| 104 | **Day-by-day availability: more space between days** (asked 8 Oct 23:44 on Room Availability v21, "what studios are free ..." over several days: the layout is liked - "Free all day" then each part-booked room with its times - but the days run together) | **LIVE 9 Oct (v249-v254, Room Availability v22). Slack 11:39-11:43: taken-room options, 11-1 read right, day spacing, Management title OK; three follow-ups in main v250 / Book v102 (candidates).** Build (Claude), tomorrow: an extra blank line between one day's block and the next 🗓️ date (Room Availability's multi-day `reply_text`, both the no-room and the room-asked layouts); check in Slack that Slack keeps the extra line |
| 103 | **"book 11-1 instead" after a taken-room heads-up became 12:00-1:00 PM, as an availability answer** (live 8 Oct 23:38 on v248; the ask before was "book tomorrow 12-2pm studio 7") | **LIVE 9 Oct (v249-v254, main v249). Slack 11:39-11:43: taken-room options, 11-1 read right, day spacing, Management title OK; three follow-ups in main v250 / Book v102 (candidates).** Build (Claude), with 102: (1) Booked For reads a range with no am/pm by working hours ("11-1" = 11 AM-1 PM: 8-11 morning, 12-7 afternoon; the end after the start), (2) "instead" with no studio keeps the same studio and day, (3) Room Availability's layout replaces the reply only for an availability question, never mid-booking (v246 side effect), (4) the details question restates the booking first ("Studio 7, Saturday Oct 9, 11:00 AM - 1:00 PM - what's the session type, project and client?"). Then Slack |
| 102 | **When the room is taken: the alternatives to offer** (asked 8 Oct 23:35 on main v248: "book tomorrow 12-2pm studio 7" with Studio 7 booked 1-3 PM -> other studios free then, and three other days for Studio 7). Wanted, in this order: (1) the closest time in the **same studio on the same day**, before or after the booking, same length (here 11:00 AM - 1:00 PM, ending as the booking starts - back-to-back is allowed - or 3:00 - 5:00 PM after it; the nearer one first); (2) **other studios free at that time** (as now); (3) **one other day** for the same studio, two at most (now three) | **LIVE 9 Oct (v249-v254, main v249 + Book Session v101 + Room Availability v22). Slack 11:39-11:43: taken-room options, 11-1 read right, day spacing, Management title OK; three follow-ups in main v250 / Book v102 (candidates).** Build (Claude), tomorrow: the early room check (Early Room Result, main v230/v231), Book Session's ROOM_OCCUPIED heads-up (v235 layout) and Move Booking's - all read Room Availability; add the same-day nearest slot from its busy intervals (v20 already has them), cap other days at 1 (max 2). Then a Slack check |
| 100 | **Booking lists are still written by the model** - "what do I have booked", "what's in Studio 4 on Thursday", and a set-time check (8 Oct 22:03: "is studio 7 free tomorrow from 2pm to 5pm?" answered correctly but from Find Booking / List Events, not Room Availability). The model reads raw calendar events (times, all-day holds, whose booking) and writes the list - the last place a wrong read can reach a requester | **LIVE 15 Oct ~16:55: main v272** - "what do I have …" answered in code (title / date · time · room, Change / Cancel); other lists (a room's day) still by the AI, now told title / date / time / room only. Slack test owed |
| 101 | **Before launch, on the model**: the Gemini fallback has not run since memory was removed (v243); the Console spend limit is $50 (the credit is $340/month); two Organization-scoped Anthropic keys are unused | Howard: force one fallback (e.g. a wrong model id on a test copy), raise the limit, delete the old keys |
| 99 | **Claude Haiku swap (8 Oct): the model answered from the conversation, followed old tool text, and misread a tool answer** - copied or made-up cards, a false "has been cancelled", "taken all day" for a 1-3 PM booking, long replies | **Fixed and LIVE 8 Oct** (main v238-v248, Book Session v98-v100, Book Series v8, Cancel v24, Move v26, Room Availability v20-v21): withdrawn cards and claims, a code-written transcript instead of memory, no "write the card yourself" text (`scripts/audit-model-text`), availability / "no" replies / room questions written in code, brevity. Slack: 24/25, 7/7, 13/13 and each fix rechecked. Summary: `docs/qa/haiku-swap-tests-2026-10-08.md`. Left: 100, 101, and the small items in the details |
| 98 | **Prompt hygiene (v236 review, 8 Oct)**: stale move steps tell the model to call Move Booking on a yes (Move Direct does it); "Look up before booking" contradicts "nothing needs looking up first" (extra tool calls); a broken `Avoid:` line; smaller leftovers. Also two Slack findings: availability omits the booking's time; two date formats on series cards | Howard - prompt edits in main. **Do after the Haiku trial** (Howard is trying a Claude Haiku model to compare results): re-check each point on whichever model stays |
| 33 | Launch switches: year shift, **three** `DEV_REDIRECT`s, drop `TEST_COORD` (the tag is live on Howard). **HAIST Dev stays** for now as an emergency backup (decided 28 Sep) | Howard, when Jessie goes to staff |
| 15 | No external uptime monitor: an outage is noticed only when someone complains | Owner accounts (UptimeRobot) |
| 21 | Cloudflare answering Slack with 403 (the confirmed outage mechanism); 29 Sep: single deliveries also failing and arriving 61 s late on Slack's retry (OUTAGES, 15:41 and 16:16) | **Fix applied 1 Oct (~11:00 PHT):** a Cloudflare exemption (skip) rule for Jessie's and Posty's webhooks; both answered again at once. To do: copy the rule into OUTAGES, watch 09:25-09:35 PHT for a few days (30 Sep and 1 Oct both went silent at that minute), then mark resolved **11:18 the same day: two deliveries still arrived 66-97 s late (Slack's retry) - check Security -> Events for 03:18 UTC.** |
| 22 | Automatic backup off since 16 Sep; manual backups only | **Closed 29 Sep:** the GitHub Action was deleted (Tara); `./scripts/backup-live` by hand after imports |
| 42 | **Envoy studio tablets, read + write.** Tablet bookings are invisible to Jessie (double-book risk) | **Howard** (was Tel's to-do, 28 Sep; Tel left the dev team 19 Oct): confirm it works, which marks it DONE in the sprint checklist |
| 43 | Studio E points at a dead calendar id: wrong availability, and its tablet never gets Jessie's bookings | **Applied 28 Sep 15:20 PHT** in Book Session v53, Room Availability v10, Move v21, Find v5 (main's disabled node goes with v165). IT still to confirm the old id is retired |

### 🟠 Soon (to 26 Oct - kept for the record; the open ones are on the launch board above)

| # | What | Blocked on / owner |
|---|---|---|
| 120 | **Airtable changes for round 8** (19 Oct): ~~Session Types **Meeting** Priority + Studio F and Studio C~~ **done 19 Oct (seen in the form)**; Session Types **Event** Priority had grown to 15 rooms (every studio, Studio E too) and the form listed them all - **trim to Lobby, Katha, Likha, Salin, Studio F, Studio C** (Howard, 19 Oct; the other studios stay reachable under Choose a different room; Studio E is Post Processing only - round 9 note 4); ~~Bookers Department option **P&C** -> **People & Culture**~~ **done 21 Oct**; ~~Bookers **Alec Elijah Gan** -> **Elijah Gan** (initials stay AEG)~~ **done 21 Oct**; Session Types **Localization Atmos Mixing** -> **Atmos Mixing** (engineer roles Loc / Post / Music Engineer; Priority stays Studio C). Van Recording (Studio M) already added 19 Oct. Code for Atmos / Van / studios-for-events is round 8 (`docs/design/round-8-plan.md`); none of it waits on these | **Howard** (Airtable owner since 19 Oct) **Update 20 Oct:** Event's rooms done (Lobby, Katha, Likha, Salin, Studio F, Studio C - read from Airtable); Event done 20 Oct. **Update 21 Oct:** P&C renamed to People & Culture (an option rename - the Grid view filtering on it keeps working); every live workflow reads both names (the forms' people dropdowns, Book Session's Internal type, main's Booked For) - keep the spelling "People & Culture": Book Session does not read "People and Culture". Elijah Gan renamed 21 Oct (no workflow names him; bookings already on the calendar keep "Alec Elijah Gan" in their notes, and are still found by Slack id). Tel's HAIST Dev tag removed 21 Oct. Left: the Atmos rename. |
| 121 | **Room requests: a change to the booking in the way ends the request** (pre-QA review, 21 Oct): Move Booking's tail hook (Consent Hook, since Sep) finalizes on ANY successful change of the booking named in the request - a Move my booking that still overlaps, an edit of only its engineer / title from My bookings, a cleared-move - and Finalize then fails (ROOM_OCCUPIED: the room is still taken), so the request is dead (FAILED, "Couldn't book … after all – it's still taken then" whatever the reason). Fix: the hook finalizes only when the new window / rooms no longer overlap the requested slot, and otherwise moves the row to the new event id | After QA (Move Booking + main's hook, offline build) |
| 122 | **Room requests: two answers within seconds** (pre-QA review, 21 Oct): Keep (or Withdraw) and Give it up landing together both see PENDING - the booking is cancelled, then Finalize re-reads REJECTED / WITHDRAWN and places nothing (the room ends up empty). And a Pick another room booking (~20 s) that overlaps the request ending restores the old card with live buttons. Rare; a lock (a PROCESSING status written first) would close both | After QA |
| 123 | **Studio M bookings post to #isr--mrk--studio_m** (QA 22 Oct 00:30): a Zapier automation ("Calendar Bot") watches Studio M's room calendar and posts every new booking there, tagging people (@Regie, @Rico) - Jessie's test bookings in Studio M (2027 dates) post and ping too. Not Jessie's; useful at launch (van bookings made in Jessie are announced). During QA: keep Van Recording tests few, or tell the channel they are tests | Howard (the Zapier owner / the channel) |
| 124 | **A booking with no `ref:` can't be asked for** (Slack 26 Oct, Howard): a booking made or edited by hand in Google Calendar without the `ref: <Slack id>` code is left out of "Booked – ask to use" (and Book Session's Decide Preempt refuses it) - Jessie reads whom to ask only from `ref:`. Queued: when `ref:` is missing, find the booker by the "Booked by:" name in Bookers (Room Availability's busy list and Decide Preempt). Bookings made outside Jessie with no Booked by / SType still can't be asked for. Workaround now: add `\| ref: <id>` to the event notes | **Imported 28 Oct ~10:16-10:18** (Book Session v124, Room Availability v24, Slack Interactions v51); Slack test owed |
| 78 | **Priority bump messages have blank names** (live 4 Oct 21:33-21:39, RED FLAG over "SMILE / Jem Lim / AEG"): "held by ... () at Oct 5", "I've asked  to move", "reply \"cleared with \"" - the incumbent's name is empty in the message and the instruction. The card should also ask "Send a request to take the booked schedule?" rather than "Book it?" **Built 21 Oct (slice 2, not imported yet): Open Consent Request v12 + Jessie — Request Messages + Slack Interactions v37 (`docs/design/slice-2-approvals.md`).** Names from Bookers, messages written in code. | Consent engine (Book Session prepare + Open Consent Request) |
| 79 | **"cleared with <name>" circled** (same run): "cleared with eli / jeee / jess" each got a fresh card and the yes went back to PREEMPT_PENDING - the attest reply never resolved the request, and after three rounds the session type and client were asked again. The booking could not be made **Built 21 Oct (slice 2, not imported yet): Open Consent Request v12 + Jessie — Request Messages + Slack Interactions v37 (`docs/design/slice-2-approvals.md`).** "I've cleared it with them" is a button (shared booth: books at once; priority: a small form - where their booking goes, or they gave it up). | main's consent reply router |
| 80 | **A priority request goes to the booker only** - decided 4 Oct: also to the booking's engineer; whoever answers first decides **Built 21 Oct (slice 2, not imported yet): Open Consent Request v12 + Jessie — Request Messages + Slack Interactions v37 (`docs/design/slice-2-approvals.md`).** The booking's engineer is Approver 2; the first answer decides. | Consent engine (Open Consent Request recipients). Reconfirmed 13 Oct for the Slack-app version: both get Approve / Decline buttons (`docs/design/slack-app-processes.md` section 6) |
| 81 | **Studio F is a usual Celebrity Recording room** but the card said "Not a usual Celebrity Recording room" (4 Oct 21:33) | Airtable session-type ranking (Howard) - check Celebrity Recording's room list |
| 82 | **"anj" as a client** (4 Oct 21:26-21:36): passed as a new client "Anj" and later read as engineer; did not offer Angela dela Calzada (client) or Anj Villegas (staff, "goes by Anj"). A name that matches both a client and a staff alias should be asked ("Angela dela Calzada, the client, or Anj Villegas?") | **LIVE and verified 12 Oct 13:34 (Book Session v107/v108).** Book Session client check + Booked For |
| 83 | **An M booth asks "What's the meeting title or what is M6 being booked for?"** (4 Oct 21:29) - an M booth hold is titled with the booker's first name ("M6 - Howard", v84), so nothing should be asked | **LIVE 9 Oct ~12:22: Book Session v103** - titled "M3 - <first name>" in code; verified 12:57 (M4 booked without asking; a nickname became the title - next batch) |
| 96 | **"10-12pm" booked as 10 PM, "for sasa" not taken as the client, "Nothing was booked" mid-collection** (live 7 Oct 17:22-17:24, main v231) - "vo recording, project coild jacket. for sasa. 10-12pm" -> "Who's the client?" -> "for sasa" -> "Nothing was booked - the end time is not after the start time." | **LIVE 7 Oct ~17:34 PHT: Book Session v96 + main v232 (before + after MATCH, ids EUG3sGXkfsJSYIMz / uVVYVB2M7kxpLleI checked).** Checked in Slack by Howard after the import ("done"). Next: **main v234 (heads-up blocks: ❌ taken with room + time in bold, ✅ free times as bullets, ✅ free all day) built on v233 - LIVE 7 Oct ~17:48 PHT (before + after MATCH, id checked)** - sim-early-room-check 47/47, test-nodes 534 + 69 ok, every sim as on v232. Then (asked: every taken-room message in that layout): **main v235 + Book Session v97 + Book Series v7 - previewed, approved, LIVE 7 Oct ~17:59 PHT (before + after MATCH, all three ids checked)** Seen in Slack 18:00 (both replies in the layout). Then: **Room Availability v19 (free-room emoji: ✅ free all day, ⚠️ booked part of the day) LIVE 7 Oct ~18:07 PHT (before + after MATCH, id checked)**. (sim-taken-layout 14/14, sim-early-room-check 49/49, old-wording checks in sim-move-direct / sim-sched-fixes / sim-series-alternatives / sim-series-direct updated, test-nodes 534 + 69 ok). Offline: sim-time-client 35/35 (the live turn, six range shapes, an accepted offer still counts, lowercase clients and ten non-clients, the client answers, the question through Guard Probe), test-nodes 534 + 69 ok, every sim as on v231. Then the same three messages in Slack |
| 95 | **A taken room was not mentioned until the card** (QA round 3 B4, jess, 7 Oct): "book studio f on oct 14, 1-4pm plz" with Studio F already hers then -> "What kind of session is this, what's the project title, and who's the client and engineer?". Decided: when the date is known, check the room at once - free, carry on; taken, say so and offer other rooms or another date | **LIVE 7 Oct ~17:15 PHT: Room Availability v18 + main v230 (before + after MATCH, ids e7tBQB458nstrqei / uVVYVB2M7kxpLleI checked).** Seen in Slack 17:17-17:18: "book studio 7 tomorrow for me" -> heads-up (WHEAT SUN 3-5 PM) + questions; "... 3-5pm" -> taken + Studio 8 · F · C · 4 · 5 (VO Recording ranking) + Studio 7 free Sun 10 Oct. Asked then: options in the first reply too -> **main v231 (early room options) LIVE 7 Oct ~17:21 PHT (before + after MATCH, id checked)** (sim-early-room-check 45/45, test-nodes 534 + 69 ok, every sim as on v230). Offline: sim-early-room-check 42/42 (B4 as Jess and as someone else, an overlap, free, date only - partly and all day, the room carried from earlier, offers, said once so the consent engine still gets a priority request, M booth heads-up only, the skips, a card untouched, VO Recording ranking, wiring, RA v18 unchanged for the model), test-nodes 534 + 69 gate ok, every sim as on v229. Then B4 again in Slack |
| 94 | **"for elijah" asked who the engineer is, and not the project** (QA round 3 B2, trish, 7 Oct) - decided: booking FOR a colleague who is an engineer makes them the engineer (and the For:); the colleague's name was taken as the project | **LIVE 7 Oct: Book Session v95 (before + after MATCH, id EUG3sGXkfsJSYIMz).** Offline: sim-colleague-engineer 7/7 (v94 reproduces the QA question exactly), test-nodes 603 ok. Then B2 again in Slack |
| 93 | **"Which rooms record vocals in-room?" listed Studios 3-6 too** (QA round 3 A3, 7 Oct) - expected 7, 8, C, D, F (Airtable `Records Vocals In-Room`); 1-6 can, but only as a last resort. Nothing read the checkbox; the model inferred it from Session Types 2 (VO Recording in 4, 5, 6 as last resort) and "Paired with Studio A, B, or D" (3-7). Airtable itself is consistent: Studio D is both a vocal booth and in-room, as intended. The QA copy of A3 expects "7, 8, C, and F" - Studio D belongs there too | **LIVE 7 Oct ~13:54 PHT: main v229 (before + after MATCH, id uVVYVB2M7kxpLleI).** Still to do: ask A3 again in Slack. Room Table line from the checkbox + tool filter. Offline: sim-vocals-in-room 9/9, test-nodes 603 ok. Then ask A3 again in Slack |
| 92 | **QA round 3 review (6 Oct): two build gaps and five sheet expectations out of date** - (1) the engineer was never asked of a non-engineer (all three testers: B1 would give a card with no engineer); (2) a past date showed no heads-up during the QA year shift (E2); sheets: B1 (engineer), E2 (past dates now book), B2 ("Booked by: you (for X)"), C7 (series alternatives / changes), X3 / X4 (which booking, wording), camy's duplicate C2 / C3; known issue left in the READ ME: a priority "send a request" offer (PENDING 78 / 79) | **LIVE 6 Oct ~17:00 PHT: Book Session v94 + main v228 (before + after MATCH, right workflow ids).** Import mix-up on the way: at 16:57 Book Session v94 was imported into the **Book Series** workflow (UAwFoifgkfL1xNP2 - its download carries that id), and main v228 into another workflow (n8n refused to publish it: conflicting Slack trigger path with v227). Both then imported into the right workflows. **Book Series restored to v6 at ~17:12 (download: id UAwFoifgkfL1xNP2, 10 nodes, active, MATCHES the v6 build).** Series re-checked in Slack 6 Oct 17:15-17:16 (sent by Claude): QASERIES every Wednesday x2 -> card (13 / 20 Oct 2027, Studio 8, 10-12) -> yes -> "Booked 2 sessions", exactly 2 events; both cancelled 7 Oct 11:25-11:26 (dated cancels), calendar clean. Built: Sheets: `docs/qa/round3/Jessie_QA_Sheet - {trish,jess,camy} v4.csv`. Offline: sim-qa3-fixes 23/23, test-nodes 603 ok, every sim pass. Permissions checked live in Airtable: Trish (Finance, Standard), Jess (Marketing, Standard), Camy (Sales & Accounts, Client Booking - matches no studio booking's Dept) are all refused on each other's bookings (X3) |
| 91 | **A taken date in a series should get an alternative, not only be left out** (asked 6 Oct after the taken-date test). Decided: (1) another usual room at the same time, else (2) the same room at the nearest free time that day within 8 AM - 10 PM, else (3) left out and said; single dates are changed before the yes ("skip the 15th", "use Studio F on the 15th", "make the 15th 7-10pm") with a new card | **LIVE 6 Oct ~16:16 PHT (Book Session v93, Book Series v6, main v227; before + after MATCH). Verified in Slack 16:20-16:22 (messages sent by Claude with Howard's go-ahead): "book studio 1 every monday and friday, 4 sessions starting oct 8, 10am-12pm, localization editing, project NET-BUGHAW, engineer jetrho" -> card with Fri 8 / 15 in Studio 1 and Mon 11 / 18 "· Studio 2 (Studio 1 is taken)" (NET-BUGHAW, Jo Anne Chua, holds Studio 1 9 AM-10 PM on Mondays); "use studio 6 on the 18th" -> new card, 18 Oct "· Studio 6" (the model passed `changes` right); yes -> "Booked 4 sessions"; calendar: 8 + 15 Studio 1, 11 Studio 2, 18 Studio 6, 10-12, Jetrho Ty. Not seen live: the time swap (no other room free) - offline only. Cleaned up 16:23-16:27 by four dated cancels ("cancel NET-BUGHAW / JT on oct N", each card checked as the 10-12 test event before the yes); Jo Anne Chua's NET-BUGHAW on 11 / 18 Oct untouched.** Built: Offline: sim-series-alternatives 27/27 (real VO Recording ranking: room swap, time swap, the nearest-slot rule, an unidentified event as busy, left out with the reason, the first date moved, skip / room / time changes, a chosen room that is taken, every date skipped, the yes booking each date in its own room and time, single bookings unchanged), sim-series-direct 37/37, test-nodes 603 ok. Not yet tried in Slack: the model passing `changes` |
| 90 | **A yes to a series card re-sent the card** (live 6 Oct 15:13, main v222: ASIM KILIG every Friday x3) - the second yes booked all three (8 / 15 / 22 Oct 2027, Studio 7, created 15:14:02-15:14:53, so ~75 s for three). Gate Context never recognised v204's short series card as approved | **LIVE 6 Oct ~15:39 PHT: main v226 + Book Series v5 (main before + after MATCH; Book Series before MATCH, after-import download still to file). Verified in Slack 15:40-15:41: the ASIM KILIG request -> code-written card (27 s) -> one yes -> "Booked 3 sessions" and exactly 3 events (8 / 15 / 22 Oct 2027, Studio 7, created 9 s apart). 15:47-15:49: a taken date - BLOCKER in Studio 7 on 15 Oct 4-5 PM, then the DINOS series -> card "Dates (2)" (8 / 22 Oct) + "Heads up: Studio 7 is taken on Friday, 15 October 2027 - that date left out." -> yes -> "Booked 2 sessions", calendar: DINOS on 8 and 22 Oct only, BLOCKER untouched. Still to try: a second yes during booking. Next (asked 6 Oct): offer an alternative for a taken date instead of only leaving it out - PENDING 91.** Built: Review (6 Oct): Expand Series taken off the agent and every mention of the old path removed; an in-progress lock so a second yes during booking cannot book the series twice; no empty "Engineer:"; one room per series. Prepare Series writes the card in code and stores the series; the yes is booked by Series Direct with exactly the card's dates - no model. Offline: sim-series-direct 37/37 (the full round trip on Book Session's real prepare code, M booth all-day and conference-room series, the lock), sim-series-yes 6/6, test-nodes 603 ok. Not yet tried in Slack: the Prepare Series tool (the model must call it - gotcha 23); a 16-date series prepares every date through Book Session (~1 min before the card). M booth dates with a standing hold are left out of a series card (no consent request from a series) Test events to cancel: ASIM KILIG x3 |
| 89 | **A "?" after "Booked." was answered "Please reply yes to confirm this booking, or no to cancel it."** (live 6 Oct 14:54, main v222): the booking had already been made at 14:53 - nothing was pending. Model-written; nothing wrong was booked | Guard Probe: drop a "reply yes to confirm" line when the last card was already booked this conversation (Book Direct ran), or answer a bare "?" with what was just done |
| 88 | **"10-12pm" questioned as "10 AM to 12 PM, or 10 PM to midnight?"** (live 6 Oct 14:46, main v222): after "post", Jessie said "The end time needs to be after the start time" - Booked For reads 10:00-12:00 correctly (offline, v221 and v222), and Book Session's times are corrected from it, but Room Availability's are not, so a model guess of 10 PM-12 PM there comes back as a bad window. Unconfirmed without the execution (14:46:17 turn) | **Built 6 Oct: main v223 (availability times) - candidate, NOT imported, next batch.** Room Availability's window takes Booked For's time range like Book Session's; whole-day checks untouched. Offline: sim-ra-time 7/7, test-nodes 603 ok |
| 87 | **A time in the project, and filler as the client** (live 6 Oct 14:35-14:37, main v221 / Book Session v91): "mixing session. project dinos 10-12pm" + "that will be all" to the client question -> card "DINOS 10-12PM / That Will Be All / HL" | **LIVE 6 Oct ~14:45 PHT (main v222 / Book Session v92, before + after MATCH); verified in Slack 14:45-14:47: card "DINOS / HL", "client? i don't know" and "ewan" asked again, "wala" = no client.** Built: A time or date ends the project; filler words are never a client (asked again). Offline: sim-time-and-filler 38/38, test-nodes 603 ok. Known gap (older): a client starting with "The" ("The Voice Kids") is not read from a bare answer - the model's value still passes |
| 86 | **A booking named without a date was found only if upcoming** (Slack 6 Oct 14:55: "when was proj sunny side up booked?" found the 19 Sep 2027 booking, 17 days back - the reply did not say it had passed; the past + upcoming question and a past cancel card not yet tried) (decided 6 Oct: e.g. cancelling one made the previous week by name) | **LIVE 6 Oct ~14:29 PHT (main v221 / Book Session v91 / Room Availability v17 / Cancel v22 / Find v8, hand imports, before + after MATCH).** Built: main v221 + Cancel Booking v22 + Find Booking v8 (name search includes past) ** Last 60 days and ahead; one match -> the card (past: a heads-up); a past and an upcoming booking with one name -> always said, coming up first. Offline: sim-name-search-past 31/31, test-nodes 603 ok. sim-cancel-by-title / sim-find-by-title assert v21 / v7 wording (pass on those builds). Move by name goes through Find Booking, so it gets the same list; Move Booking itself is unchanged |
| 85 | **Past sessions can be booked** (Slack 6 Oct 14:52-14:53: "december 30 2026" booked for 2026, not 2027 - PHONE CASE / Manny Perez / HL, Studio 7, a REAL calendar date to cancel; a past date not yet tried) (decided 6 Oct): a 2026 date was refused during QA (Gate Context's past-date notice told the model not to book it; Book Session and Room Availability refused PAST_DATE) | **LIVE 6 Oct ~14:29 PHT (main v221 / Book Session v91 / Room Availability v17 / Cancel v22 / Find v8, hand imports, before + after MATCH).** Built: main v220 + Book Session v91 + Room Availability v17 (past bookings allowed; include v219 / v90) ** A year is taken as written ("oct 1 2026" = 2026 during the year shift); yesterday / last Monday / N days ago resolve; the card says "Heads up: this date has already passed." Offline: sim-past-bookings 25/25, test-nodes 603 ok, test-gate 69/69. Not changed: Move Booking and Book Series do not refuse past dates themselves; a past series has not been tried |
| 84 | **The client was not asked with the first questions, and a refusal's instruction reached Slack** (live 6 Oct 13:32-13:33, main v217 / Book Session v88): "book studio 8 next thu 3-5pm" -> "What kind of session is this? What's the project?" (no client); after "post mixing" -> "Nothing was booked. If there is no client, leave it empty." (CLIENT_UNVERIFIED pasted by the model) | **LIVE 6 Oct ~14:29 PHT (main v221 / Book Session v91 / Room Availability v17 / Cancel v22 / Find v8, hand imports, before + after MATCH).** Built: main v219 + Book Session v90 (client until none; include v218 / v89) ** Decided 6 Oct: the client is asked until they name one or decline ("none", "no client", "nope", "n/a", "wala" ...), no cap. Offline: sim-ask-client-first 23/23 on v218/v89 (v217/v88 reproduce the live text), sim-client-until-none 44/44, test-nodes 603 ok, test-gate 69/69. Then a Slack check: the same three messages, then "john ableton" alone, then "none" on a fresh booking |
| 51 | **Padded timestamp reads as "every room free"** (eval 27 Sep): Room Availability 40% of checks; same shape in Book Session and Move Booking | **Fixed and verified live 28 Sep**: eval after import, 64 of 140 checks padded, all 64 returned the real busy rooms, 0 "all free" (was 61/61) |
| 53 | Clients table data: 7 duplicate names, 3 names with stray spaces, 3 non-client rows. Bookers (28 Sep, raised with Tel): Via Aceron's Info to list Loc Engineer; BP Valenzuela's Initials trailing space; Eddie Boy Vargas retiring - remove from Bookers when he leaves; any nicknames people use for engineers added to Info (v167 reads names from the requester's words against Info) | Airtable (Howard) |
| 52 | M2 and M6 had `Active / Bookable` unticked, so Jessie never listed or offered them | **Done 28 Sep:** Tel ticked both; live room list 25 → 27 at 11:35 PHT |
| 50 | Clients optional + new clients to a `New Clients` sheet; client room preferences dropped (main v161 / Book v49, LIVE 28 Sep) | **Done 28 Sep:** Tel deleted the hidden fields; Clients = Name, Importance, Notes, Booker Type, Client Type; live lookups confirmed |
| 46 | Speed cache (main v158) FAILED live — Ref Store hung writing static data; rolled back. Do not push v158 | Fix + prove on a test workflow |
| 54 | **Gemini invents staff names and corrupts copied details.** v165 eval: "Andrian \"Drey\" Sison", "Daryl Aquino" for "Drey"/"Daryl" (refused, a wasted turn, and the refusal leaked its instructions); earlier "REASON1" → "REazon1", "Tara Inf". Cause: four places asked the model for a full name, role and initials it did not have | **LIVE 28 Sep 17:52 PHT** (main v167 + Book Session v55; v168 10:39): the prompt asks for names as typed (27/27 in the eval twin, was 0/2); engineer, arranger, project, client and times are read from the requester's own words and win over the model's; v55 fills name, role and initials from Bookers |
| 47 | Date guard LIVE (main v159 / book v47): watch for DATE_MISMATCH refusals in QA | Everyone (report false refusals) |
| 34 | A1: free rooms sometimes left out of an availability answer | v165 eval: "which studios" dropped the M booths 3/3. **LIVE 28 Sep 17:52 PHT** (main v167 Guard Probe adds any free room the reply left out); live eval: M booths listed |
| 26 | Can claim "I've asked the current holder" without doing it | **LIVE 28 Sep 16:28 PHT** (main v166 Guard Probe: withdrawn unless Book Session / Move opened it that turn) |
| 71 | **"me" as the engineer ignored** (1 Oct 09:26, DASHING): "book studio 8 for me ... for anj" -> "angela" -> "Who is the engineer for this session?" (should have been the requester - an engineer); then "me" -> "No engineer was named, so you're down as the engineer" (it was named) | **Book Session half built in v73.** **Main half built in v202** (Booked For reads "me"); the Book Session half (default to the requester instead of asking; no note after "me") goes with Friday's Book Session build. Build with 68 on 1 Oct: v70's colleague-out-of-the-engineer-slot step defaults to the requester when they are an engineer, instead of asking; "me" / "myself" / "I'll engineer" / a bare "me" to the engineer question = the requester, and no note |
| 72 | **Two bookings with the same title on the same day can't be moved or cancelled by name** - AMBIGUOUS_TITLE (1 Oct 11:07: QASER at 10-12 and 3-5 on 2 Nov, the 3-5 one left from the 30 Sep test). Real case: a project with a morning and an afternoon session | **LIVE 12 Oct (main v261, Cancel v26, Move v28/v29); Slack: two QATEST3 on one day, "the 1pm one" cancelled exactly that one. The which-one question can still be model-worded (content right); code wording next.** Build: the card already shows the booking's current time ("Now: 10:00 AM - 12:00 PM") - pass it (Move Direct's approvedMove, Cancel's card) and let Move Booking / Cancel Booking pick the one starting then. Move Booking v26 + Cancel v21 + main |
| 73 | **[RESOLVED - LIVE 1 Oct ~14:51 / 14:53: main v207 + Book Session v75 (engineer question); verified in Slack 14:53-14:56: the series asked only "Who's the client?", then the short card with HL]** **A series asks "who's engineering?" of an engineer requester** (1 Oct 14:36, live E2E on v206): "book qaseries every monday in november 2027 2-4pm vo recording studio 8" -> "Who's the client, and who's engineering?". A single booking defaults the engineer to an engineer requester in code (Book Session v73 / main v203); the series path asks first, then the summary did put HL in. Harmless (one extra question, nothing wrong booked) | Book Series / Booked For: apply the same default on the series path, or have Guard Probe drop the engineer question when Booked For already named one. Small; after the demo |
| 74 | **Default rooms - parked, with Tel** (1 Oct): Bookers "Default Type" is each person's default room. LIVE in code since 1 Oct ~15:11 (Book Session v77 / main v208): no room named -> the default room of the person the booking is for, if free and a usual (Priority) room for the session type, card note "Your usual room."; else the usual pick. Only Dylan Diaz has one (Studio E). Not yet tried in Slack | Howard fills in Default Type for whoever has a usual room (the field name says "Type" but holds rooms - rename to "Default Room" if convenient; Jessie reads "Default Type", so a rename needs a one-line build). Then one Slack check (set a test default, wait 15 min for the cache) |
| 76 | **Booking Defaults table (Airtable, Tel, 1 Oct ~19:30)** - 12 rows by department / role: Default Type, Also possible, Engineer, Expects client, Usual rooms (free text, as in `docs/design/booking-defaults.md`). The Bookers "Default Type" field (per-person default room) was removed with it, so Book Session v77's default room reads nothing now (harmless - the usual pick applies). The rows agree with the type rules in code (Book Session v73 `__tyDept` / `__decideType`) | Decide: wire the table so Howard can change the type defaults from Airtable (Default Type / Also possible map cleanly) - Engineer and Usual rooms are prose ("self, unless they name one", "studios, conference rooms, M booths for clients") and would need fixed values first. Per-person default rooms (Dilan: Studio E) now sit in the Marketing row's note |
| 77 | **[RESOLVED - LIVE 2 Oct ~12:40 / 12:42: main v212 + Book Session v85; verified 12:40: "What kind of session is this? And what time?"]** **The model sometimes asks for details itself, so the "ask everything at once" rule does not run** (2 Oct 12:29, live on main v211 / Book Session v84): "book studio 7 in 2 days, project thank you, client sir vic" -> "What session type is this? (e.g. Celebrity Recording, Post Mixing, VO Recording, etc.)" - no "And what time?", because the model asked before calling Prepare Booking (Book Session v84 adds the missing date / time only to its own questions). The next answer still gave the right card | Guard Probe (like v164's day question): on a booking request whose words name no time, add "And what time?" to the model's question when it does not already ask for one. Small, main only |
| 75 | **Meeting-room bookings: title department and engineer line** (1 Oct, live E2E on main v208 / Book Session v77): "book likha ... for a meeting" was titled "LIKHA - Audio Post" at 14:19 and "LIKHA - Post" at 15:19 (the model writes the department segment), and the Internal event carries "Engineer: Howard Luistro (Post Engineer)" from the engineer default. Harmless for the demo: Type: Internal was right and nothing else differed | Write the internal-room title in code from the requester's Bookers Department (exact name); skip the engineer default (and the Engineer line) for a Meeting / Event or an internal room. After the demo |
| 69 | **Short, plain-language booking chat** (DIGICON video demo to Sir Vic, end of week - working in Slack): the summary shows only the title, Date, Time and Room; questions and notes brief, never "terms and conditions" | **LIVE 1 Oct ~11:52 / 11:56: main v203 + Book Session v73 (types + short summary).** **Cancel and series cards: main v204 + Cancel Booking v21 (short cancel + series cards), LIVE 1 Oct ~14:10 / 14:13** - no printed check code anywhere. **Decided 30 Sep: hide the rest always** (the engineer is in the title's initials; session type and booking type are for the system, not the booker) - every detail still gathered and written to the calendar event. **Scheduled Fri 2 Oct morning** with 70, after 68, 44 and the 1 Oct Slack run |
| 70 | **Booking type becomes four categories: Advertising, Entertainment, Internal, Personal** (was External / Personal), asked only when it cannot be worked out, in few words | **Built 1 Oct in Book Session v73 / main v203 (code defaults by department; the Booking Defaults table in Airtable is still to come).** **Decided 30 Sep:** in order - (1) what the requester said; (2) the client's record wins (a Hit convention VO can be Internal - department alone is not enough); (3) removed 1 Oct - a client who is staff is not always Personal; (4) no client -> "Is this a Hit project or your own?" (Internal / Personal); (5) a new client who is not staff -> department default (Audio Post, Music = Advertising; Localization = Entertainment), else "Advertising or entertainment?". Internal = Hit's own work, no client. **Tel recodes Clients `Client Type` to the four by Thu 1 Oct.** Build Fri 2 Oct with 69. **1 Oct: scope widened** - defaults by department and role (Booking Defaults table), fixed short replies; plan in `docs/design/booking-defaults.md` |
| 27 | Can open the same consent request twice **Built 21 Oct (slice 2, not imported yet): Open Consent Request v12 + Jessie — Request Messages + Slack Interactions v37 (`docs/design/slice-2-approvals.md`).** The same requester, room and time again returns the open request. | Build |
| 28 | Booking over your own booking asks *you* for consent | **LIVE 28 Sep 16:28 PHT** (Book Session v54, Move v22: SELF_BOOKING → "you already have it") |
| 23 | After "room taken", re-offers the same failed slot | **Built 28 Sep:** ROOM_OCCUPIED lists the usual rooms actually free in that window (Book Session v53, live) |
| 29 | Music sessions don't require an arranger | **LIVE 28 Sep 16:28 PHT** (Book Session v54): asked whenever a Music session's type lists an arranger; "no arranger" accepted |
| 30 | Celebrity sessions don't suggest a holding room | **LIVE 28 Sep 16:28 PHT:** prepared summary notes it from Room Requirements |
| 44 | Tells the requester "Booked" even when the room declines seconds later (clash she can't see) | **LIVE 12 Oct (Book Session v106-v108): the room's answer read back 6 s after creating; a decline replies in code. Decided 13 Oct: delete it** - the calendar must never keep a booking the room refused; Jessie deletes her own event and says so (form version: with a one-tap rebook). Build |
| 35 | Timestamp junk-guard not yet in Move Booking / Expand Series | LIVE 28 Sep with 51 (Move v20, Expand v2) |
| 37 | Never run live: priority request timing out; same-day / next-day M-booth windows **21 Oct:** the slice 2 build (Consent Sweep v3) also tells everyone when a request runs out - test the timeouts with it. **21 Oct (the sheet):** the priority timeout HAS run live - four RED FLAG rows were marked EXPIRED by the Sweep on 5 Oct (13:4x UTC); nobody was told (Sweep v3 fixes that). The old Sweep's Mark Expired also made n8n add a `_sweepAction` column (col AC) - harmless; can be deleted once Sweep v3 is in (v3 writes only the sheet's columns). | Test now / watch at launch |
| 38, 16 | 2027 test events still on the calendar | **38 mostly done 29 Sep:** today's five cancelled through Jessie; BROWSE, NET-KUBA / JP, M4 - Howard, PROJ ORANGE, NOREGRESSION, CELEBTEST removed by Apps Script (14:35 PHT); the consent-test M1/M4 holds are gone. SMOKETEST stays. **Left: GUARDCHK (16)** |
| 55 | **Two cancels in one message show one card.** Both were prepared, only the last card reached Slack | Build (main) |
| 56 | **A cancel with no date guesses the date from the conversation** instead of looking it up | **RESOLVED 29 Sep, verified live through Slack 17:53-17:55 PHT** (Cancel v20, Find v7, main v191): "cancel QANODATE" with no date -> Find Booking by name -> card for 7 Oct -> cancelled |
| 57 | **A late Slack retry after a re-send runs twice**: two identical summaries (29 Sep 15:41, 16:16) | **LIVE 29 Sep 17:20 PHT:** main v189 Duplicate Check |
| 58 | **Lowercase initials / a bare "bp" answer refused**; an unbacked "not on the staff list" | **LIVE 29 Sep 15:59 PHT:** main v188. Bookers: BP Valenzuela's Initials to BPV (Tel), keep BP in Info |
| 59 | **Series summaries and events:** model-written summary lines lose their bold labels and gain a leading space; no Booking Type line; the created events carry no "Type:" (Book Series does not pass the booking type) | Build (after launch unless quick): prepared series summaries; pass bookingType in Book Series |
| 60 | **Two cancels in one message: the model sometimes prepares only the first** ("cancel QAS3 ... and LIKHA - BD ..." - one card, no Next line); three dates of one title worked | Watch; a deterministic split would need the titles parsed from the message |
| 61 | **"no" to a move card re-offered the corrected move** instead of cancelling it (29 Sep 22:29: the earlier "3-6pm not 6-7" still counted); a second "no" cancelled | **LIVE 29 Sep 23:10 (main v193), verified 23:16 through Slack** |
| 62 | **"This week" availability checks one day** (29 Sep 23:17: one Monday-to-Sunday window starting on a day already past - a room was "taken" if anything touched it all week; "Dates checked" named only Monday) | **LIVE 30 Sep ~16:14: Room Availability v12 (multi-day check fix) + main v197 (this-week range fix); verified 16:15-16:16 against the calendar.** A window over several days is answered day by day, the same hours each day (whole days when midnight to midnight, up to 14 days): per room free / taken by what and when, or each day's free rooms; "this week" runs from today |
| 63 | **A change right after a series moves one date without asking which** ("make it 3pm instead" after a 2-date series -> the 9 Nov date only) | **LIVE 30 Sep: main v198-v201.** Decided: ask which date. Verified live: the question, a picked date, "all" -> the 2 Nov card (code) with Next, the yes moves 2 Nov only (v200), the next card's yes goes through (v201). **Left: item 68** - at the 9 Nov yes the model called Move Booking twice at once: one extra 9 Nov event (room declined), and a misleading "partial" message |
| 64 | **Session-type shorthand as project / client** ("book isr ..." -> ISR / ISR / EG), and any client that is only the project again | **LIVE 30 Sep ~13:20:** Book Session v68. Optional: Tel adds an "Also known as" field to Session Types (e.g. VO Recording: ISR, In-Studio Recording) - needs main's Room Table to pass it on as `aka` |
| 65 | **A colleague booked for became the engineer** ("book orange studio 7 for anj" -> "Angelo Villegas is down as the engineer"; Anj is a Music Arranger), and a music session type was assumed | **LIVE 30 Sep ~14:03: Book Session v70 (for-person fix) + main v196 (client nickname search); verified 14:06-14:16** (which-Anj asked; "angela" -> QAANJ / Angela Dela Calzada / HL, External, no "(for ...)"). Decided 30 Sep: with no engineer named and a requester who is an engineer, the requester is the engineer - in code from Book Session v71 (LIVE 30 Sep), with a note on the summary. The two Anjs: Angelo Villegas (Bookers, Music Arranger) and Angela Dela Calzada (Clients, Advertising Producer, Notes "Goes by Anj") - asked which one. Still open: the session type was assumed (Music Vocal Recording) with none typed - a judgement call, like QA M2. Nicknames shared by two clients, or a client's nickname that is only in the Name, are not covered: a "Goes by" in Clients Notes is what makes it work |
| 66 | **The date is forgotten when the requester answers within seconds** ("no client" 3 s after the question -> "What is the date for this booking?"; "tomorrow" was in the request) - static data is saved only when a turn finishes | Built: main v195 (date carry fix) reads the date from the requester's earlier messages when nothing is carried. **LIVE 30 Sep ~13:28, verified 13:29** (Turn Log: v194 exec 18503 MISSING_DATE with the reply 3 s after the last row; v195 exec 18526, same 3 s gap, date carried). Other static-data carries (the epoch) have the same race - a reset answered within seconds is the case to watch |

### 🟢 Additive: fine after launch

| # | What | Blocked on / owner |
|---|---|---|
| 36 | Booth holder can't book their own held booth directly | Build |
| 1–4, 7 | Airtable room-data contradictions (stereo rooms marked 5.1, Studio 1, Studio E, a trailing space, duplicate rankings) | Airtable (Howard) |
| 10 | Backfill each new window (Jan onward); optionally match the alt-email column | Per window |
| 11 | Explore an n8n update | Server |
| 13, 18, 39 | Speed: first Code node ~3.5s, first outbound call ~4s, new staff-list reads ~1s | Server / later |
| 40 | Leftover snapshot files from renames in `workflows/live/` | **Done 28 Sep:** approved; current snapshots refreshed first, then the 5 old-name files removed (all 5 ids still active under their current names) |
| 41 | `Booked For` notice quotes three words instead of the name | **LIVE 28 Sep 16:28 PHT** (main v166) |
| 67 | **Day-by-day availability layout:** a blank line between days, and within each day the studios, the M booths and the vocal booths on separate lines | Build (Room Availability + Guard Probe); parked 30 Sep |
| 142 | **SType onto the first line of the event description** (Howard, 28 Oct: why is it on a line of its own?) - after launch, one round: readers first (Slack Interactions' `evType` in 15 nodes, Reminders, main's Mine / Change Reply: accept the tag in the first line as well as on its own line), then Move (Resolve Booking reads either, writes it into the first line), then Book Session (Check Conflicts adds `SType: …` after Dept; Create Event stops the separate line). Already fine: Room Availability, Open Consent Request, both Decide Preempt, Move's Room Check, Cancel (they stop at `|` / a line break). Keep the label `SType:` (renaming it adds four more workflows). Sims that check a new event's description need updating; old-form events stay readable | Build - after launch |

**Resolved** (details at the bottom): 5, 6, 8, 9, 12, 17, 19, 20, 24, 25, 31, 32, 45. **Item 14** is a permanent
known constraint, not a task.

---

## 🔴 Urgent: details

### 125-132. The launch review (27 Oct)

A read-only review of every live build after QA round 4 (three passes: launch readiness, main's dead paths, the Slack app's
coherence). Findings are on the launch board above; the evidence:
- **125:** Slack Interactions' Execute Workflow nodes (Prepare, Book, Book Series, Move, Cancel, Room Availability), Book
  Session's `Get Events In Window` and Open Consent Request's `Write Pending Row` stop the run on an error, and no workflow has
  an Error Workflow - the person sits on the working message.
- **127:** Reminders `Build Reminders` reads `team:\s*([^|]+)` (past the line into "SType … Notes …") and keeps any token
  shaped `U…`; it also matches "(for X)", Engineer: and Arranger: anywhere. Slack Interactions `Render My Bookings` the same
  for `team:`.
- **128:** the Change path's `Ask Again` is a views.update with no DM fallback; `Show Step 2`, `Show Note`, `Open Cleared`,
  `Show Change C`, `Update Cancelled` continue on error with nothing reported.
- **129:** `notices()` in Booked Notices supports `x.line`, the Series / Change copies do not; Read Change rebuilds `team:` as
  engineer + arranger only; Move's `Build Recipients` always says "moved" and tells the old team.
- **Built 27 Oct (125, 127, 128, 129):** Slack Interactions v46 - the eight calls continue on error, the usual answer says it in words, **Ops Alert** DMs Howard the error (stays Howard after launch, like Report Refused); **Ask DM** (Continue changing), **Step 2 DM** (Continue booking), **Cancel DM**; people read from the first line everywhere (Reminders v7, Cancel v33, Move v39, main v284, SI's My bookings / Series Notices); one notices(), a series' "for" person told "booked N dates for you"; Read Change's teamWas + Move v39 keep who it is for on a change; Move v39 says "changed" for a details-only change and "You were taken off this session". Left as is: `Show Note`, `Open Cleared`, `Show Change C` (an update to a window the person is looking at - a failure means it was closed or the click was slow; pressing again works), Book Session's / Open Consent Request's own error paths (their errors now reach Slack Interactions' handling), the QA-only '[DEV] would notify' vs 'Test: this is for' wording and the nav button order between the SI notices and Cancel / Move's.
- **133 (queued 27 Oct, Slack test of SI v46):** "Jem Lin" kept through the Change form (after "Did you mean Jem Lim?") goes into the title but not the New Clients sheet - the Change path (Slack Interactions Read Change / To Move, Move Booking) checks Airtable Clients and logs nothing. Booking logs it (Book Session Build Log Row -> Log Booking). Both paths check Airtable only and nothing reads the sheet back or copies it to Airtable, so a kept misspelling is flagged again next time until someone adds it to Airtable (wanted). Build: log a client kept through Change the same way; and on both paths write the near-miss Airtable names that were offered ("Close to: Jem Lim") into the row, so review can tell a misspelling from a real new client - needs a "Close to" header in the New Clients tab first.
- **121 / 122 (built 27 Oct):** Move v40 finalizes a request only when the changed booking no longer overlaps the requested slot, else the row follows the booking (Retarget Row: new event id, title, Messages.inc); Slack Interactions v49 claims a request before acting (the "Claim" column, 2 s read-back - one answer at a time), Source Check leaves a redrawn request card alone, Build Change C opens the booking the row names now; Sweep v4 waits on a fresh claim. Left as is: the request cards keep showing the old time after the booking moved within the slot (their buttons act on the current booking); Sweep's own placement does not claim (it re-reads the row in Finalize). `scripts/test-consent` is stale since Open Consent Request v12 (sim-approvals covers v12).
- **131:** main v283 per message: Ack Reaction, Get Sender (users.info), **Read Pending Consent (Sheets, the whole tab)**,
  Read Reference Cache, Get Recent Messages (12), Gate Context; a question adds **Get Transcript (25 - a second history
  read)**, **Read Prepared (unused)** and the dead Book / Cancel / Move / Series Direct checks. Turn Log Row, Cancel Direct
  Reply, Room Table and the prompt name those nodes literally (gotcha 25) - remove them in one build.

### 114. Airtable data check before the Slack-app build (14 Oct)

- **15 Oct:** Mike Villegas was missing from the form's Arranger list - his Info says "Head of Music, Arranger" and the form
  wanted "Music Arranger". Slack Interactions v18 accepts any "Arranger"; worth checking every arranger's and engineer's Info
  names the role plainly.

The Slack-app forms (`docs/design/slack-app-v1-scope.md`) decide which fields to show and which rooms to offer from
Airtable, so these must be right before the first slice is built. Owner: Howard (Airtable owner since 19 Oct; was Tel).

- **Booking Defaults:** a row for every department; the **Marketing** row's Engineer rule "Ask (they book for Post /
  Music)" changed (e.g. to "none") - the engineer field applies to studio sessions only, which Marketing rarely books.
  Check every row's Engineer, Default Type, Also possible and Expects client against how each department really books.
- **Session Types:** Priority (and Last Resort where it applies) filled for every type - they decide which rooms the form
  offers.
- **Session Types - extras:** which types need a vocal booth (always / optional) and which use holding rooms. Today this is
  free text in Room Requirements ("Separate vocal booth", "pair with one or more conference room as holding areas"); a
  clear field (e.g. *Booth*: required / optional / none, *Holding rooms*: yes / no) would let the form decide without
  reading sentences.
- **Localization Projects:** Client Name on every project code - the form takes the client from it.
- **Rooms & Studios:** Paired with on every studio that pairs with a booth; Vocal Booth on the booths; Active / Bookable
  correct.
- **Bookers:** Department set for everyone (it picks the Booking Defaults row); Slack User ID was checked on 13 Oct (all
  58 set).
- **Bookers - roles in Info:** the booking form lists as engineers only the people whose Info names an engineer role (Post /
  Music / Loc Engineer, secondary roles too), and as arrangers only "Music Arranger" (Slack Interactions v4). Everyone who
  engineers must say so in Info. Known gap (14 Oct): **Regie Ambas** is an engineer but Info says only "Head of Audio Post"
  - add "Post Engineer". Check the other heads too (Head of Music, Head of Localization, Head of Video Post) and anyone
  else who engineers or arranges.

### 107. "next next thursday" read as next Thursday (9 Oct 14:20)

Live on main v254 (Howard's DM; Jessie's today = Saturday 9 Oct 2027). "book studio 7 next thurs from 1-4pm" resolved to Thursday 14 Oct (the Thursday of next week) and got the taken-room heads-up (YES / O'Brien / HL, 2-5 PM). "next next thursday i mean": the model answered in its own words with the right date (21 Oct) and asked "Do you want me to check Studio 7 from 1-4 PM that day, and what's the session type, project and client?". "yes": v249's restated line, from Gate Context's date, said "Thursday, October 14" - a wrong read in code. The details answer then got the 14 Oct heads-up again from Book Session's ROOM_OCCUPIED (Prepare Booking's date comes from Gate Context when the model's date was not typed). Root cause: Gate Context has no reading for "next next <day>" and matches the "next thursday" inside it. Fix list in the triage row; test with test-gate cases ("next next thursday", "thursday after next", "the following thursday", "next thursday" from each weekday) and the 14:20 exchange.

### 103. "book 11-1 instead" read as 12:00-1:00 PM (8 Oct 23:38)

Live on main v248: "book tomorrow 12-2pm studio 7" -> taken-room heads-up (Studio 7 booked 1-3 PM); "book 11-1 instead" -> an availability answer for **12:00 PM - 1:00 PM** ("✅ Studio 7 is free 12:00 PM - 1:00 PM" + "Also free then"); "no, book studio 7 for 11am - 1pm" -> the details question, then the right card (YELLOW ROAD / Sasa Abella / HL, 11:00 AM - 1:00 PM).

Why: Booked For's RANGE needs am/pm on at least one side (`m[3] || m[6]`), so "11-1" was not read and the newest range it found was the earlier "12-2pm"; the model mixed the two into 12-1. Then main v246 sent Room Availability's layout as the reply because the model had called it - v246 does that for any reply that is not a card, so a booking turn that checks availability ends as an availability answer.

Wanted (Howard, 8 Oct): with no studio named, "instead" keeps the same studio and day; the booking is restated (studio, date, time) before the other details are asked. Fix list: (1) a range with no am/pm read by working hours - 8-11 morning, 12-7 afternoon, the end after the start ("11-1" = 11 AM-1 PM, "2-5" = 2-5 PM); (2) "instead" keeps the last studio and day; (3) v246's replacement only when the requester asked about availability (no booking verb in their message); (4) the details question written in code with the booking restated. Tests: Booked For cases offline, test-gate, the 23:35-23:39 exchange in Slack.

### 102. When the room is taken: the alternatives to offer (asked 8 Oct)

Live 8 Oct 23:35 on main v248 ("book tomorrow 12-2pm studio 7"; Studio 7 is booked 1:00-3:00 PM): the reply gave the heads-up, "Free at that time: Studio 1 · Studio 2 · Studio 8 · Studio F · Studio 3", and "Studio 7 is free at that time on: Sunday, October 10 / Tuesday, October 12 / Wednesday, October 13". Howard's spec for what to offer when the time asked for is taken:

1. **The closest time in the same studio, same day** - the nearest free slot of the same length, before or after the booking (for a 12-2 PM ask against a 1-3 PM booking: 11:00 AM-1:00 PM, one hour earlier and back-to-back with it, then 3:00-5:00 PM after it; the nearer first).
2. **Other studios free at that time** (as now; the usual rooms for the session type when one is known).
3. **Other days for the same studio: ideally one, two at most** (now three).

Where: Early Room Result (the early room check, main v230/v231), Book Session ROOM_OCCUPIED (Guard Probe's v235 layout) and Move Booking's taken-time reply - check each one's source of alternatives. Room Availability v20 already returns the busy intervals per room, so the same-day slot can be computed in code (gaps of at least the asked length within working hours; suggestions only between 8:00 AM and 10:00 PM - decided 8 Oct - while **every time stays bookable**: the window limits what Jessie offers, never what can be booked). Test offline (sim-early-room-check, sim-availability-reads), then Slack: the 23:35 ask, a time with no same-day gap, a session type with usual rooms.


**Built 9 Oct** (main v249, Book Session v101, Room Availability v22): the early room check and Book Session's ROOM_OCCUPIED (prepare) offer the same room's nearest free time that day first (before and after, nearer first, a tie the earlier; 8 AM - 10 PM), then other rooms, then one other day (two when there is no same-day time). **Not done: Move Booking's taken-time reply** ("That time is already booked ... Want a different time or room?") still offers nothing - it reads only the new window; same treatment next.

### 100. Booking lists written in code (8 Oct)

Every other fact the requester reads is written by code since 8 Oct; booking lists are not. List Events hands the model raw Google Calendar events and the prompt's *Showing bookings* section asks it to filter "my bookings" (booker, engineer, initials), turn times and all-day holds into text, and group repeats - exactly the work Room Availability v20 took away from it for free/busy. Plan: Find Booking gains a date range and a `mine` filter (by booker ref, engineer and initials) and returns `reply_text` in a fixed layout (date, time, title, room); Guard Probe sends it like Room Availability's; List Events is removed from the agent and the prompt section rewritten. Test offline against made-up calendars (a new sim), then Slack: "what do I have booked this week", "what's in Studio 4 next Thursday", "is studio 7 free tomorrow 2-5pm".

### 101. Before launch, on the model (8 Oct)

- The Gemini fallback runs only when Haiku fails. It last answered with memory (v236); it now gets the transcript like Haiku. Force one fallback on a test copy (a wrong model id on `Claude Haiku`) and run a short round.
- Console (platform.claude.com): monthly spend limit $50 - raise toward the $340 credit (no payment method is on file, so nothing is charged past the credits); delete the two Organization-scoped keys (the workspace key is the one in use).

### 99. Claude answers from the conversation instead of calling the tool (8 Oct)

Summary of every test, fix and the comparison with Gemini: [`docs/qa/haiku-swap-tests-2026-10-08.md`](docs/qa/haiku-swap-tests-2026-10-08.md).

**Status log (8 Oct, as written during the day):** **LIVE 8 Oct ~19:43: main v242 (memory notes, includes Tara's v241) + Cancel Booking v23.** **v242 round (19:44-19:49): no card copied or withdrawn, but two extra "shall I prepare it?" questions on cancels, then Haiku copied the notes' style ("[Availability check run by its tool ... Result to follow.]"). LIVE 8 Oct ~20:02: main v243 (transcript, no memory):** (see below) **v243 round 20:03-20:04: the first cancel after a reset was withdrawn twice - not invention: Prepare Cancel("QATEST") was refused AMBIGUOUS_TITLE and the refusal itself told the model to write a card ending "Confirm to cancel. (yes/no)" (old text, also in Move Booking). Built: Cancel Booking v24 + Move Booking v26 (near title on the card) - candidates, NOT imported.** **8 Oct review (scripts/audit-model-text, new): the same old "write the confirmation yourself" text in the prompt's Rescheduling step, Book Session (NOT_CONFIRMED, MISSING_DETAILS, TITLE_INITIALS), Book Series and the Cancel/Move tool descriptions. LIVE 8 Oct ~20:19: main v244 + Book Session v98 + Book Series v8 + Cancel Booking v24 + Move Booking v26 (all before/after MATCH, ids checked); audit clean on all seven.** **Slack round on v244 (Haiku 5.5, 8 Oct 20:20-20:32, one conversation, no reset after the first): 24 of 25 correct, 0 cards withdrawn, 0 made up - cancel by short title, book/yes/repeat yes, availability (time + free rooms), "move it to 2pm to 3pm" (resolved from the transcript), cancel after a move (post-move time), the same request twice (identical card from the tool), conditional yes, "no wait, keep it at 10am", no, 4-date series + yes (4 events, 52 s), four cancels in a row; calendar clean. One wrong reply, not the model: "cancel it" right after "Moved ..." got "That's already moved - nothing else was changed." - Gate Context's YES list includes "cancel it" / "book it", and Prepared Cancel's repeat-yes guard took it for a second yes (long-standing; same on Gemini). Small wording: "No, Studio 7 is taken" without "free the rest of the day"; the no-reply is wordy.** **LIVE 8 Oct ~20:38: main v245 (cancel it after Moved).** **Checked in Slack 20:39-20:41 (Haiku 5.5): book, yes, "move it to 2pm to 3pm", yes, "cancel it" -> cancel card at the moved time, yes -> Cancelled, "cancel it" again -> "That's already cancelled". 7/7, calendar clean.** **QA-scenario round on v245 (Haiku 5.5, 8 Oct 20:44-20:57): 13 of 13 scenarios passed, 0 cards withdrawn or made up** - B1 missing details in one question; early room check on a taken Studio 7; F1 availability; F3 "cancel that one"; N1 "is Studio 3 free ..." then "book it" (unusual-room question, then the card); N2 "actually make it 3pm instead"; B3 a conference room request while a Studio 3 card waited (Studio 3 not booked; Likha card, booked, then cancelled by a partial title); E5 "tomorrow ... project wheat sun" (Sat 9 Oct 2027, title WHEAT SUN); E6 "what studios are free on sat?"; E4 O'Brien; Taglish "pa-book naman ..." and "hindi"; X4 a made-up title (nothing cancelled); E2 "last monday" (past-date heads-up); calendar clean of test events after. Findings, none from the model swap: (1) E4: "Did you mean Brian Cua, or is O'Brien a new client?" - the client near-miss check offered a staff member; (2) X4: all-day holds listed as "(12:00 AM)" in Cancel Booking's not-found list; (3) N1: "You asked for 2:00 to 3:00 PM earlier" (only 2pm was said); (4) a leftover QA event from 6 Oct, "YES / O'Brien / HL" (Studio 7, 14 Oct 2027 2-5 PM, booked by Jess) - project "YES" looks like a yes taken as the title on that day's build; for Jess to remove, and worth a look. **Wrong read, live 21:44 on v245: "what time is studio 7 free tom" -> "taken all day" for a 1-3 PM booking** (Room Availability gave the room asked about no times; the code layout was skipped). LIVE 8 Oct ~21:56: Room Availability v20 + main v246 (availability read in code). **Slack round on v246/v247 (8 Oct 22:02-22:09, Haiku 5.5): the 21:44 wrong read is fixed** - "what time is studio 7 free tom" and "what's free tom for studio 7" -> "⚠️ Studio 7 is booked 1:00 PM – 3:00 PM (CATTAIL / Sasa Abella / HL) - free the rest of the day." + "✅ Free all day: ..." (code); "no" to a booking card -> "No problem - nothing was booked. What would you like to change?" and to a cancel card -> "Okay - it stays booked." (code, 5 s); "cancel it" after Booked -> cancel card; calendar clean. Open from it: (a) "is studio 7 free tomorrow from 2pm to 5pm?" was answered correctly but by the model (it quoted the unclipped 1-3 PM booking, so not from Room Availability - probably Find Booking / List Events: Phase 2); (b) a reasoning leak - "VO Recording is a Post session, and QATEST8 has no Localization record, which is expected for Post work." - and "I still need the engineer's name" for an engineer requester (a statement, so v207's question rewrite missed it); (c) the not-usual-room reply for a room not in the ranking at all (RA NOT_RUN_HERE) is still model-worded, though short; **LIVE 8 Oct ~23:07 for (b) and (c): main v248 (leaks + room reply) + Room Availability v21.** **Checked in Slack 23:08-23:10: (b) fixed - details given -> the card straight away, no leak, no engineer ask; "no" -> code reply. (c) not yet: the Studio 3 reply comes from Book Session's ROOM_UNSUITABLE (a room in neither list), not Room Availability - Book Session v100 (room question word for word) LIVE 8 Oct ~23:24.** **Checked in Slack 23:25: "book studio 3 ... vo recording" -> "Studio 3 isn't a usual VO Recording room - the usual ones are Studio 7, Studio 8, Studio F and Studio C. One of those, or still Studio 3?" (word for word); "still studio 3" -> card with "Not a usual VO Recording room - booking it as asked."; "no" -> code reply; calendar clean.** Also seen: the details question offered a choice ("VO Recording or something else?") and confirmed the engineer, so the fixed-question rewrite left it as it was. (d) the details question is shorter but kept its times, so the fixed shape did not apply. **LIVE 8 Oct ~22:01: main v247 + Book Session v99 (brevity):** "no" to a card answered in code, filler/recap/closer trims, details question in one fixed shape, the not-usual-room question word for word, a length rule. Next: Phase 2 - booking lists (List Events / Find Booking) written in code. Still open from the rounds: availability wording ("free the rest of the day"), the wordy reply to "no", three date formats on series cards; one forced-fallback check of Gemini without memory. memory removed, a code-written transcript of the conversation instead, named cancels straight to Prepare Cancel. Guards already LIVE: v238 withdraws a card no tool made, v239 checks done-claims anywhere in the reply. v242: memory keeps a short note in place of each card, cancel card no longer repeated by the model (Cancel Booking v23), Anthropic's "rules hold for the whole conversation" line, Claude Haiku max tokens 8000 / 2 tries. Then a full Slack round with a cancel stress test; any withdrawn card -> launch on Gemini (slots swapped)

Found in the Slack rounds on Claude after main v237 (Haiku primary). Results, Howard's DM:

| Build / model | Step | Result |
|---|---|---|
| v237 Haiku 4.5 | book, yes, repeated yes, move, yes | correct |
| v237 Haiku 4.5 | availability ("is studio 7 free on december 14 2027?") | the booking's time now given; "taken that day" and a confused "did you mean to confirm?" |
| v237 Haiku 4.5 | cancel after a move (14:43) | a cancel card the model wrote itself, pre-move time, no tool (intermediateSteps empty) -> v238 |
| v238 Haiku 4.5 | the same cancel again (15:01) | "... has been cancelled." - no tool, booking still there; the claim check only read the start of the reply -> v239 |
| v239 Haiku 4.5 | after reset: cancel, yes | correct |
| v239 Haiku 4.5 | the same booking request twice | copied card withdrawn twice (the withdrawal notice did not help) |
| v239 Haiku 4.5 | conditional yes, no, 4-date series + yes | correct (series 36 s) |
| v239 Haiku 4.5 | cancel one series date; again 8 s after a reset | withdrawn both times |
| v240 Haiku 5.5 | cancel 7 Dec (fresh), 14 Dec, 21 Dec | 7: correct; 14: withdrawn, correct on retry; 21: withdrawn twice |

Every failure had a card earlier in the conversation. n8n's Conversation Memory keeps only the requester's text and Jessie's
text - no tool calls - so to the model the history shows Jessie answering "cancel X" with a card herself, and Prepare Cancel's
own instruction ("Send the requester this card as your whole reply") puts the card in memory word for word. A reset sent and
answered within ~8 s did not help (15:22). Not the epoch race first suspected: Gate Context already takes the epoch from a
"reset" in the Slack history. Unexplained until that execution's Conversation Memory is read.

Haiku 5.5 settings (checked against Anthropic's docs, 8 Oct): leave temperature / top_p / top_k unset (any non-default value is
a 400); leave n8n's Enable Thinking off (it sends `budget_tokens`, which Haiku 5.5 rejects with a 400 at any amount); effort and
prompt caching are not reachable from the n8n node. Cost at ~$0.10 / MTok input is about $5-7 per 1,000 turns.

Also from these rounds: three date formats (series card "Tuesday, 7 December 2027", series result "December 7, 2027 (Tue)",
single cards "Tuesday, December 14, 2027"); an extra "Also free: ..." line under an availability answer (14:36, conflicting
with the list above it); "no" to a card answered "What needs to change?" (fine, terser than before).

### 98. Prompt hygiene - v236 review (8 Oct)

**Update 8 Oct ~17:15 (Tara + Claude): main v241 built, NOT imported** (`scripts/build-v241.py`, on the v240 download). It
fixes points 2, 3 and two tidy-ups below, plus two failures from Tara's harder Slack test on Haiku (group 1, 16:57-17:03):
"no wait, keep 7" after a Studio 8 card -> "The summary above still stands" (no Studio 7 card; the next yes was safely
refused and a correct card shown), and "actually make it 2 hours" after "Booked." -> "Reply yes to book it", then "I
haven't booked anything yet" with the booking on the calendar (Booked For worked out move times only from a clock time).
**Correction to point 1:** Rescheduling step 4 ("On yes, call Move Booking") is not dead - it is the fallback when Move
Direct cannot read the card (a move the model wrote without *Now:* / *Moving to:*). Left as is. Still open: Department
duplication, the *Showing bookings* example, the year shift (33). Scenarios B-E of the harder test (Taglish, two requests
in one message, reset) not yet run.


Found by reading the live v236 prompt (30,099 characters, line numbers as in the `systemMessage`) and the 16 tool
descriptions. Size is under control: 29,621 characters at v181, so 55 builds added only ~500, with fixes going into
code. The six v181 fixes are all present. Howard is trying a Claude Haiku model to see whether results change; the
prompt was written against Gemini, so re-check these on whichever model stays.

**Fix before launch**

1. **Stale move steps (lines 221-222).** "end that message with the line `Confirm to move. (yes/no)`" and "4. On yes,
   call Move Booking". Since Move Direct (68, main v202) a yes to a move card is carried out in code. The model only
   sees the yes when Move Direct declines - and this text then tells it to move anyway: the same shape as v180's
   cancel notice (fixed in v181) and the cause of the 30 Sep double move. Rewrite like *Cancelling* step 4: the yes is
   carried out automatically; never call Move Booking for it; if a yes reaches you, show the card again.
2. **"Look up before booking" vs "nothing needs looking up first".** Line 63: Prepare Booking checks the engineer,
   client and a named room itself, "Nothing needs looking up first". Line 100 (*Rooms & Studios*): call it "once the
   requester names a room", under a section headed "Look up before booking". The contradiction invites extra
   Airtable calls on every booking (speed). Rename the section ("What Prepare Booking checks") and keep lookups for
   explicit questions and ambiguity only.
3. **Broken line in *Tone* (line 310):** a stray `Avoid:```` (an unclosed code fence) before the real "Avoid:"
   example - edit debris the model reads on every message.

**Tidy-ups**

- *Department* (lines 110-116) still has the model map roles to departments and "use it and say which"; Prepare
  Booking does this in code, so the two can disagree. Keep only "pass it when the requester says it; when Prepare
  Booking asks, ask".
- Line 160 hardcodes rooms ("Studio 1-6, with Studio 7 as a last resort") - against the read-Airtable rule; goes
  stale when Tel changes the ranking.
- Line 155 "Never offer a room in neither list - Book Session refuses it": not true with `room_override`.
- *Showing bookings* example (line 255) uses the `Dates:` layout for M-booth holds; on 29 Sep single all-day holds
  came out as "Dates: September 30 (Wed)" with the weekday wrong (30 Sep 2027 is a Thursday).
- Line 1 still has the QA year shift `plus({ years: 1 })` - goes to zero with Gate Context's `YEAR_SHIFT` (33).

**From the 8 Oct Slack round (97)**

- **Availability omits the time.** "is studio 7 free on december 14 2027?" -> "Studio 7 is taken on Tuesday,
  December 14, 2027 by "QATEST / Jem Lim / TL"." The booking was 10-11 AM; the rest of the day was free.
- **Two date formats.** The series card lists "Tuesday, 7 December 2027"; single cards and the series result use
  "Thursday, November 4, 2027".

**32. Thread-broadcast errors: harmless duplicates, not lost replies. RESOLVED — v156 LIVE 2026-09-26.** *Corrected
2026-09-26 — the first write-up of this, which came from Tara's side, was wrong about the impact.*

When a tester replies in a thread with **"also send to channel"** ticked, Slack sends **two** events:

| Event | Sender at top level | What happened (24 Sep, Tricia) |
|---|---|---|
| `thread_broadcast` — the reply itself | yes | **processed normally**: execs 10920, 10924, 10929 all succeeded, and Jessie booked and replied |
| `message_changed` (inner `thread_broadcast`) — Slack's notice that the thread was updated | no | `Get Sender` looked up an empty user id → `user_not_found`: execs 10921, 10925, 10930 |

So **no reply was lost and no booking was missed**. The three errors are the duplicate notice failing. It
is log noise, not a user-facing failure — downgraded from urgent.

**Do not fix this by making `Get Sender` read the nested `message.user`.** That would send the duplicate
notice through the agent too, and Jessie would process every thread-broadcast reply **twice**.

**The fix: v156, `DM filter` only.** Two conditions added, dropping `subtype` `message_changed` and
`message_deleted`; `thread_broadcast` and plain DMs pass exactly as before. Built from a fresh pull of live
v155, so it reverts nothing. Replayed against the seven real events from 24 Sep: every success still kept,
every error dropped. 209 checks + 28 scenarios pass. `leftValue` is `$json.subtype || ''` so an absent
subtype is a string under strict type validation, not undefined.

**Pushed 2026-09-26 03:41 UTC and smoke-tested live:** Tara's plain "test" DM (exec 12116) passed `DM filter`,
ran 24 nodes and got a reply; Jessie's own echo (12117) passed `DM filter` and stopped at `Loop filter` as
designed. `reapply-main-fixes --check`: all v151–v155 fixes present.

**33. Launch switches: flip together when Jessie goes to staff.** Full detail and the post-flip checks are in
[`docs/launch-checklist.md`](docs/launch-checklist.md). In short: `YEAR_SHIFT` → 0 in `Gate Context` together
with the prompt's `plus({ years: 1 })`; `DEV_REDIRECT = ''` in **three** places (Cancel → Build Recipients,
Move → Build Recipients, Open Consent Request → Build Request; the third was missing from the checklist
until 2026-09-25); and a decision on `HAIST Dev` god-mode (keep for Howard/Tel/Genzo, or pull).

**15. The instance goes unreachable to the outside world for hours, recurring, mechanism unproven.**
Recorded so far: 2026-09-02, twice on 2026-09-03, and a long one on 2026-09-05.
Each time, Slack messages stop producing executions while n8n keeps running
scheduled work and serving HTTP — so the container is healthy and the inbound path,
not n8n, is failing. Recoveries have happened with nobody touching it.

The 2026-09-05 window is the best-documented. Jessie's last inbound execution was
00:05, the next was 13:03 — about thirteen hours. Both bots came back at the *same
second*: Posty at 13:03:13, Jessie at 13:03:31. Two separate bots resuming together
means the shared front door recovered, not either bot — strong support for the
Cloudflare tunnel / host DNS being the cause. The daily pruner (04:00) ran straight
through the outage, confirming the scheduler stayed alive. Note the reported "up by
10:30" was not real: no message got through until 13:03, so a test at 10:30 was
still hitting silence.

Independent, external corroboration arrived by accident: the nightly backup runs on
GitHub's servers, outside this network, and it failed to reach the API at ~05:00
Manila on both 2026-09-04 and 2026-09-05 — an outside client getting nothing,
confirming the site was unreachable from the internet at that time, not merely
internally wedged. (The backup now retries and skips cleanly instead of crashing,
and was moved off that window.)

Still the only hints at the moment of failure are outbound DNS errors (`EAI_AGAIN`,
"DNS server returned an error") minutes before. What would settle it: a real
external uptime check on the public URL (catches it live, alerts even when the
network is down, needs no server access), and the `cloudflared`/tunnel container's
own log from a failure window (needs shell). The nightly backup and daily pruner
are in place; a watchdog and an uptime check are not yet. Pruning once correlated
with recovery but was never cleanly isolated from toggling, and the 2026-09-05
recovery happened with nobody pruning, so "the execution table filled up" is not
the cause.

**21. The Cloudflare change — and nobody on this project can make it.** The Cloudflare
account for `signal.hitpromanila.net` belongs to IT, not to anyone working on Jessie. Do
not write this up as something the reader can go and do; it has to be **requested**.

What to ask for, in this order:

1. **Look up ray id `a3b90afebfcd9b19`** in Security → Events. It names the exact rule or
   service that issued the challenge. One lookup, and the cause stops being a shortlist.
2. **Filter Security → Events to `signal.hitpromanila.net` for 21:00–22:00 UTC on
   15 September** — a measured outage hour. Slack's blocked requests should be there.
3. **The fix: a WAF skip rule on `/webhook/*` for that hostname**, exempting it from bot,
   reputation and challenge logic. Needed before launch (12 October) regardless of what the
   lookups say — any rule that can issue a challenge on that path will take both bots
   down again, and **no automated caller can ever solve a challenge**.
4. While they are in there: allow the GitHub Actions ranges, or include the API path in
   the skip, so the nightly backup can run again (item 22).

**Event Subscriptions is enabled — do not send anyone to check it.** Slack's email said
they had turned dispatch off, but events have arrived since on both nights measured
(exec 8953, 16 Sep 07:00 PHT, replied in 19s). Nothing arrives with dispatch off, so it
is on. Either Slack re-enabled it once requests started succeeding, or the wording was
loose. Worth one glance only if the bot is silent for a full day and the Cloudflare side
is known good.

**22. Closed 29 Sep 2026: the nightly backup Action was deleted** (Tara's call); backups are
`./scripts/backup-live`, run by hand after imports. History below.

**The nightly backup is disabled, and `workflows/live/` is stale.** Disabled
manually on 2026-09-16 (`gh workflow disable nightly-backup.yml`) because every run
since 14 September failed on a Cloudflare Managed Challenge — the runner is a
datacenter IP and cannot solve one.

**Refreshed by hand on 2026-09-17** — `./scripts/backup-live` run from a Mac works
fine, because a residential IP is not challenged. That is the stopgap while the
GitHub job is off: run it locally and commit, rather than letting the snapshot age.

This is the rollback artifact, so while the job is off the repo is the only copy of
what n8n runs, and it is only as current as the last hand run. Re-enable with:

```bash
gh workflow enable nightly-backup.yml
```

Do that as soon as the Cloudflare rule in item 21 is fixed — a WAF skip on `/webhook/*`
plus API access for the runner, or an allowlist for GitHub's ranges. Until then, either
run `./scripts/backup-live` from the VM (not challenged there) or take a manual snapshot
before any risky change. See `docs/outages/OUTAGES.md` for the captured challenge response.

**42. Envoy studio tablets need read + write with Jessie before launch.** Moved to pre-launch by Howard on
2026-09-25; Tel's design had it post-launch ([`docs/design/envoy-calendar.md`](docs/design/envoy-calendar.md)).
People will book on the door tablets (Envoy Rooms) as well as through Jessie, so both must see each other.
- **Write (Jessie → tablets): works, except Studio E.** Jessie invites the room's resource calendar on
  every booking, which is the surface Envoy reads (validated live 2026-09-23 with a Studio 7 booking).
  Studio E is broken by item 43.
- **Read (tablets → Jessie): not built.** A tablet booking lands on the room's resource calendar only,
  never on KDC Bookings, which is all Jessie reads, so she can't see it and could double-book over it.
  Tel's recommendation is the **mirror** ([`docs/design/envoy-mirror-build.md`](docs/design/envoy-mirror-build.md)):
  one scheduled workflow (~2 min) copying Envoy bookings onto KDC Bookings, where every guard already looks.
  **v2 built 2026-09-26** (`workflows/envoy-mirror-v2.json`): Google calls moved to HTTP Request nodes with
  the existing credential, and it fails closed (a failed room read deletes nothing, a failed KDC read writes
  nothing). Offline-tested (`./scripts/test-mirror`), **never imported**. Import steps are in the design doc.
  v1 is superseded; don't import it.
  **2026-09-26:** imported through the browser by Tel (not yet published). Reads all 27 room calendars; a
  tablet test booking was copied to KDC Bookings correctly. The file was then revised: successful runs not
  saved (database-fill risk at 720 runs a day), copies take the tablet booking's full room-name location
  (Move Booking compares locations exactly and would not have seen a bare "Studio 7"), and failures turn the
  run red. **Revised file re-imported 16:35:** both test copies updated to the full room-name location
  (confirmed on KDC Bookings), and a tablet edit (end time shortened) was followed. Jessie can't be asked
  about a tablet booking before launch: with the QA year shift "today" is 2027 to her (she called Studio 7
  free) and an explicit 2026 date is refused as past. Instead her live Room Availability and Move Booking code
  was run against the real copy: BUSY and ROOM_OCCUPIED (the old bare "Studio 7" copy let the move through).
  **Left: release a tablet booking → `deletes: 1`, then publish.** Known edge case, not
  fixed: Move Booking's exact-location check still won't see a copy when the booking being moved is a
  two-room booth pairing (its location lists both rooms). Its one weakness is the poll gap (a tablet booking is
  invisible to Jessie for up to one interval). The heavier read-side change
  ([`docs/design/envoy-jessie-readside-build.md`](docs/design/envoy-jessie-readside-build.md)) closes that gap
  but rewrites three hot-path workflows; hold it unless the gap bites.
- **Order:** item 43 first, then import and test the mirror on year-shifted test bookings, then confirm
  both directions live (a Jessie booking appears on the tablet; a tablet booking blocks Jessie).
- **What each mirrored copy needs: nothing Jessie-specific (reviewed with Howard 2026-09-25).** The
  scaffold writes the title `<Room> - <tablet title>`, location `<Room>`, the times, a description ("Created
  by Envoy (mirrored). Manage this booking in Envoy.") and a private `envoyMirrorSource` marker for
  update/delete reconcile. That's enough for availability, conflicts and lookups: rooms are found by
  location and the title's first segment. No `ref:`/`SType:` is deliberate. Jessie mustn't cancel or move a
  copy (the mirror would recreate it next run; manage it on the tablet), and an emergency same-day booking
  should never be preemptible. **Keep:** the copy must **not** invite the room resource, or the tablet shows
  a duplicate and the room declines it.
- **Polish, not needed for launch:** (a) when asked to cancel or move a mirrored booking, reply "That was
  booked on the studio tablet. Cancel it there." instead of the generic no-reference refusal (detect
  `envoyMirror` / "Created by Envoy (mirrored)" in Cancel and Move); (b) if Envoy records who booked, copy
  their name onto the mirror, so Jessie can answer "who has Studio 7?" for same-day coordination.

**43. Studio E points at a dead calendar id.** Found by Tel 2026-09-23
([`docs/design/studio-e-id-fix.md`](docs/design/studio-e-id-fix.md)); still live on 2026-09-25 (Book Session's
room map has `c_18807te03d2sqh0lmtal9sbb04gao`, which returns not found; the real Studio E resource is
`c_1888r4bbc2lhqgndmprism70nft64`). Effects: a Jessie booking of Studio E invites the dead resource, so it
never reaches the real room calendar or its tablet; and Studio E events are never matched to the room, so
availability can call Studio E free when it isn't. The old id is in **five** live workflows (checked 2026-09-25): Book Session, Room Availability, Move
Booking, Find Booking and main. Each needs the new id (pull each first; count only the nodes, not n8n's
`activeVersion` copy, gotcha 8). A small, mechanical change, and step 1 of item 42. **2026-09-26: fix built, not applied.**
`./scripts/fix-studio-e` makes the swap in a fresh pull (nodes only). Dry-run on the 25 Sep backups: 6 places
(Book Session has two, `Check Conflicts` and `Create Event`), id the only change, `test-nodes` all pass. Main's
hit is a disabled, unconnected node, so main can wait for its next import. Commands in
[`docs/design/studio-e-id-fix.md`](docs/design/studio-e-id-fix.md). Also still open: IT to confirm the old id is
retired rather than hidden from one account.

---

### 68. Move Direct - the move at the yes, without the model

*Raised 30 Sep 2026 17:20, after the QASER series tests (main v198-v201).* Every move card is written by code now (Move
Booking v25, Guard Probe's series cards), and since v200 the yes moves exactly the card shown - but the yes still goes
through the model, which calls Move Booking itself. Three live failures today, all the model: it carded the wrong date
(v198), moved both dates on one yes (v198, v199), and at 17:18 called Move Booking twice in parallel for the same card
(v201) - two replacements for 9 Nov (the second one's room declined), the original deleted by the first call, and the
second reporting PARTIAL ("could not remove the original") for an original that was already gone.

**Build** (the Book Direct / Cancel Direct pattern, main only): Prepared Cancel (or a Prepared Move node beside it)
flags `_moveDirect` when Gate Context says the move is confirmed and Booked For's `approvedMove` is set -> a `Move
Direct?` IF -> `Move Direct` (Execute Workflow: Move Booking, once, with the card's title / date / new times / room,
confirmed) -> `Move Direct Reply` in code: 'Moved "TITLE" on DATE to TIME.' plus Booked For's `seriesNextCard` when
there is one; PARTIAL / REJECTED answered in plain words. The Turn Log path column gains "move direct". Sim: the
QASER run end to end, and a single booking's move. Then the 1 Oct end-to-end Slack run covers it.

## 🟠 Soon: details

**34. A1: Jessie sometimes leaves free rooms out when she lists them.** Found in the early-September QA
(about 30% of availability answers dropped a bookable room) and carried as the top build item through
18 Sep, then never marked fixed. `Room Availability` computes the free list deterministically, but the
model restates it and nothing checks the restatement: `Guard Probe` only refuses an offer that this turn's
check contradicts. **Next step:** a targeted re-test (ask "what's free tomorrow afternoon?" several times
and compare each answer with the tool's `free` list in the execution). If it still drops rooms, have Guard
Probe append the tool's list instead of trusting the prose.

**26. The agent can fabricate a preemption ("I've asked the current holder to move") without
calling Book Session.** Found 2026-09-22 in consent-engine live QA (main exec `10293`): a
Celebrity Recording request into an occupied Studio F made the agent call *Room Availability*,
see the room busy, and then reply "Studio F is held by INCUMBENT… I've asked the current holder
to move" — a claim of a side-effecting action (opening a consent request) that it never
performed. No Book Session, no Open Consent Request, no PENDING row, no incumbent DM. The
requester is told a consent request is pending when none exists. Guard Probe's claim-verifier
catches fabricated "Booked/Cancelled/Moved" but not fabricated preemption offers. Fix (our code,
not a wait): extend the claim-verifier so a "asked/requesting the holder to move / current holder"
reply is replaced unless an `Open Consent Request` tool call appears in this turn's
`intermediateSteps` with success. Same enforcement pattern as the existing claim check. Not
started.

**27. The agent sometimes double-calls Book Session, opening duplicate consent requests.**
Found 2026-09-22 (Book Session execs `10306`+`10307`, both `Return Offer` → Open execs
`10308`+`10309`): one confirmed Celebrity request produced two identical preemptions, DMing the
incumbent twice. No data corruption here only because both Opens generated the same timestamp
Request ID (same second) so the second write updated the first row rather than adding a second;
a sub-second-apart double-call would write two rows, and on resolution the second placement
would hit `ROOM_OCCUPIED`/`NOT_ELIGIBLE` (no double-book — the guard holds — but a spurious
"couldn't place" message). Fix options: make `Open Consent Request` idempotent (skip if a PENDING
row already exists for the same requester+room+window+incumbent), and/or make the incumbent DM
`executeOnce`. Not started; low risk given the double-book guard, but it spams the incumbent.
**Also observed 2026-09-22:** the stray second placement surfaced a contradictory "the booking did
not go through" **after** the requester had already been told "Done - Studio F is yours" — so this
isn't only incumbent spam, it can confuse the requester with a false failure. Bumps the priority.

**28. Booking over your OWN booking opens a self-consent instead of "you already have this."**
Raised by Howard 2026-09-22. The preempt branch (`decide.js`/`branch.js`) never checks whether the
incumbent's booker (`approver`, from the event `ref:`) is the same person as the requester. So when an
authorized user books a higher-priority session over their *own* existing booking, Jessie opens a
consent request and DMs *them* asking permission to move their own session — you consent to yourself.
It works (no double-book), but it's the wrong interaction: it should recognize the booking is yours and
either say "you already have <title> in <room> at <time> — want to move it?" or just fall through to the
normal `ROOM_OCCUPIED` refusal (which already names your own booking). Fix (small, our code): in Decide
Preempt, if `approver === requester` return `offer:false, reason:'SELF_BOOKING'` so it takes the normal
refusal path — never a self-consent. **Note this also means solo preemption testing is impossible once
the guard is in** (you can only ever book over your own bookings), which is fine: real preemption QA
needs a second person owning the incumbent booking. This is a genuine post-launch fix, not a test-only
artifact. Only reason it opens for Howard today is his HAIST Dev authority makes him an authorized
preempter; a Standard user booking over their own booking already just gets the plain "room's taken"
refusal (`NOT_AUTHORIZED` → no preempt). Not started.

**23. After a `ROOM_OCCUPIED` rejection, Jessie re-offers the identical doomed move.**
Found 2026-09-21 reviewing a live move (execs `9962`, `9971`): Move Booking returned
`REJECTED / ROOM_OCCUPIED` (Studio 1 taken by `NET-PUSO / JC` in the target window),
Jessie relayed it correctly — but on the next confirmation it re-presented the *same*
"Confirm to move" summary and hit the exact same wall, twice. The first rejection's own
guidance ("offer another time") was ignored because nothing carries the just-failed slot
across turns. Harmless (the original booking is never touched, `ROOM_OCCUPIED` holds every
time), but it wastes turns and reads as a loop.

This is our own behavior to fix, not a wait on another system — parked here so it isn't
lost. Same root as the CLAUDE.md "Not done" note that availability isn't remembered across
turns. Likely fix: after a `ROOM_OCCUPIED` (or availability) refusal, have Guard Probe /
the move summary refuse to re-present an unchanged room+window and instead force a
time/room change — deterministic, in the sub-workflow or Guard Probe, not the prompt. Not
started; low priority vs. launch items but a clear UX win. Related to the priority-preempt
consent work in `docs/design/booking-authority-phase2.md` (the "proper" answer to an
occupied higher-priority slot is to broker the incumbent's move, not just refuse).

**29. Music sessions that require an arranger don't capture one.** Found 2026-09-23 booking a Celebrity
Recording (Music) — the summary had `Engineer: Drey` and **no Arranger**, and Jessie never asked, even
though Airtable **Session Types → "Celebrity Recording" → `Engineer Role Required`** lists **Music Engineer,
Post Engineer, and Music Arranger**. The role data is injected via `Room Table` but this is a prompt-level
behavior (the "one principle"): the model dropped it. Fix (deterministic): for a session type whose
`Engineer Role Required` includes **Music Arranger**, Book Session should treat the arranger as a captured
role — surface an **Arranger** line in the summary and prompt for it (or refuse) when it's missing. Needs a
new arranger input + a guard, not just a prompt tweak. `Arranger` already exists as a role on the
`Advertising Projects` table. Not started; normal-booking pre-launch polish.

**30. Celebrity / "pair with a conference room" sessions don't recommend a holding room.** Found 2026-09-23:
a Celebrity Recording in Studio F was summarized with no suggestion of a holding room, though Airtable
**Session Types → "Celebrity Recording" → `Room Requirements`** = *"Large, pair with one or more conference
room as holding areas"* (and celeb-in-F/C is the classic case — Likha/Katha as holding). It's advisory (a
recommendation, not a hard requirement), so it fits **Guard Probe**: for a session type whose
`Room Requirements` says "pair with … conference room", append a *"consider adding Likha/Katha as a holding
room"* line to the summary deterministically, rather than relying on the prompt. Not started; pairs
naturally with #29 (both read the same `Session Types` data).

**35. The timestamp junk-guard isn't in Move Booking or Expand Series yet.** QA on 2026-09-24 caught the
model gluing visible junk onto timestamps (`…+08:00ភាsa`). `isoOnly()` now strips it in Room Availability
(v8) and Book Session (v44+), but Move Booking and Expand Series also take model-supplied times and would
still reject such a value. Not seen there yet. A small, contained change in two sub-workflows (CLAUDE.md
gotcha 16).

**55. Two cancels in one message show only one card.** Found in live QA 29 Sep (exec 16739): "qamove - november 17 /
qatime - nov 16". The model called Prepare Cancel twice and both came back PREPARED, but only QATIME's card reached
Slack, and the "yes" cancelled QATIME only. QAMOVE needed a second request. Nothing was cancelled wrongly: Cancel
Direct acts on the card that was shown. Either show every prepared card with one confirmation for all of them, or
prepare only the first and say the next will follow.

**56. A cancel with no date guesses the date from the conversation.** Live QA 29 Sep: "cancel QANEW" (exec 16715)
was looked up on 21 Nov, the date of a booking just cancelled, when the one left was on 18 Nov. "cancel qamove from
november and qatime as well" (exec 16735) was looked up on 18 Nov only. Both times Jessie said she found nothing and
asked for the date, so it cost a turn, not a wrong cancel. A title with no date could be searched across the
requester's upcoming bookings instead.

**57. A late Slack retry after a re-send is handled twice.** 29 Sep 15:41 PHT: a message's first delivery never reached
n8n, the requester re-sent it 32 s later, and Slack's retry of the original then arrived (61 s late). Both ran, so two
identical summaries went out. Harmless here (a summary, not a booking: every booking still needs its own yes), but
confusing. Each copy has its own Slack message id, so dedupe on the id does not catch it; skipping a message whose text
is identical to one the same person sent within about 2 minutes would. See `docs/outages/OUTAGES.md` (29 Sep, 15:41).

**58. Lowercase initials, and a bare answer to "Who is the arranger?".** Live QA 29 Sep 15:45 PHT (execs 16886-16897):
asked for the arranger, the requester answered "bpv", then "bp" (BP Valenzuela). "bpv" is not on record (her Initials
are "BP " with a trailing space, and BPV is not in Info), so that refusal was right. But the first "bp" got '"bp" is
not on the Hit Productions staff list' with no tool call at all - the model copied the previous refusal - and only the
second "bp" went through. Booked For only read initials typed in capitals and only after a role word. **Built:** main
v188 reads initials in any case, reads a bare answer to Jessie's "Who is the arranger / engineer?", and Guard Probe
replaces a staff-list refusal nothing backed. **Airtable (Tel, asked 29 Sep):** BP Valenzuela's Initials to BPV (what she
uses); keep "BP" in her Info "Goes by" so "bp" still resolves.

**59. Series summaries and events (live Slack test 29 Sep 18:16 PHT, execs 17135-17138).** "Book Studio 8 every Tuesday
from November 2 to November 16 ..." booked all three correctly, but the summary (model-written; only the dates list is
rebuilt in code) had " Time: 10:00 AM – 12:00 PM" - a leading space, no bold label - on every detail line and no Booking
Type line, and the three events' descriptions have no "Type: External" where single bookings do: Book Series does not
pass the booking type on to its per-date Book Session call (CLAUDE.md gotcha 21). Cosmetic in the summary; the missing
Type matters only to anything reading the event description.

**60. Two cancels in one message: the model sometimes prepares only the first** (live 29 Sep 18:22 PHT, exec 17201).
"cancel QAS3 on November 24 and LIKHA - BD on November 25" -> Find Booking and Prepare Cancel for QAS3 only; the card had no
"Next:" line, so the Likha booking had to be asked for again. The queue (main v187) shows only cards the model prepared;
"cancel QASERIES on November 2, November 9 and November 16" (three dates, one title) prepared all three and chained.
Nothing is cancelled wrongly - one booking is simply left for a second request.

**37. Consent paths that have never run live.** (a) A **priority (PREEMPT) request timing out**: the Sweep
marks it `EXPIRED` and nothing moves. Unit-tested and wired, never exercised end to end. It can run now with
the manual-deadline trick (edit a PENDING row's `Deadline` to the past, wait for the ~10-minute Sweep).
(b) **Same-day and next-day M-booth windows** (3h / 10:00 on the booking day, live since
open-consent-request v10) can only occur at launch, because QA's year-shifted dates are always 2+ days out.
`./scripts/test-consent` covers them with a fixed clock; watch the first real same-day request after launch.

**38. 2027 test events to clear off the calendar** (the Calendar connector is read-only, so this is
manual). From consent and M-booth testing: M1 on 25, 26 and 28 Sep 2027 and M4 on 27 Sep 2027;
`BROWSE / Jem Lim / Drey x Brian Cua` (Studio F, 30 Sep 2027, 10am–1pm, booked before the initials guard was
fixed); the M3 holds from the 18 Sep recurring tests; and `GUARDCHK` (item 16). All year-shifted, so they
collide with nothing real, but they clutter lookups and QA. Check and clear before launch.

**16. A seeded QA event is still on the calendar.** `GUARDCHK / Bea Jose / HL`,
Studio 6, Friday 2027-09-10 10:00–11:00, carrying a fake booker ref (`UFAKE99999`).
Created to prove `NOT_YOURS` — the refusal to cancel someone else's booking — and
left in place. On a 2027 date so it cannot collide with anything real. Delete it
through Jessie or Google Calendar once it is no longer needed for that test.

**44. Jessie says "Booked" even when the room turns the booking down seconds later.** Found 2026-09-25
while reviewing the Envoy flow. Book Session's `Verify` node looks for a room that `declined` in the Create
Event *response*, but room resources answer the invitation a few seconds after the event is created (the
node's own comment says `responseStatus` is always `needsAction` there), so the check effectively never
fires. When the room is already held by something Jessie can't see on KDC Bookings (a tablet booking inside
the mirror's poll gap, a standing hold, anything booked directly on the room), she replies "Booked", the room
declines moments later, and the event sits on KDC Bookings with the room crossed out. This happened on
2026-09-23 with the M1 test (Rico's hold). **Fix:** after creating the event, wait a few seconds and re-read
its attendees; if the room declined, delete the new event and tell the requester the room is taken. It
matters more once tablets are a booking source (item 42).

**45. Retest the trimmed prompt (main v157) before the SOP starts on 29 Sep. RESOLVED 2026-09-28** — retested by
the eval twin, 27–28 Sep (900+ real-Gemini conversations; see [`docs/eval/eval-report-2026-09-27.md`](docs/eval/eval-report-2026-09-27.md)); the
prompt-trim checklist is scenarios TC-1..10, all passing on v165. The "Dhang" example leak it found is removed. *v157 is LIVE — pushed
2026-09-26 ~07:05 UTC; first real turn (exec 12158) replied normally. The retest is still owed.*
**`reapply-main-fixes --check` now reports "v152 on-behalf prompt guidance MISSING" — a false alarm.** The
guidance is present (`booked_for`, "Booked by: <you> (for <them>)", not the client, never in the title), just
reworded; the check looks for the exact old phrase " Booking on behalf of a colleague:". Don't re-apply it —
update the check to the new wording instead. *(Done 2026-09-26: the check accepts either wording; `--check` is clean again.)* Raised 2026-09-26. The
system prompt is cut from 47,084 to 29,223 characters (38%) — duplication, incident anecdotes, and long
explanations of rules the sub-workflows already enforce. The QA round-2 failures traced to the model, not
the workflows, and a smaller prompt gives a small model less to drop. Tara is pushing v157; **Howard
retests** using the conversation list in [`docs/prompt-trim-proposal.md`](docs/prompt-trim-proposal.md), and
checks the seven decisions listed there, which go live with it (e.g. only the newer `booked_for` "Booked
by" rule survives; a stale Studio 7/8 fact and a self-contradicting duration clause are removed). Push,
check and rollback commands are at the top of that file. `test-nodes` passing proves nothing about the
prompt — only a conversation pass does.

**46. Speed: cache the reference tables (main v158) — FAILED LIVE, ROLLED BACK. Do not push v158.**
*2026-09-26: pushed 07:4x UTC; the first message (exec 12218) failed in **Ref Store**, which ran 60,026 ms and
died with "Unknown error" — the task-runner timeout, same signature as gotcha 11. Rolled back to v157 at
07:49:54 UTC. Only Tara's test message was hit (no reply; its 👀 was never cleared). Ref Cache, which only
*reads* static data, took 50 ms; the hang is in *writing* the cache. Leading suspect: assigning a large
nested object to `$getWorkflowStaticData` from the task runner — Gate Context only ever writes small
strings. The offline simulation passed 17/17 and could not catch this: it is runtime behaviour. Next step:
prove a fix (e.g. store the cache as one JSON string) on a throwaway webhook workflow before Jessie.*

*Isolation tests, same day, on a throwaway webhook workflow `ZZ scratch - static data test` (`Sb59OfsUnVmBsjNl`,
now deactivated). All ran in under 0.5 s unless noted, none hung: writing a 40 KB nested object to static
data; writing it as a JSON string; storing records read from another node via `$('Emit').all()` raw, as a
string, and deep-copied; looking the node up through a variable (`$(name)`, as Ref Store did); the same with
an idle AI agent + tool node present; and finally **v158's exact Fetch Rooms / Fetch Session Types / Fetch
Bookers + exact Ref Store code** against live Airtable — 7 s, `cached: true`. So the hang happens only inside
Jessie's workflow and has not been reproduced. The one code difference from all working Jessie nodes: Ref
Store is the only node, in v157 or v158, that looks a node up through a variable instead of a literal name.
The n8n container log for 07:45:01–07:46:10 UTC (task runner) should name the real cause.*
Raised 2026-09-26. Every
message read Rooms & Studios, Session Types and Bookers from Airtable (~1.1s each, one after another), then
searched Bookers again for the sender (Get Booker, 1.2s typical, 4.8s worst). Median over 25 real turns: ~6s
of reads before Gemini starts; one turn today spent 9.4s on All Rooms alone. v158:

- **Ref Cache** checks for a copy of the three tables under 10 minutes old; **Cache Fresh?** skips the
  Airtable reads when there is one. On a miss the reads run as before (renamed **Fetch Rooms / Fetch Session
  Types / Fetch Bookers**) and **Ref Store** saves them — only a complete read, so a failed read never
  replaces a good cache.
- Code nodes now carry the old names **All Rooms, All Session Types, All Bookers** and emit the same
  `{id, createdTime, fields}` items, so Room Table, Booked For, `test-nodes` mocks and `reapply-main-fixes`
  are unchanged.
- **Get Booker** is now a Code node reading the sender from All Bookers instead of a second search — same
  name, same output (one empty item when the sender isn't in Bookers), so its ~20 references are untouched.
- Staff **Email is left out of the cache** (nothing reads it). `scripts/n8n pull` and `scripts/backup-live`
  strip `staticData.global.refCache` so the cache never lands in git.

Expected: ~4.5s off a typical turn (~15s → ~10s), and far fewer spikes. **Trade-off:** an Airtable edit (new
room, renamed session type, new staff member) reaches Jessie up to 10 minutes late. **Known small risk:**
n8n saves static data whole at the end of an execution, so a cache refresh that overlaps another user's
turn can drop that turn's `epoch_*` memory write (or vice versa) — the same last-writer-wins race Gate
Context's epochs already have, now slightly more frequent (once per 10 minutes).

Verified offline against the real data from exec 12158: cold start, warm cache, expiry, a failed Airtable
read, an unknown sender, and Booked For producing byte-identical output on the cached path — 17/17. Built
from a fresh pull of live v157; 209 checks + 28 scenarios pass. **To ship:** `./scripts/n8n-write put
uVVYVB2M7kxpLleI workflows/project-jessie-v158.json`, then `./scripts/health` after two messages (the first
refreshes the cache, the second should show no Fetch nodes). Rollback: push v157.


**47. Date guard LIVE (main v159 + Book Session v47), 2026-09-26 08:30 UTC.** Fixes QA round 2's wrong-date
booking (Camille: "next Thursday" resolved to 30 Sep and carried every turn; the model checked and booked 7 Oct).
Book Session now refuses **DATE_MISMATCH** when a booking's date (in Manila) is not one of Gate Context's
`datesUnderDiscussion` — every date the requester named in this message, else the one carried from earlier in
this conversation today. The model never supplies it (`expected_date` is wired from Gate Context, like
`confirmed`). Empty = no guard; series occurrences exempt; PAST_DATE still fires first.
To make that safe, Gate Context now also: resolves month-day dates with no year ("oct 5", "5 October",
"October 7th") using the prompt's year rule — they were not resolved at all before, so a requester changing the
date that way left the old one carried; lets a written date win over a bare weekday ("Friday Oct 1" = 1 Oct);
and **drops the carried date** when a message names one it cannot read ("the 30th", "next week").
**Known cost:** if Jessie offers another day and the requester only says "ok book that", the booking is refused
once and she asks them to confirm the date — an extra turn, never a wrong booking. Tara chose enforcing over a
watch-only trial. Verified: `scripts/sim-date-guard.js` 20/20 (Camille's replay, date changes, unreadable dates,
UTC timestamps, all-day, series, past date), `test-gate` 28/28, `test-nodes` 209/209. **Watch for
DATE_MISMATCH refusals in QA** — each one is either a caught error or a false refusal worth reporting.

**48. "Next week" is worked out by the model, and it got it wrong. RESOLVED — main v160 LIVE 2026-09-26 11:13 UTC.** Found 2026-09-26 (exec 12258). Asked
"show my bookings next week" on Sunday 26 Sep 2027 (Jessie's calendar), she answered for **Oct 4–11** — next week
is **Sep 27 – Oct 3** (weeks start Monday, Tara's rule). Same class as the QA round-2 date bug: Gate Context
resolves weekdays, today/tomorrow and written dates, but not week or month phrases, so the model computes them.
**Fix:** have Gate Context resolve "this week", "next week" (and "this/next weekend", "next month") into an
explicit Monday–Sunday range in `dateNotice`, like it does for "next Thursday". Note the v159 date guard currently
*drops* the carried date on those phrases (they're unreadable to it); once resolved, the range could feed the guard
too. Also from the same session: the reply range was 8 days (Oct 4–11), not 7.
*Fixed in v160: Gate Context resolves "this/next week", "(this/next) weekend" and "this/next month" into an exact
range in `dateNotice` (weeks start Monday); every day in it counts for the date guard; a range is never carried to
the next turn. Re-asked live (exec 12283): "No bookings found for you in that period (September 27 – October 3,
2027)" — correct. `sim-date-guard.js` 26/26, test-gate 28/28, test-nodes 209/209.*

**49. Localization title initials made up from the engineer's name — FIXED, Book Session v48 LIVE 2026-09-26 11:19 UTC.**
Howard, 26 Sep 15:21–15:26 PHT (execs 12198–12213, on v157): staff lookup returned Jek Panganiban, **Initials FP**; the
first summary was right (`NET-KUBA / FP`), but when he changed the length the model rebuilt it as `NET-KUBA / JP` —
initials invented from the name — and that was booked (2027 test event `tgifi2oci5nn0mp3dokqpi1p3s`). v45 already
rewrites the title's initials from the engineer's Bookers record, but only for three-segment titles; Localization's
two-segment `Project Code / Initials` was skipped. v48 applies the same correction when the session type is
Localization or QC. `scripts/sim-title-initials.js` 6/6 (v47 reproduces the bug); test-nodes 209/209.
The project code in the Localization client slot (`Client: NET-KUBA`) is intended — the department works by project code (Tara, 2026-09-26). Not a bug.
**50. Clients are optional; new clients go to a review sheet; client room preferences are dropped.** Decided
2026-09-28 (decided in discussion). **LIVE: main v161 + Book Session v49, imported 2026-09-28 10:58 PHT** (test-nodes --live 221/221 + 28, verify-ids clean). `New Clients` tab created by Howard, headers checked.
- *Prompt (v161):* still always ask for a client, but a booking goes ahead without one — title `PROJECT /
  initials`, summary `Client: None`. A client not in Clients is a new client for every department (Advertising
  and Localization included): booked as typed, one line saying it will be flagged for review, never blocked. The
  "lead with the client's preferred room" rule and its "Studio 8, Dhang's usual room" example are gone (the eval
  caught the model copying the example into real replies, and the field reached it as record ids).
- *Book Session (v49):* `MISSING_CLIENT` no longer refuses a missing client (it still refuses the booked-for
  colleague as the client); `TITLE_INITIALS` and the staff resolver's initials rewrite cover the two-segment
  `PROJECT / initials` title. After a CREATED booking, `New Client?` → `New Client Row` → `Log New Client` writes
  the client to the **`New Clients`** tab of the Jessie Log spreadsheet (`appendOrUpdate` on `Client`, one row per
  client, Status `For Review`) — Tel reviews it and adds the client to Airtable, since only Tel can write Airtable.
  The write never fails a booking.
- *Airtable, done 2026-09-28:* Tel deleted every hidden Clients field (the three preferred-room fields, Typical Session
  Length, Technical Requirements, Min Simultaneous Rooms, Tends to Overrun, the Advertising / Localization Projects links,
  Rooms & Studios). Clients is now Name, Importance, Notes, Booker Type, Client Type; from 03:35 UTC live Clients lookups
  return only those (28 lookups, no errors). The deleted links' partner fields in Rooms & Studios, Localization Projects and
  Advertising Projects became plain text columns; Jessie reads none of them.
- *Needs (done):* **Howard** — add a tab named exactly `New Clients` to the Jessie Log spreadsheet with this header row:
  `Client | Status | Booked by | Project | Session Type | Department | Booking Date | Room(s) | Calendar Title |
  Event ID | Added`. Until it exists the write fails silently and the booking still goes through. **Tel** — delete
  `Preferred Rooms`, `Preferred Room Name` and `Preferred Room Names` from Clients (their inverse fields in Rooms &
  Studios, `Booking Profiles` and `Booking Profiles copy`, go with them; nothing in Jessie reads either). Nothing in
  the workflows reads the three fields and the Clients tool returns whatever exists, so the deletion cannot break a
  lookup. Re-check the Clients schema afterwards.
- Tests: `test-nodes` 221/221 + 28 gate scenarios (the old files fail exactly the four new checks); eval with
  `./scripts/eval-run --main workflows/project-jessie-v161.json --only NC,CLI,FOR,ASK,ENG-1,ENG-2,ENG-8,QA-M3`.

**51. A padded timestamp makes the calendar query fail, and the failure reads as "every room free".** Found by
the hallucination eval, 2026-09-27 (`docs/eval/eval-report-2026-09-27.md`, finding 1; gotcha 18). The model glues
junk onto a timestamp (`…+08:00hq`, `…p`, `…Cllr`, U+FE0F, Khmer letters). *Room Availability* sends it raw to
Google, gets a 400, carries on (`continueRegularOutput`), and `Compute Availability` reads no events as all free —
`isoOnly()` runs after the query. 79 of 199 checks in the eval, 4 of 27 live since 24 Sep; Jessie offered a booked
Studio F 7 times in 10. *Book Session*'s `Get Events In Window` has the same shape: a padded start is NaN, so it
queries now → now+24 h and `Check Conflicts` compares against the wrong day; `Create Event` then gets the raw
value (fails, or books over a session — unverified). 0 of 14 live write calls were padded. *Move Booking*'s `Get
New Window` follows the pattern (see also 35). **Fix:** clean every model-supplied timestamp before the query, and
fail closed on a calendar error ("couldn't check" / refuse). Small, no speed cost; **Done 2026-09-28:** fixed in Room Availability v9, Book Session v50, Move v20, Cancel v16, Find v4, Expand
Series v2, Book Series v3 and main's List Events (`./scripts/test-dates`); live eval after the 03:33 UTC import: 64 of 140
availability checks had padded times and all 64 returned the real busy rooms — none said every room was free.

**53. Clients table data quality.** Found 2026-09-28 while picking eval cases (read-only listing of all 106 rows).
*Duplicates* (two records each): Ino Magno, Allan Sy, Aldrin Galang, Migs Dela Peña, Marlyn Montano, Brian Cua, Cha Agcaoili
(one of them stored as " Cha Agcaoili"). *Stray spaces*: " Cha Agcaoili", " Denise Galoyo", "Arnold Buena ". *Rows that are not
clients*: "Business Development", "Event Lobby", "Direct Clients (Post)". Harmless to bookings — an exact match still resolves
and a duplicate just makes Jessie pick the first — but a duplicate with different Client Types could flip External/Personal,
and the non-client rows can match a "for Business Development" request. Fix in Airtable (Tel): merge the duplicates, trim the
names, and move or delete the non-client rows.

**52. M2 and M6 are not marked bookable.** Found 2026-09-28 from the eval (QA A2: "List all rooms" twice named
M2 and M6, which the scorer took as invented). Both rows exist in Rooms & Studios (Room Type `M Booth`), but their
`Active / Bookable` checkbox is unticked, and `All Rooms` in main reads only `{Active / Bookable}` rooms — so Room
Table never lists them and Room Availability never reports them. (An earlier note here said they were missing from
the table; they are not — Howard, 2026-09-28.) If they should be bookable, tick the box; if they are deliberately
held (the calendar has standing "M2 - Peemo" / "M6 - Marketing" events), nothing to do. **Resolved 2026-09-28:** Tel ticked
both; from 03:35:31 UTC `All Rooms` returns 27 rooms and Room Table lists M2 and M6.

---

### 69. Short booking summary

*Asked 30 Sep 2026 for a presentation at the end of the week; scheduled Fri 2 Oct morning, after the functional fixes
(68, 44) and the 1 Oct Slack run, and before the human QA round so it is tested in its final form.* Wanted:

```
DIGICON / Vic Icasas / TL
Date: Thursday, September 30, 2027
Time: 5:00 PM – 7:00 PM
Room: Studio 8
```

Keep every check and every detail gathered (client, session type, engineer, arranger, department, booking type, booked
by) - only the message is shorter. **Why it is not just deleting lines:** at the yes, Prepared Booking reads Jessie's
newest message back, verifies the `_check_` code and Book Session books *those* lines; hidden lines would be lost.
**Build:** Render Summary also writes the full field set to the existing reference-cache data table under
`cache_key = prep-<check code>` (no new table to create); the message shows the title, Date, Time and Room, the check
code (it can be made smaller) and the confirmation line; Prepared Booking looks the fields up by the code at the yes
and books all of them. Notes that need an answer stay (the room picked, the proposed time, the length heads-up, the
self-engineer note). A lookup that fails refuses and re-prepares - it never books with missing fields. Old rows are
pruned by the daily 04:00 job.
**Decided 30 Sep: hide them always.** The engineer is already in the title's initials; the session type and booking
type are for the system (and the calendar event keeps all of them), not for the booker. Also: the whole exchange
should read like a short conversation, not terms and conditions - every question and note in as few words as it
takes (Tara: "LESS WORDS better"). Needed working in Slack by the end of the week for the DIGICON video demo.


**Built 1 Oct (Book Session v73 + main v203).** Prepared rows (`prep-<fingerprint>`) accumulate in the reference-cache
table - add them to the daily 04:00 prune (older than a day) after the demo. Import order: main v203 first (it still
books summaries with a printed code), then Book Session v73 - the other way round, a yes to a short card would find
nothing stored to read.

### 70. Booking type: Advertising, Entertainment, Internal, Personal

*Decided 30 Sep 2026 (Howard with Tara), for the end-of-week demo.* External / Personal becomes four categories. The
question "Is this booking External (Hit Productions work) or Personal (their own project)?" read as clunky and
over-explained; the type should be worked out wherever it can be, and asked in a few words only when it cannot.

- **Personal:** the client is a Hit employee (in Bookers - e.g. the arrangers listed as clients), or the requester says
  it is their own project.
- **Advertising / Entertainment:** from the client's record; a new client who is not staff is never Personal or
  Internal, so the only question left is **"Is this an advertising or entertainment project?"**
- **Internal:** Hit's own work with no outside client (decided 30 Sep).
- **The rule, in order (decided 30 Sep):** (1) what the requester said ("personal", "my own" / "Hit project",
  "internal" / "TVC", "ad", "commercial" / "dubbing", "series"); (2) the client's record wins - department alone is not
  enough, a Hit convention VO recording can be Internal; several types on the record -> one short question with those;
  (3) removed 1 Oct (a client who is staff is not always Personal); (4) no client -> "Is this a Hit project or your own?"; (5) a new client
  who is not staff -> the department's default (Audio Post, Music -> Advertising; Localization -> Entertainment), else
  "Advertising or entertainment?". Open: whether (5) should ask instead of defaulting, since the short summary no longer
  shows the booking type.
- **Tel, by Thu 1 Oct:** Clients `Client Type` -> Advertising / Entertainment / Internal / Personal, every client
  recoded (in-house arrangers Personal, Hit's own projects Internal). A client still on External after that asks (5).
- **Touches:** Book Session (Check Conflicts' booking-type step, NEED_BOOKING_TYPE wording, Render Summary, the
  calendar `Type:` segment, New Clients sheet), main (Booked For's words, the prompt's booking-type lines, Guard
  Probe's summary line), Book Series (passes the type), the Log sheet.

## 🟢 Additive: details

**36. A booth holder can't book their own held booth directly.** When the requester *is* the standing
hold's owner, Book Session's M-booth logic returns `book_as_holder`, but nothing handles it, so it falls
through to the normal `ROOM_OCCUPIED` refusal. Additive: the holder already has the booth, and can cancel
their hold instance or pick another booth.

**1. `Room Type` marks nine rooms as `5.1 Mixing`. Two of them record in stereo only.**

Read out of Rooms & Studios directly:

```
                 Room Type has 5.1   Recording Format      Equipment says
Studio 3,4,5,6   yes                 5.1, Stereo
Studio C         yes                 Stereo, 5.1, Atmos
Studio 7         yes                 Stereo                "stereo only"
Studio 8         yes                 Stereo with Sub       "stereo only"
Studio 1         yes                 Stereo                "5.1 capable"
```

Jessie answers format questions from `Recording Format` now, so she says Studios
3, 4, 5, 6 and C. `Room Type` is still misleading for anyone reading the table.
Either correct it for 7 and 8, or rename it so it reads as a category rather
than a capability.

Confirmed working live on 2026-08-30: asked "which rooms are 5.1?" the tool
queried `recording_format` and returned exactly those five. Asked to book Studio
7 for a 5.1 mix, she refused — "Studio 7 can only record in stereo". So the
workaround holds; the underlying data is still wrong for a human reader.

**Update 2026-09-21 (verified live):** Resolved. Studios 7 and 8 no longer carry `5.1 Mixing` in
`Room Type`; no `5.1 Mixing` room has a stereo-only `Recording Format` anymore.

**2. Studio 1 contradicts itself.** `Equipment` says "5.1 capable",
`Recording Format` says `Stereo`. Jessie reports it as stereo. If that is wrong,
it is an Airtable edit — nothing in the workflow needs to change.

**Update 2026-09-21 (verified live):** Resolved. Studio 1 is Stereo throughout — `Recording Format`
Stereo, no `5.1 Mixing` in Room Type, Equipment no longer claims 5.1.

**3. Studio E — booth or not?** `Room Type` includes `Recording Booth`, but the
`Vocal Booth` flag is not set. The flag covers Studio A, B and D only, and that
is what Jessie answers from, so E is excluded.

**Update 2026-09-21 (verified live):** Studio E still has `Recording Booth` in Room Type but no
`Vocal Booth` flag (flag = A/B/D only). It's a video-post room, so exclusion is likely right —
decide if the `Recording Booth` tag belongs. Low priority; no behavior impact.

**4. `Studio 2 ` has a trailing space in `Room Name`.** Any exact-match query for
"Studio 2" fails. It is only reachable by partial match.

**Update 2026-09-21 (verified live):** `Room Name` now reads `Studio 2` with no trailing space —
appears resolved (verify by eye, the character is invisible).

**7. Four session types list the same rooms as both Priority and Last Resort.**

```
Event         both lists: Lobby, Katha, Likha, Salin   (identical)
VO Recording  both lists: Studio 7, 8, F, C            (identical)
Meeting       both lists: Salin, Katha
QC            both lists: Studio 5
```

Where the two lists are identical, "last resort" means nothing, and Jessie could
truthfully describe a room as both the usual choice and the fallback — she called
Studio 7 "a last-resort choice for VO Recording" when VO can be recorded
anywhere. The wording no longer reaches requesters, but the ranking still drives
which room she offers first and which the guards allow.

Decide per session type whether the second list should be empty, or a genuinely
different set of rooms.

**Update 2026-09-21 (verified live):** Resolved. Tel's ranking changes gave every type a distinct
Priority vs Last Resort (VO, Music Vocal Recording, Music Mixing, Celebrity Recording now have
Studios 7/8 or 4/5/6 as genuine fallbacks; Event/Meeting/QC no longer duplicate).

**10. Bookings Jessie did not create can never be cancelled through her.** — **MOSTLY RESOLVED 2026-09-23:** every untagged event from 23 Sep to 31 Dec 2026 (39 edits) was backfilled with `ref:` / `Booked by:` / `Dept:` (see `docs/BACKFILL-CHECKLIST.md`). Still open for events added directly in Google Calendar *after* the backfill, and for 2027 onward: rerun the backfill per window. Original note:

`Cancel Booking` reads a `ref:` marker out of the event description to decide
whose booking it is. Events created before this build, or added directly in
Google Calendar since, carry no marker, so the guard refuses them with
`NO_REFERENCE` and tells the requester it has to be done by hand.

Confirmed live on 2026-08-30 against a pre-existing booking, and the refusal was
correct — with no marker there is no way to tell whose booking it is, and
guessing is worse than refusing.

The decision needed before launch: is "booked by hand, cancel it by hand" an
acceptable answer for the existing calendar? If not, the descriptions of
existing events need a `ref:` added, which is a bulk edit against the calendar
and needs someone to map each booking to a Slack user id first.

**11. Worth exploring an update — we don't know what the current version can do.**

Two things we wanted turned out not to be reachable from the installed version:

- the OpenAI Chat Model node always sends `frequency_penalty`, which Gemini's
  OpenAI-compatible endpoint rejects outright, so that node can't talk to Gemini
  at all here
- neither that node nor the Gemini node exposes a thinking or reasoning setting,
  and prompt caching isn't exposed either

Gemini itself accepts those parameters — tested directly against the API — so
the limits are on the n8n side. Whether a newer version lifts any of them is an
open question, not a promise: worth checking the changelogs for those two nodes
against what's installed before deciding whether an update is worth the restart.

**13. The first Code node in every execution costs about 3.5 seconds.**

n8n runs Code nodes in a separate task-runner process. The first one in an
execution waits for that process to be ready; later ones in the same execution
take about 0.07s. Measured across 14 consecutive turns on the live build:

```
message                       Gate Context   Room Table   Guard Probe
yes                                  3.50s        0.09s         0.05s
no                                   3.42s        0.07s         0.05s
book studio 8 next thursday          3.45s        0.07s         0.05s
cancel both of my studio 8...        3.71s        0.08s         0.06s
actually yes cancel it               0.08s        0.07s         0.04s
y                                    0.09s        0.07s         0.04s
```

Bimodal: either ~3.5s or ~0.07s, depending on whether the runner is still warm
from a recent execution. Ten of those fourteen turns paid it.

`Gate Context` is the first Code node and always will be — something has to be
first, so this cannot be fixed by reordering. It is paid on every message,
including ones that do nothing: a bare "hi" costs it.

**It is about 28% of a 12.5-second turn — the largest single piece of latency
left, and larger than everything else outside the model put together.**

**The runner shuts down after 12-13 seconds idle.** Measured across 29
executions: the longest gap that still found a warm runner was 12s, the shortest
that went cold was 13s. That is a sharp enough boundary to look like a
configured idle-shutdown timeout rather than chance.

That rules out the obvious workaround. Keeping it warm with a scheduled workflow
would mean firing a Code node every ten seconds forever - roughly 8,600
executions a day, filling the execution log and the database to save 3.5s a
turn. Not worth it.

*What to ask the server for, in order:*

1. **Raise or disable the runner's idle-shutdown timeout.** n8n's task-runner
   configuration has a setting of this shape, and the measured 12-13s window is
   consistent with a small default. Raising it keeps the process alive between
   messages. One environment variable, reversible, no workflow change. Check the
   installed version's task-runner settings for the exact name.
2. **Or run Code in the main process**, as n8n did before external task runners.
   Also an environment variable. It gives up the runner's process isolation,
   which matters less on an internal instance where we write all the code.
3. If neither is available on the installed version, that is a concrete argument
   for item 11.

Whichever is tried, it is measurable afterwards: re-run the same comparison of
`Gate Context` against `Room Table` in the execution data. First Code node ~3.5s
means it is still happening; ~0.07s means it is fixed.

*Measured 2026-08-30. An earlier note in this file withdrew this finding as a
mismeasurement — that withdrawal was itself the mistake, taken from a sample that
happened to catch warm runs.*

**18. The first outbound call of every turn pays a ~4s cold-connection tax — same root
as the outages.** Measured 2026-09-06 across many turns: `Get Booker` (the first
Airtable call) takes ~4.2s consistently, while `All Rooms` and `All Session Types`
— the *same* base and credentials, a few seconds later in the same turn — take
~1.1s. The Bookers table is ~14 rows, so it is not scan cost or the query; it is
DNS resolution + TLS handshake on the first call, which later calls reuse warm.
Spikes to 8–16s coincide with the host's known DNS flapping (`EAI_AGAIN`), the same
symptom behind the outages in item 15. So caching `Get Booker` would not help — the
tax just moves to whatever call is first. The fix is on the host: a DNS cache or
keep-alive so the first call per execution stops paying resolution cost. This and
item 13 (the Code-node cold start) are the two fixed per-turn costs, ~7.5s of a
16.5s median turn, and both are server-side, not workflow changes. Cross-links
[[15]] (the outages) and 13 (the task runner).

**39. The two staff-list reads added on 2026-09-25 cost about 1s each.** `All Bookers` runs in main (every
message; 58 rows, 1.1s measured live) and in Book Session (every booking). Correctness first. If turn time
matters later, read Bookers once per turn and pass it down (for example via `Room Table`'s `referenceData`),
or cache it. Related to 13 and 18.

**40. Leftover snapshot files from renames in `workflows/live/`.** `backup-live` never deletes (CLAUDE.md
gotcha 15), so a renamed workflow leaves its old snapshot behind: `finalize-consent__…`,
`open-consent-request__…` and `tmp-timesheet-credential-probe__…` (untracked), plus
`posty-airtable-typo-check__…` and `posty-monthly-digest__…` (tracked). Each shares its workflow id with a
current snapshot. Safe to delete; needs Howard's OK.

**41. `Booked For`'s notice quotes three words, not just the name.** It tells the model the requester
wrote "for Japs next Thursday", because the capture takes up to three words. Harmless (the name itself
resolves correctly), but `matched` should be trimmed to the words that actually matched.

---

### 67. Day-by-day availability: a clearer layout

*Parked 30 Sep 2026, after the PENDING 62 fix went live (Room Availability v12).* "What studios are free this week?"
now answers day by day, but each day is one long comma list - M booths, studios and vocal booths mixed together
(16:16 PHT: "Thursday, September 30: M2, M3, M5, M7, Studio 1, Studio 2, ... Studio M"). Wanted:

```
Thursday, September 30
Studios: Studio 1, Studio 2, ... Studio M
M booths: M2, M3, M5, M7
Vocal booths: Studio A, Studio B, Studio D

Friday, October 1
...
```

- A blank line after each day.
- Within a day, one line each for studios, M booths and vocal booths (vocal booths are the Airtable `Vocal Booth`
  flag; M booths are M1-M8; conference rooms only when the requester asked about rooms, not studios).
- Written by code, not the model: Room Availability builds the lines (`days[].groups`), and Guard Probe sends them as
  they are, as it does for other code-written replies - the model merges and reorders lists otherwise.
- **Decided 30 Sep:** a question with no time checks the whole day, even right after one that had a time ("what studios
  are free this week?" after "... from 2pm to 4pm" reused 2-4 PM). In code: the window comes from what this message says,
  not the previous one.

## ✅ Resolved

Kept for history: each says how it was found and how it was closed.

**5. ~~`Clients.Preferred Rooms` needs a companion field.~~ RESOLVED (marked 2026-09-25):** the Clients tool now returns `Preferred Room Names`, so Jessie can read preferred rooms (see CLAUDE.md *Not done*: proposing them is still best-effort, not deterministic). Original note:

The field is a link to Rooms & Studios, so the API returns record ids —
`reced8Jk7wG24KpdE` — not names. Jessie cannot read those. When she tried, she
reported one client's preferred rooms as three studios that were not the right
ones. She is no longer sent the field at all, which is why she asks which room
instead of proposing one.

*What to add:* a new **Lookup** field on the Clients table, `Preferred Room Names`:

    Field type:        Lookup
    Linked record:     Preferred Rooms
    Field to look up:  Room Name

Read-only and computed, so it cannot drift from the link.

*What not to do:* do not delete or convert `Preferred Rooms`. The link is where
the data lives and the lookup reads through it — remove the link and both fields
go.

*What it unlocks:* Jessie can propose a room again instead of always asking.
Until then, always-ask is correct and is what she does.

**Update 2026-09-21:** the `Preferred Room Names` lookup now exists and the Clients tool returns it
(verified: Dhang Santiago → Studio F, Studio 8); the prompt directs Jessie to lead with it. The data
unlock is done, but she does not yet *reliably* propose the preferred room (prompt-level behavior) —
reliable proposal would need deterministic enforcement. Tracked as a soft follow-up.

**6. ~~A client's Technical Requirements points at a field Jessie cannot read.~~ RESOLVED (marked 2026-09-25):** the reference now resolves: item 5's `Preferred Room Names` lookup landed, which is one of the two fixes proposed below. Original note:

Jem Lim's `Technical Requirements` reads:

    Long sessions. Prefers no separate vocal booth — room preference already
    noted in Preferred Room.

`Preferred Rooms` is withheld from Jessie because it returns record ids (item 5),
so that last clause dangles. Asked why she had picked a room, she completed it:
*"Jem Lim's client notes specifically mention a preference for rooms noted in
their profile"* — which reads as though the room was chosen to suit the client.
She cannot know that. The prompt tells her never to claim a room is a client's
preferred one, and the data invites her to anyway.

Fix either end: add the `Preferred Room Names` lookup from item 5 so the
reference resolves, or remove the clause from the Technical Requirements text.
Until then expect the claim to reappear — it is the data prompting it, not the
model inventing freely.

**8. ~~Does the bot have `reactions:write`?~~ RESOLVED (marked 2026-09-25):** yes. The 👀 acknowledgement visibly lands on incoming messages (seen on the 2026-09-23 QA smoke tests). Original note:

Jessie puts 👀 on an incoming message and removes it when she replies, so people
can see it landed during the 7–12 seconds a turn takes. Without the scope the
reaction silently never appears — replies still work, so it fails invisibly.
Needs the scope added in the Slack app config and a reinstall.

**9. The Claude Slack connector appends a suffix to messages. Fixed.**

Messages sent through it arrive as `reset *Sent using* <@U0AVDBNH1K4>`.

Fixed as of v81: the confirmation gate strips that suffix before deciding
whether a reply was a yes or a no, so approval and refusal steps *can* now be
driven through the connector.

Also fixed in v84: the memory `reset` command strips the suffix too, so `reset`
sent through the connector clears memory. Nothing outstanding here — kept as a
record of why the gate strips that suffix at all.

**12. `PUT /api/v1/workflows/:id` reports success and changes nothing.** — RESOLVED 2026-09-18.

Seen on 2026-08-30 pushing the main workflow: the request returned without an
error, the response carried no `name` or `updatedAt`, and pulling the workflow
back showed every node unchanged. The same JSON imported through the browser UI
applied correctly.

**Root cause: payload shape, not a broken write path.** The public API `PUT`
accepts a body of exactly `{name, nodes, connections, settings}` and rejects any
extra top-level or `settings` key (`400 request/body/settings must NOT have
additional properties`). The 2026-08-30 attempt sent the whole pulled export
(carrying `id`, `active`, `activeVersion`, `tags`, and settings keys like
`binaryMode`, `callerPolicy`, `availableInMCP`, `timeSavedMode`), so it never
applied. Pruning `settings` to the API-allowed keys makes the `PUT` land, and
n8n *preserves* the internal settings that were not sent (verified: `binaryMode`
and `callerPolicy` survive a prune-and-PUT), so nothing is lost.

`./scripts/n8n-write` now does this safely: `put <id> <file>` (schema-clean PUT),
plus `activate` / `deactivate` for the tool-schema reload toggle. Proven on the
live main + Book Session on 2026-09-18 (External/Personal `bookingType` ship).
Still: pull before you write, and toggle Active off/on after changing tool inputs.

**17. ~~Engineer initials in booking titles are composed by the model.~~ RESOLVED 2026-09-25 (Book Session v45):** the `All Bookers` staff resolver rewrites the title's initials from Bookers `Initials` (see #31). Original note: A title like
`SESSION / Client / KC` has the engineer's initials written by the agent with no
lookup behind them, so a wrong guess becomes a wrong calendar title. Fixing it
properly means an Airtable engineer lookup inside `Book Session` — a new node in
that sub-workflow, and a design decision, not a repair.

**19. ~~Two diverging working copies of this repo.~~ RESOLVED (marked 2026-09-25):** everything listed below as missing is now in this repo: `webhook-canary`, `baseline`, the 2–4 Sep evidence (now `docs/outages/evidence/`), the 7 Sep QA and test log, the outage write-up, CANARY-SETUP, EOD-09-08, and the v116–v120 / book-session v26–28 files. Original note:
Numbering is settled: **we use v120**, Howard's number. Verified 8 Sep that the live
main workflow is **byte-for-byte identical** to
`workflows/project-jessie-v120.json` — same 40 nodes, same Guard Probe (436 lines),
same system prompt. (It was briefly numbered v119 here; renamed, content untouched, so
the file still matches live exactly. Guard Probe's own code comments still say "until
v119" — left alone deliberately, since editing them would make the file stop matching
live.) Going forward, don't hand-number in parallel: name the file after what the pull
actually is.

The real problem is that his copy is **not this repo**. His EOD reports "nothing
committed since 31 Aug 12:29", while this repo has been committed to daily all week —
so he is working in a separate folder (most likely the original handoff copy, not a
clone). Things that exist only in his copy and are **missing from here**:

- `scripts/webhook-canary` — the signed-verification probe, the only thing that
  catches a silent signature rejection
- `scripts/baseline` and `evidence/baseline-2026-09-07_1712.json`
- `evidence/jessie-executions-2026-09-02_to_09-04.json` — **the only surviving copy of
  the 2-4 Sept execution data**, everything else was pruned
- `QA-2026-09-07.md`, `TEST-LOG-2026-09-07.md`, `OUTAGE-2026-09-02.md`,
  `CANARY-SETUP.md`, `EOD-2026-09-08.md`
- his `v116-v120` and `book-session v26-28` workflow files

Until those are merged in, this repo is not the record it claims to be. Whoever
reconciles them should merge *into* this repo (it has the history), not the other way.

**20. ~~`EOD-2026-09-08.md` is referenced but not in hand.~~ RESOLVED (marked 2026-09-25):** it's in the repo at `docs/eod/EOD-2026-09-08.md`. The connector-machine-sleeps hypothesis it carries is still an open outage lead; see `docs/outages/OUTAGES.md`. Original note: `MONITOR-SETUP.md` cites it
for the **connector-machine-sleeps hypothesis** — that the machine running the
Cloudflare tunnel connector sleeps, dropping inbound while n8n keeps running. That
would fit the "breaks when nobody is using it, heals itself" pattern better than
anything in `OUTAGES.md`. Note the 8 Sept instrumented window argues against it for
*that* window (278 consecutive 200s straight through the tunnel), but it may well
explain others. Get that doc and the connector's sleep/wake log.

**24. ~~Add a `Preemption Rank` field to `Session Types`.~~ RESOLVED (marked 2026-09-25):** the field exists and is populated. Live `referenceData.preemptionRanks` reads e.g. Celebrity Recording 100, Post Mixing / QC / Localization Editing 50, and the preemption flow was proven live on 2026-09-23. Original note:
Raised 2026-09-21. The consent engine ([consent-engine.md](docs/design/consent-engine.md)) needs a
deterministic way to know one session type outranks another (e.g. Celebrity Recording > VO) before it
may offer to preempt an occupied room. Add a Number field `Preemption Rank` on `Session Types`
(`tblxEvRNPneUhQxUv`), higher = outranks, blank = 0 = never preempts. Tel (she) sets the values — a
suggested starting table is in the design doc. **Inert until the preemption branch reads it**, so it
can be added any time with zero effect on the live bot. Not created yet (spec only) per Howard's "write
the spec" instruction.

**25. Every booking is stamped "Created by: Howard Luistro", and the invite emails go to Howard.** — RESOLVED 2026-09-22.

Switched live 2026-09-22: the "Google Calendar account" credential (`6D1r3kaq6KaFdL0a`)
was reconnected as `calendar@hitproductions.net` (display name "Jessie Calendar Bot"). No
workflow edits, no re-import — `verify-ids` still green. Confirmed end to end: a SWITCHTEST
booking through Jessie created an event whose `creator.email` is `calendar@hitproductions.net`
(UI "Created by: Jessie Calendar Bot"), with Booked by / ref / engineer / room all intact;
`health`, `verify-ids`, `test-nodes --live` all green. **Both paths verified live under the new
credential:** a full book→cancel cycle through Jessie (execs 10181 book / 10187 cancel,
`claimProbe` booked + cancelled confirmed) — so Cancel Booking's `Delete Event` + calendar
`httpRequest` reads work as `calendar@` too, and the event was confirmed removed from KDC. Google Workspace prerequisites done by
Howard + Sir Pao (write on KDC, resource booking, account rename in Admin console).

**Token-expiry risk checked and cleared 2026-09-22.** Confirmed the OAuth app (Google Cloud
project "JESSIE" → Google Auth Platform → Audience) is **User type: Internal**. Internal apps
have no "Testing" mode and no ~7-day refresh-token expiry, so there is no silent-break risk from
this. Do NOT click "Make external" — that would move it out of the safe state.

Original problem (for the record):

The calendar OAuth credential in n8n (`googleCalendarOAuth2Api`, id `6D1r3kaq6KaFdL0a`,
"Google Calendar account") is authenticated as `howard@hitproductions.net`, so Google stamps
that account as the event *creator* and sends every "New event" organizer email to Howard's
inbox. Noticed 2026-09-22 — the CEO flagged that all test bookings look like they're Howard's.
The booker (`ref:` / "Booked by:") is already correct; only the Google-level creator is wrong.

Fix is to re-authenticate that one credential as a neutral `calendar@hitproductions.net` — no
workflow edits, no re-import (`verify-ids` stays green). Full cutover + smoke-test runbook:
`docs/runbooks/CALENDAR-ACCOUNT-SWITCH.md`.

**Blocked on Google Workspace (needs admin), all prerequisites before the reconnect:**
- `calendar@hitproductions.net` exists as a sign-in-able Workspace account (not just an alias).
- It has "Make changes to events" on KDC Bookings (`c_re5mcrg9om0macp9doqhlsi83g@...`).
- It can book the room resources (Studio 1–8 / A–F / M1–8 etc.).
- The Google Cloud OAuth client's consent screen allows it (add as test user if External/Testing).

The reconnect itself needs the `calendar@` password, so Howard runs it (can't be scripted).
Past events keep Howard's name — Google won't change an existing event's creator.

**31. ~~Title initials are blocked, but not auto-corrected to the right person.~~ RESOLVED 2026-09-25 (Book Session v45):** an `All Bookers` read + staff resolver now rewrites engineer/arranger to the canonical Bookers name and initials, and refuses anyone not on the list (`ENGINEER_UNKNOWN`). Original note: Found 2026-09-24: a
Celebrity Recording titled *BROWSE / Jem Lim / Drey* — the engineer's nickname (Daryl Reyes goes by "Drey",
initials **DR**) landed in the initials slot instead of `DR`. Book Session now has a `TITLE_INITIALS` guard
that **blocks** any 3-segment studio title whose last segment is not proper initials (`DR` / `DR x PL`), so a
name/nickname can no longer reach the calendar — but the model has to *retry* and produce the right initials
itself, and it is nondeterministic (in testing it produced "Drey x Brian Cua" one turn and the correct
"DR x BC" the next). The clean fix is a **deterministic rewrite**: map the engineer/arranger name-or-nickname
to canonical initials from Airtable and rewrite the segment, so `Drey → DR` always. Blocker: **Book Session
has no Bookers data** (only Get Client + Get Booker-for-the-requester). Needs a Bookers alias→initials map
plumbed in — cleanest via `Room Table`'s `referenceData` (already an input to Book Session), which means
adding a Bookers read to the context lane. Deferred from QA round 2 (2026-09-24) as a core-path change; the
guard holds the line meanwhile.

---

## Known constraints (not tasks)

Things that are true of the platform and cost time to rediscover. Nothing to do.

**14. A Code node cannot reference a tool node — it hangs the task runner.**

`$('Book Session')` inside `Guard Probe` blocks until the task runner's 60-second
timeout, then fails the node with `Unknown error`. Measured repeatedly on
2026-08-30: 60,007 / 60,008 / 60,015 / 60,026 ms across four runs, against ~70 ms
for the same node without it.

It is specific to nodes wired to the agent's `ai_tool` port, which produce no
`main` output — `$('Gate Context')` and `$('Room Table')` are both fine. Isolated
by shipping the lookup on its own as a diagnostic that rewrote no text.

What it cost: the natural guard against Jessie claiming a booking she never made
(seen once in 120 runs) had to be built another way. **Solved without needing
anything from the server** — `returnIntermediateSteps` on the agent node makes it
report its own tool calls, and those arrive on `Guard Probe`'s input, where no
lookup is involved. That turned out to be a better check than the one that was
blocked: it can require a *success status* on this turn, not merely that a node
executed at some point.

Worth raising with whoever maintains the n8n instance only as a question: whether
this is expected for `ai_tool` nodes or a bug in the installed version. Nothing
is blocked on the answer — it is recorded so the next person does not spend an
evening rediscovering it.

---

## Withdrawn

*Nothing currently withdrawn.*

**Task-runner warm-up, briefly withdrawn and reinstated.** This file once claimed
the first Code node costs ~3.5s; that was withdrawn on 2026-08-30 as a
mismeasurement, then reinstated the same day as item 13 when a proper sample
showed it is real and bimodal. The withdrawal was based on runs that happened to
catch a warm runner. Kept here as a note on how the mistake was made.
