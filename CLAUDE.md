# Project Jessie — n8n build

Slack bot that books studio time for Hit Productions. Moved out of a chat session into
this folder on 2026-08-30 so the workflows have version history and n8n's API is reachable
without export/import cycles.

## First time (once per machine)

```bash
git clone https://github.com/hitproductions/project-jessie.git
cd project-jessie
```

Then get an n8n API key (n8n → Settings → n8n API → Create), and:

```bash
cp .env.example .env      # then paste the key after N8N_API_KEY= in .env
./scripts/n8n list        # should print the Jessie and Posty workflows
```

`.env` is gitignored and must stay that way — the key never goes in a commit or a
chat message. Then start Claude Code in the folder (`claude`); it reads this file
on its own, so you do not have to explain the project to it.

## Start here — brief the person who just opened this

This file is the whole handover. The people working on Jessie use Claude Code far
more than they read docs, so assume they will not open anything else: they cloned
this, started you, and expect you to tell them where things stand. Before anything
else, unprompted:

1. `git pull` — three or four people work on this; someone may have changed it
   since last time. Nobody types git commands here, you run them.
2. Read the **triage board at the top of `PENDING.md`**: 🔴 urgent before launch, 🟠 before the SOP,
   🟢 additive. Item numbers are permanent; the details sit below the board.
3. Check what is live and what it actually did:

   ```
   ./scripts/test-nodes --live     # 300+ checks + 28 gate scenarios, what is stored
   ./scripts/health                # per-node status and timing, what actually ran
   ./scripts/verify-ids            # workflow + bot ids still point where they should
   ```

   The first reads what n8n has *stored*, the second what it *ran*. They have
   disagreed, and the gap was five turns of silently broken replies.

Then orient them, in plain language, drawing on *Where things stand* below:

- what Jessie is, and that it was approved for launch on 29 Oct (still testing-only until the flip; the date is to be set)
- the live versions, and whether anything is failing (`./scripts/health`)
- what changed since the last commit (`git log`)
- the biggest open risk (the outages - a Cloudflare exemption rule for the webhooks went in on 1 Oct; being watched, see
  `docs/outages/OUTAGES.md`) and the
  one or two most pressing items from `PENDING.md`

And whenever you are about to change a workflow, **pull it first and build from
that pull** — the n8n UI and this folder overwrite each other silently, and people
do edit in the browser. The `(Thunesday)` fix in `Guard Probe` existed in no file
at all; building from a stale copy would have deleted it and nobody would have
known.

```
./scripts/n8n pull <workflow-id> <file>
```

## No direct n8n access (from 29 Sep 2026) - how changes reach n8n now

**IT's decision: Claude does not connect to the n8n server** (`signal.hitpromanila.net`: API, webhooks, healthz). So
none of the scripts that talk to n8n are run any more - `n8n`, `n8n-write`, `health`, `verify-ids`, `backup-live`,
`test-nodes --live`, `eval-run`, `eval-twin`, `reapply-main-fixes` - not even to "just check". Everything offline still
works: the build scripts, `test-nodes` with five file paths, `test-gate <file>`, the sims.

**Deploying is by hand, in the n8n UI (route 1, chosen 29 Sep).** Claude builds and tests offline and pushes; the
person deploying imports. Every import, every workflow, in this order:
1. **Say it in Slack** before importing (two people importing the same workflow overwrite each other).
2. **Download the live workflow first** (open it → ⋯ → Download) into `workflows/imported/<name>-live-before-vN.json`,
   and run `./scripts/check-import before <that file> <the build it should match>`. MATCHES = safe. DIFFERS = someone
   changed it since that build: do not import; rebuild on top of the download (this replaces "pull first").
3. **Import** into that same workflow: ⋯ → Import from File → the exact file from the instructions → **Save** →
   **Publish** with the version name (e.g. `v192 - move range fix`) and its one-line description. Publishing is also
   the Active toggle that reloads tool inputs.
4. **Download it again** into `workflows/imported/<name>-vN-imported.json` and run
   `./scripts/check-import after <that file> <the build>` (stored == built). Then update `VERSIONS.md` and commit.

`check-import` reads files only. **Route 2 is parked:** `Jessie — Deploy from GitHub` (`scripts/build-deployer.py`,
`deploy/next.json`, `scripts/sim-deployer.js`) - n8n pulls the builds from this repo and does steps 2-4 itself. IT is
fine with it; it needs a fine-grained GitHub token for the org and an n8n API key credential. Not imported.

**What is lost:** reading executions (`health`, tool calls, timings) - ask the person testing to paste or download an
execution, or add an n8n workflow that writes run summaries to the repo; and `eval-run`, until it runs inside n8n.
Timings without n8n access: typed messages are in the Jessie Booking Log sheet's **Turn Log** tab (main only, Seconds =
Slack message -> reply); form submissions are not - they are in the n8n data table **Jessie Timings** (one running figure
per scenario) and in each Slack Interactions run's **Timing Sample** node (`per`). Where each is and what it measures:
`docs/eod/EOD-2026-10-29.md`.

## Where things stand

Jessie is live but used for testing only (no real bookings by staff yet). **Approved for launch on 29 Oct** by management (the
"JESSIE Launch Update 1029" deck, `docs/eod/EOD-2026-10-29.md`); the date is to be set, and the roll-out items from the deck are
PENDING 143-146 on the launch board. **Roll-out: Localization first, then Audio Post and Music** (planned 29 Oct; no department gate in Jessie). **23 Dec: official launch day; Slack Interactions v120 LIVE ~11:16 PHT** (Slack test owed; an M booth repeats for one month at most, PENDING 179; `docs/eod/EOD-2026-12-23.md`). **18 Dec ~16:58-17:00 PHT: M booth owner fix LIVE** (all four before / after MATCH; M5 listed to ask in the live test; **Slack Interactions v119 LIVE ~17:10** - your own booth booking flagged, outside bookings named) (PENDING 178 - an M booth booked by hand with no description vanished from Book a room: now asked of its maker / the person its title names, or named as "Also booked then"; Room Availability v29, Move v66, Book Session v144, Slack Interactions v118; `docs/eod/EOD-2026-12-18.md`). **18 Dec: every room calendar shared with Patchbay's service account** (See all event details, 27 of 27 checked with `scripts/gas/check-room-shares.gs`). **15 Dec ~22:21-22:27 PHT: Cancel series + Change series LIVE** (live test and the backfill owed; PENDING 118, before the calendar goes read-only for staff) - every date a series books carries one series id and its last date in the event's private properties; My bookings shows " • 🔁 Repeats until …" and a **Cancel series** button (this date and every later date, one notice) - Book Series v15, Book Session v143, Move v64, Cancel v44, Slack Interactions v116, main v313; **Change series built too** ("Which dates?" on the Change form: this date and every later date, each keeps its date; all or nothing) - Slack Interactions v117 + Move v65 replace v116 / v64; live: Cancel v44, Move v65, Book Session v143, Book Series v15, Slack Interactions v117, main v313 (all before / after MATCH; v116 / v64 never imported); older series to be tagged by hand with `scripts/gas/series-backfill.gs` (`docs/eod/EOD-2026-12-15.md`). **14 Dec ~14:27 PHT: Slack Interactions v113 + main v310 LIVE** - "🔗 GCal • Google Meet" in small text under each booking in My bookings (both lists); **Slack Interactions v115 + main v312, LIVE ~14:41 PHT**: no "You're invited" line (the RSVP says it). **replaced by Slack Interactions v114 + main v311, LIVE ~14:37 PHT**: no GCal link, " • 📞 GMeet" at the end of a Meet booking's date line. **14 Dec ~14:11 PHT: main v309 LIVE** - typed "my bookings" lists the meetings you are invited to, with RSVP, as the button does. **14 Dec ~14:01 PHT: Move v63 LIVE** - the booker set back to Attending after Google resets the answers on a change of date or time (gotcha 54). **14 Dec ~13:47 PHT: Slack Interactions v112 + Move v62 LIVE** - "View booking in GCal" (the guest's own copy) above the Meet line on every guest message, no link preview boxes. **14 Dec ~13:36 PHT: the booker on their own meeting LIVE** (live test owed) - Book Session v142 / Slack Interactions v111 / Move v61 / Cancel v43 add a meeting's / an event's booker as a guest, already Attending, kept out of Guests on Change and told once (PENDING 177). **14 Dec ~13:20 PHT: Slack Interactions v110 + Move v60 LIVE** (re-test owed) - the first live test's fixes (a Meet lost on a change, "What's it for?" empty on a second change, the Meet box / guests drawn twice when the type changed, "📞 Go to Google Meet" under the GCal line, "Add Google Meet") and invited meetings in My bookings with RSVP. **14 Dec ~13:01-13:02 PHT: RSVP + Google Meet LIVE** (PENDING 177 - GCal access is closing): a Create Google Meet tick box on Meeting / Event forms and on Change, RSVP buttons on the guests' messages (saved on the event, read back), guests told on a change or cancel (RSVP again on a new date or time), guests edited on Change (filled in with who is invited) - Book Session v141, Book Series v14, Move v59, Cancel v42, Slack Interactions v109; all before / after MATCH; the first live test (owed) is a Meet booking, one RSVP and a guest added / taken off on Change, plus "📞 Go to Google Meet" on the cards (`docs/eod/EOD-2026-12-14.md`). **11 Dec ~15:46-15:49 PHT: the Studio M round LIVE**; the live test's three fixes LIVE ~16:12-16:26 (SI v107 the Booked card's note), #studio-m re-test owed; **Jessie posts every Studio M booking itself (Zapier off): Room Check v6, Move v55, Cancel v40 LIVE ~17:27-17:28 PHT; Room Check v7 ~17:33 (Time = the whole span); Room Check v8 / Move v56 / Cancel v41 ~17:42-17:43 (bold title, Previously / Now + the note, Cancelled by:); Move v57 ~17:48 (no Booked by on the change post)** - **the Zapier bot is off (~17:50)**; a last #studio-m pass owed (`<br>` line breaks, "STUDIO M - " titles, the Change form keeps the note - Book Session v140, Move v54, SI v106, main v308, Reminders v14) (PENDING 176 - #studio-m's Calendar Bot posts a Studio M booking's description as is: Jessie now writes only "Booked by" + the note there and keeps its line in the event's private properties, read first by every reader through `__jd`; cancels / changes said in #studio-m; Van Recording All day, engineer optional, a Note hint) - main v307, Book Session v139, Move v53, Cancel v39, Slack Interactions v105, Reminders v13, Room Availability v28, Find v9 (all before / after MATCH; day: `docs/eod/EOD-2026-12-11.md`). **10 Dec ~15:55 PHT: main v306 LIVE** - a typed question about a person ("does Topet have any bookings today?") answered in code from Bookers, read-only (PENDING 167); "whole day" on a typed change, Taglish gear questions (175); Slack test owed. **10 Dec ~15:34-15:35 PHT: Move Booking v52 + Slack Interactions v104 LIVE** - a change that keeps the room at an overlapping time updates the booking in place, so the room does not decline it (PENDING 169); cancels timed in Jessie Timings (170). **10 Dec ~15:10 PHT: main v305 + Slack Interactions v103 LIVE** - an availability question about a group or named rooms answered with only those rooms and who has them (the room board, PENDING 172); Book a room at the end of My bookings (173). **~13:40: main v304** - the day layout as a two-column grid (PENDING 171). **9 Nov: rolled out to the Music department first** - the pilot; every member greeted by Jessie — Say Hi (6 / 9 Nov) so Jessie is in their DMs. **23 Nov: rolled out to the commercial team** (S&A, BD, Marketing; 10 greeted). **1 Dec: rolled out to Post (Audio Post; 12 greeted).** **~21:41 (4 Dec):** Slack Interactions v102 ("All M booths are taken then – you can request a booked room below", the same wording for every kind). **Live since 4 Dec ~21:30-21:32 PHT:** M booths ask to use on Book and Change, only the owner's yes hands one over (PENDING 166) - Slack Interactions v101, Book Session v138, Move Booking v51, Finalize Consent v12, Consent Sweep v5, Request Messages v8. **~21:08:** Slack Interactions v100 (a change into a taken room names the free rooms and lists only those, PENDING 165). **~20:53:** v99 ("🗓️ View booking in GCal" on Booked / Changed - Patchbay taken out, PENDING 164 closed; v98 ~16:55 had a Patchbay link). **2 Dec ~18:05:** Slack Interactions v97 ("🗓️ View booking: GCal • Patchbay" on Booked and Changed, no link preview). **~17:58:** v96 (the links on the Changed card too). **~17:48:** v95 (the Booked card's "🔗 View booking: GCal • Patchbay", PENDING 164; v94 ~17:42). **~11:44:** Slack Interactions v93 (Maintenance titles "STUDIOS 7, 8, F, SALIN - MAINTENANCE"). **~11:38:** Slack Interactions v92 ("Booked – ask to use" by title). **~11:32:** Book Session v137 (no Engineer line on Maintenance). **~11:25:** Slack Interactions v91 (Maintenance: every booked room under "Taken then", "all day" labels). **~11:19:** Book Session v136 / Slack Interactions v90 - Maintenance's "Already booked – Ask to use", the type from Airtable; v135 / v89 ~11:05 - Maintenance (IT) under Bookings, any room, "[ROOM] - MAINTENANCE" (PENDING 163). **Live since 1 Dec ~14:29 PHT:** main v303 ("show ALL bookings" = a month, long lists split); v302 ~14:22 - room schedules written in code ("who is booked at M6 this week", "all rooms today"), "show all bookings" = my bookings, "today until 3 weeks from now" (PENDING 162). **Live since 1 Dec ~10:24-10:28 PHT:** a hand-made booking is also its title's initials' owner's - Slack Interactions v88 / Cancel v38 / Move v50 / Reminders v12 / main v301 (PENDING 161; Cancel v38 / Move v50 also fix the Booking Log's "Invalid Date"). **The launch switches are flipped** (29 Oct ~17:48-17:55 PHT; Slack Interactions v75 since 6 Nov ~16:51 (no Picked: lines; v73 ~16:41 back to v70's fields); Jessie — Say Hi v1 run 6 Nov (Ms. Letty) and 9 Nov ~12:20 (the Music pilot, 9 people, all sent); Book Session v134 / Move v48 since 20 Nov evening (meetings and conference rooms Sage); Slack Interactions v87 since 20 Nov evening (the typed meeting title; v86: M booth ticks All day; v85: no meeting Department field, Other guests hint); Slack Interactions v83 / Book Session v133 / Book Series v13 / Move v47 / Cancel v36 / Room Check v5 since 20 Nov evening (guests on meetings and events, PENDING 160); main v300 since 20 Nov evening (typed meeting title, "tom" = tomorrow; v299: guests typed in a meeting request); main v298 since 20 Nov late afternoon (an M booth with no times typed is All day; v297 ~14:55: the commercial team's typed requests, PENDING 160); Book Session v132 / Room Availability v27 / Move v46 / main v296 / Room Check v4 since 20 Nov afternoon (rooms held only by their resource, PENDING 159; coordinators find by typing, 115; room-declined DM alert, 147); Slack Interactions v82 / main v295 / Book Session v131 / Move v45 / Book Series v12 / Room Check v3 / Reminders v11 since 20 Nov ~14:02-14:05 (Post Processing renamed Multimedia Post - Marketing, PENDING 158; Bookings first; hand-made bookings reminded); main v294 since 19 Nov ~14:43 (typed date spans / day ranges, PENDING 157); Cancel v35 / Move v44 / Book Session v130 / Slack Interactions v81 / main v293 since 19 Nov ~14:15 (hand-made bookings belong to their creator, PENDING 155; an event with no room no longer blocks, PENDING 156; SI v79/v80 booths "Not free then:" and "+ Additional studios"); main v292 since 12 Nov ~18:10 (no cancelling from typed text - My bookings' Cancel buttons only; the year on far dates, PENDING 154); Slack Interactions v78 since 9 Nov ~13:29 ("🔗 Check your booking in GCal", no link preview); Book Session v129 / Slack Interactions v76 since ~13:24 (Google Calendar link on the Booked card); main v291 / Slack Interactions v71 since 6 Nov ~16:27 (typed lists); Slack Interactions v70 / Book Session v128 / Reminders v10 / Open Consent Request v15 / Request Messages v7 since 6 Nov ~16:00 (several engineers, PENDING 153); Slack Interactions v69 since 4 Nov ~15:35 (v68 ~15:33: skip step 1, PENDING 152; v69: "Keep this window open."); Book Session v127 / Move v43 since 4 Nov ~15:12 (calendar colours, PENDING 151); Slack Interactions v67 / Book Series v11 / Room Availability v26 since 4 Nov ~14:57 (the series review, PENDING 150); main v290 / Slack Interactions v65 since 4 Nov ~13:51 (main v289 / SI v64 / Book Session v126 ~13:42) (the Localization feedback, PENDING 149; Room Availability v25 / Book Session v125 since ~13:13, PENDING 148); Slack Interactions v63 since 3 Nov ~14:02 - repeats counted live, problems in the Repeats line; at the flip: main v288, Slack Interactions v59,
Cancel v34, Move v42, Reminders v9, Request Messages v6, Open Consent Request v14 - all before / after MATCH, OK: LAUNCH):
real year, real recipients. Post-flip checks: `docs/launch-checklist.md` *After flipping*. A second bot, Posty (release
announcements — Google Sheets and Slack, no Airtable), runs on the same n8n instance.

**Working, and proven live:** the main workflow and every sub-workflow are active and
green. The confirmation gate, the ownership refusals (`NOT_YOURS`), Guard Probe's text
rewrites and **Prepare Booking** (code writes the summary the requester approves) all
hold in real conversations. Last verified end to end 2026-10-01 (14:14–14:37 PHT, series rerun 14:53–14:56 on main v207 / Book Session v75; the four booking types 15:12–15:24 on main v208 / Book Session v77 - Advertising, Entertainment from Netflix's record, Internal for a Likha meeting, Personal from "my own project", each booked, read back from the event and cancelled) through Slack on main v206 / Book Session v74 / Cancel v21 / Move v25 / Room Availability v12: book (short card, engineer defaulted), "make it 3pm instead" (Move Direct), the short cancel card and cancel, an internal-room card and "no", "is studio 7 free this week?" day by day, and a series (short card with the Expand Series dates, "none" carried on, "no") - one event at a time, calendar clean after. Before that, 2026-09-29 on main v191: book, move, move again, cancel, and a dateless cancel by name. **Live since 15 Oct ~17:45 PHT, on Claude Haiku 5.5** (Gemini 3.5 Flash Lite as the fallback): main **v287** (28 Oct ~13:51: every room typed in one question is checked; v286 ~12:09: questions about what the rooms have, answered from Airtable) / Book Session **v124** (28 Oct ~10:16: a new client is client work, a booking with no ref: asked for by its Booked by name; main v285 ~10:18: the session type list; v123 27 Oct ~15:50: "Close to" on New Clients rows; v122 26 Oct ~20:05: the note on its own in the calendar) / Book Series **v8** / Cancel **v33** / Move **v41** (28 Oct ~10:17: a new client on Change is client work; v40 27 Oct ~17:01: a changed booking ends its request only when it no longer overlaps; ~15:23: people from the first line, "changed" vs "moved"; 26 Oct ~19:01: notices as cards; ~20:07-20:08: the note on its own, department read right; ~20:34: the note in Slack; 22 Oct: QA roster Howard + Camy) / Room Availability **v24** (28 Oct ~10:17: Booked by on taken bookings) / Find v8 / Expand Series v4, plus **Jessie — Slack Interactions v58** (29 Oct ~14:15: ticks relabel How often; request deadlines - all day and QA real-year, with Open Consent Request v13; v57 ~13:59: How often ticks its days, the ticked days booked; v56 ~01:30: All day with Repeats - an M booth or Event on several dates; v55 28 Oct ~14:31: the note kept when step 2 reopens from the DM; v54 ~14:24: picks kept when a form comes back, every room kept on Change; v53 ~14:12: + Multiple studios / rooms on one booking, Vocal booths a multi-select, with Reminders v8; v52 ~10:32: Atmos / Van Recording at a taken time show that room's day, M booth holds read "M6 · Marketing"; v51 ~10:17: Atmos Mixing's own form with a Department, the no-ref: fallback, client work on Change; v50 ~09:51: a slash typed in a title part becomes " - "; v49 27 Oct ~17:02: one answer at a time - the Claim column of Consent Requests; v48 ~16:16: department on New Clients rows from a change; v47 ~15:50: a new client kept through Change logged; v46 ~15:25: launch fixes - failed steps said + Ops Alert, Continue changing, notes never read as people; v45 ~14:23: Continue booking - step 2 again after the window was closed; v44 26 Oct ~20:29: the booking's note on cards and in My bookings, with main v283 / Reminders v6 / Move v38 / Cancel v32; v43 ~18:39: each message update reads the message first, project title kept on Change / Move; with main v282, my bookings over a date span; v42 22 Oct ~12:10: time lists from 6 AM, 11:59 PM end of day, All day for events, QA roster Howard + Camy; v40 ~04:23: date / time / type summaries on separate lines, with main v280; v39 ~04:07: No booth / engineer / arranger picked by default, no Slack "Clear selection"; main v279 the same time: more ways to ask "my bookings", no leaked reasoning; v38 21 Oct ~18:22, pre-QA fixes; v37 ~17:12: **slice 2 - room requests**, "Booked – ask to use" and every request button; with Jessie — Request Messages v2, Open Consent Request v12, Finalize Consent v11, Consent Sweep v3 - `docs/design/slice-2-approvals.md`; v36: Book another / My bookings at the end of results), **Jessie — Log Booking v3** (27 Oct: a client row on its own; v2 round 12b), **Jessie — Room Check v2** (20 Oct ~23:32: "Booked." without the room wait; changes checked too) and **Jessie — Reminders v8** (v8 28 Oct ~14:12: a meeting in several rooms on the card; v7 27 Oct ~15:24: people from the first line; v6 26 Oct ~20:33: the note on the card; v5 22 Oct ~12:11: QA roster Howard + Camy; Request Messages **v5** 27 Oct ~17:02: who a request is for told, engineer / arranger on a placed request; v4 26 Oct ~19:02: request messages as cards; v1 20 Oct ~23:48: 4:00 PM day-before and Monday 9:00 AM DMs; v3 21 Oct ~17:01: "🔔 REMINDER: You have a booking tomorrow", cards with Change / Cancel; v4 ~18:23: the QA roster gets its own - request messages too, Request Messages v2). Every import: the live download MATCHES the build it replaces, the post-import download MATCHES, workflow ids checked. **9-12 Oct:** taken rooms offer the nearest free time, other studios, one other day; "next Thursday" rule (from Friday on, the Thursday after the coming one); **booking questions written in code** (main v258) with the 🗓️ restated line; "which kind of mixing?" from Airtable; same-title bookings picked by time (72); the room's answer read back after booking (44); a client/staff nickname asked (82); a move into a taken time offers free times and no card. **Where Jessie stands per function, and what launch still needs:** [`docs/status/STATUS-2026-10-09.md`](docs/status/STATUS-2026-10-09.md) (updated 12 Oct); the days: [`docs/eod/EOD-2026-10-09.md`](docs/eod/EOD-2026-10-09.md), [`docs/eod/EOD-2026-10-12.md`](docs/eod/EOD-2026-10-12.md). **13 Oct: the Slack-app pivot.** A wide test of the chat flow passed 8 of 20 (carry-over between requests and free-text reading are structural - `docs/qa/wide-test-2026-10-13.md`), so Jessie moves to a Slack app: a DM menu (Book a room / My bookings / Studios), Block Kit forms and buttons for everything that books or changes, typing kept for the first message and questions. **15 Oct: slice 1 built and live; since main v271 every message leads to the Book a room / My bookings buttons and the AI answers questions only (no booking tools)** - book through the form (typed requests lead to it, filled in), My bookings, Change, Cancel, repeating bookings (Repeats; typed series too); **no confirmation is typed** - every yes is a button or a form; anything that is not a booking, a question or an answer gets the menu. Slack-tested in the afternoon; the fifteen notes from it are live (build A: wording, cards, buttons; build B: change the details, engineer / arranger notices, free stretches - `docs/design/slack-app-test-round-1.md`), and their own Slack test is owed - see [`docs/eod/EOD-2026-10-15.md`](docs/eod/EOD-2026-10-15.md) (the days since: [`EOD-2026-10-16`](docs/eod/EOD-2026-10-16.md), [`EOD-2026-10-19`](docs/eod/EOD-2026-10-19.md), [`EOD-2026-10-20`](docs/eod/EOD-2026-10-20.md), [`EOD-2026-10-21`](docs/eod/EOD-2026-10-21.md); every owed Slack test: [`docs/qa/slack-tests-owed-2026-10-21.md`](docs/qa/slack-tests-owed-2026-10-21.md)); docs `docs/design/slack-app-typed-to-form.md`, `slack-app-step-c.md`, `slack-app-series.md`; build scope `docs/design/slack-app-v1-scope.md`. (14 Oct: [`docs/eod/EOD-2026-10-14.md`](docs/eod/EOD-2026-10-14.md).) Jessie — Slack Signature holds the signing secret. The running record, every current feature mapped keep / gain / lose / change: [`docs/design/slack-app-processes.md`](docs/design/slack-app-processes.md); the case: `docs/design/slack-forms-pivot.md`; the day: [`docs/eod/EOD-2026-10-13.md`](docs/eod/EOD-2026-10-13.md). The backend sub-workflows (Book Session, Cancel, Move, Room Availability, Book Series, the consent engine) are kept and called by the forms; main shrinks. Decided 13 Oct: a booking the room declines is deleted (PENDING 44). QA round 3 sheets are in `docs/qa/round3/`.

**Testing through Slack.** An end-to-end test can be run by sending the test messages in the
tester's DM with Jessie through the Slack connector (with the tester's go-ahead for the exact
list), waiting for the execution whose trigger `ts` is that message, and checking the reply,
the tool calls and the calendar before the next message. Stop at the first wrong reply.
Where each build stands and what it fixed: [`VERSIONS.md`](VERSIONS.md). The latest
eval: [`docs/eval/eval-report-2026-09-28.md`](docs/eval/eval-report-2026-09-28.md).

**The biggest thing to understand — reliability, and it is not the workflows.**
Jessie has gone silent to Slack repeatedly (2, 3, 5, 7-8 September), from minutes to
~13 hours, each time recovering on its own. n8n does not crash: it keeps running
scheduled jobs and serving HTTP throughout.

**2 September is solved** — a Slack signing-secret mismatch plus a webhook
deregistration from test-listening on the live trigger.

**A second mechanism was confirmed on 15 September.** Slack support stated that every
request they sent to Jessie's event URL had been answered with **403** for at least 24
hours, and that Slack had therefore turned off event dispatch for the app. A 403 comes
from **Cloudflare**, at the edge — n8n never sees the request, which is why n8n logged
nothing, cloudflared logged nothing, and every check run from the VM or from a laptop
came back green. The same URL probed from a home connection returns 401 (reached n8n,
no valid signature); from a datacenter IP it returned 403. **Cloudflare is treating
Slack's servers differently from ours.** Whether this also explains 3, 5 and 7–8
September is unproven, but it fits all of them.

Read `docs/outages/OUTAGES.md` before touching this — it has the ranked causes, the onset window,
and the one lookup that would settle it. Two theories in it were confidently wrong
(host DNS, SQLite). A third, Cloudflare, was wrongly *retracted* and cost a week;
that is written up there too. `docs/outages/MONITOR-SETUP.md` is the external monitor that would
timestamp these properly and probe from outside our network. **This is the largest
open risk, and it is not in the workflows.**
**1 Oct 2026: the fix went in** - a Cloudflare exemption (skip) rule for Jessie's and Posty's webhooks, set after the
zone moved to Pro; both bots answered again immediately. It went silent at ~09:30 PHT on 30 Sep and 1 Oct, so watch
that window for a few days before calling it solved (PENDING 21).

**Safety nets already in place:**
- a daily pruner (04:00) keeps the execution table from filling the SQLite database
- `./scripts/backup-live` snapshots every live workflow into `workflows/live/`, run by hand after imports (the GitHub
  Action that ran it twice a day was deleted 29 Sep 2026: Cloudflare challenged GitHub's servers)
- `./scripts/verify-ids` catches a swapped Slack app or a changed workflow id

**Not yet in place:** an external uptime monitor — the one thing that would catch an
outage the moment it happens and alert someone. It needs the owner's accounts, not
a code change. See `PENDING.md` item 15.

**Whose account, and which key.** There is more than one n8n account now, and the
**Jessie workflows live in Howard's Personal project**. An n8n API key carries the
permissions of the account that created it, so a key made on any other account gets
`Forbidden` on all seven of them and the scripts go blind — see gotcha 15, which cost
an hour on 2026-09-17. **The key in `.env` must be created on the account that owns
Jessie.** It is still one shared login in practice, so n8n cannot tell you who changed
what, and has no restorable history. That is why this git repo is both the record and the rollback: pull before
you change anything, commit after every import. Changes go into n8n through
`./scripts/n8n-write` (the API write path, working since 2026-09-18 — see
`PENDING.md` item 12), or by hand through the browser UI as a fallback.

**Taking this over, do this first:** run the session-start checks above, read
`PENDING.md`, skim `docs/outages/SERVER-NOTES.md`. And before launch, the QA year shift has to go
to zero — see *Before launch*.

## Before you finish

Anything learned goes into a file, or the next session rediscovers it the hard way:

- a new failure mode, or anything that cost real time → a numbered gotcha below
- blocked on Airtable, Slack, Google or the server → `PENDING.md`
- a build that was imported and confirmed → say so in the commit message
- every new build → a row in [`VERSIONS.md`](VERSIONS.md): what it fixes and **which version had the problem**.
  Numbers only go up; a fix to v166 is v167 labelled "fixes v166: …", never a renamed file (scripts sort by the
  number, and `verify-ids` / `backup-live` key on the n8n workflow names, which do not change)
- label styles: `vN (vN-1 fixed)` only when the build repairs a problem the previous build introduced; otherwise
  2–4 words saying what it fixes or adds, e.g. `v182 (date + room fixes)` (see `VERSIONS.md`)
- every import → **label it in two places**: set the workflow title in the file to `<stable title> — v169 (v168
  fixed)` before `n8n-write put`, then publish with the version name: `./scripts/n8n-write activate <id> "v169 -
  v168 fixed" "<one line>"` (this is also the Active toggle that reloads tool inputs). `verify-ids` and `backup-live`
  only look at the stable part before ` — v<n>`, so a new build never breaks them (since 2026-09-28)

Then commit and push. One shared n8n instance means the folder is the only place
knowledge accumulates.

## Ground rules

- **Pull before you change anything.** The n8n UI and this folder overwrite each other
  silently. Someone editing in the browser and someone importing a file will overwrite
  each other without warning, and a file built from a stale pull throws away the canvas
  layout along with anything else changed since.
- **Build every file from a fresh pull and keep the full export shape.** Do not strip the
  file down to `name/nodes/connections/settings`. `./scripts/n8n-write` prunes to that shape
  itself at PUT time, and the browser-UI fallback expects the full n8n export — so the repo
  files stay full-shape either way.
- **Run `./scripts/audit-model-text` on every build** (gotcha 34): a tool answer or prompt line telling the model to write a
  card or a confirmation line is a dead end since main v238.
- **Run `./scripts/check-fromai` on every build.** An unescaped apostrophe in a `$fromAI`
  description takes the whole agent down, and it fails at runtime, not on save.
- **Run `./scripts/test-nodes` before shipping anything.** It runs every Code node that
  decides something — `Guard Probe`, `Check Conflicts`, `Check Ownership`, `Shape Results`,
  `Resolve Booking` — against a table of scenarios offline, then delegates to
  `./scripts/test-gate` for `Gate Context`. 300+ checks on live (450+ on a new candidate), plus 28 gate scenarios. `--live` tests what is actually
  deployed; five explicit paths (main, book, cancel, find, move) test a candidate before
  importing it. Every one of those nodes shipped a bug this weekend that was caught by
  reading output by hand.
- **Run `./scripts/health` after every import.** `test-nodes --live` reads what n8n has
  *stored*; this reads what it *ran* — per-node `executionStatus` and `executionTime` from
  real executions, flagging any failure and anything over a second. It exits non-zero if a
  node failed. `Guard Probe` is the canary: if it is not green and fast, none of what it
  does is happening, and nothing looks wrong from the outside. See gotchas 11 and 12.
- `Gate Context` is the one node every message passes through, so a scope or syntax error
  there takes Jessie down completely rather than degrading one feature. That has happened
  twice.
- **After changing any tool's inputs, or adding/removing a tool, toggle Active off and on.**
  Saving does not reload tool definitions — the agent keeps calling the old schema.
- **The API key lives in `.env` only.** Never in a message, a commit, or a shared file.
- **The repo is the only record and the only rollback.** One shared n8n login and
  no restorable history on the free plan. Run `./scripts/backup-live` after every
  import to snapshot the live workflows into `workflows/live/`, and commit your own
  changes so the folder never falls behind what n8n runs.
- Bookings in the live calendar are real. Since the flip (29 Oct ~17:55) there is no year shift: every test books a real date
  and notifies real people - test with a willing colleague and cancel what you book. (QA ran on 2027 dates until then.)

## The stack

```
Slack DM → n8n → agent (Claude Haiku 5.5 since v240, Gemini 3.5 Flash Lite as fallback; no conversation memory since v243 -
        a code-written transcript instead) → Airtable + Google Calendar → Slack
```

Titles below are the stable part; in n8n each also carries its current build, e.g. `Jessie — Book Session — v55 (v54 fixed)`. Main was `Project Jessie v2` until 2026-09-28; the "v2" was dropped
because it read like a build number.

| Workflow | id | What it is |
|---|---|---|
| `Project Jessie` | `uVVYVB2M7kxpLleI` | main, 54 nodes including the lane notes |
| `Jessie — Book Session` | `EUG3sGXkfsJSYIMz` | the only way a booking is created |
| `Jessie — Cancel Booking` | `bAyDw7udhmY0NL38` | the only way one is deleted |
| `Jessie — Move Booking` | `t7lwR2km4tfN8DbM` | the only way one is rescheduled |
| `Jessie — Find Booking` | `yzirq12O227VTFp8` | shapes a day's events before the model sees them |
| `Jessie — Room Availability` | `e7tBQB458nstrqei` | what is free, computed not reasoned |
| `Jessie — Expand Series` | `hkx9PXcgW9nrzY2a` | computes the dates of a recurring booking (deterministic; the model does not do the date math), for the pre-confirmation summary |
| `Jessie — Book Series` | `UAwFoifgkfL1xNP2` | creates a whole recurring series server-side — expands the dates and loops Book Session per date, all-or-skip; the model calls it once |
| `Jessie — Prune Executions` | `K2tPBykMwKcQGMub` | daily 04:00 cleanup so the DB does not fill |
| `Jessie — Open Consent Request` | `nEHnCMMXS0am59Zy` | consent engine — writes a PENDING row to the Consent Requests Sheet + DMs the holder/incumbent (both cross-dept **priority preemption** and **M-booth** shared-booth requests) |
| `Jessie — Finalize Consent` | `TO1UnZTZ2LhtE9J3` | consent engine — on approval, places the requester: **M-booth** = cancel the holder's hold instance then book (resource transfer); **preempt** = place-only after the incumbent has moved |
| `Jessie — Consent Sweep` | `QHHDevaWhMk8gSBX` | consent engine — **scheduled ~10 min**; on a PENDING row past its `Deadline`: mark EXPIRED (since v5, 4 Dec, M booths too - no answer keeps the booking; before, M-booth → book). Fires even during a Cloudflare edge outage |
| `Jessie — Slack Interactions` | `PyxSPoAMtSE1gzaH` | the Slack-app pivot: every button click and form submission (Slack Interactivity → `/webhook/jessie-interactions`), signature-checked. v1 is the hello-form test (passed 14 Oct); slice 1 builds on it. From v2 the signature comes from `Jessie — Slack Signature` - nothing to paste on import |
| `Jessie — Log Booking` | `vmmb0fDD0PXd9443` | writes a booking's Jessie Log row and New Clients row **after** the reply; Book Session (v112+) calls it without waiting. Inputs `log`, `client` (each a row as JSON text) Since v2 (round 12b) also a Localization / QC project code Airtable Localization Projects does not have -> the **New Projects** tab (For Review; gid `47909145`, created 20 Oct, row 1: Code, Status, Booked by, Session Type, Department, Booking Date, Room(s), Calendar Title, Event ID, Added) |
| `Jessie — Room Check` | `CB3JPU052OfHFIQr` | the rooms' answer **after** "Booked." (Book Session v117+ calls it without waiting): reads the event back at ~2 / 6 / 16 s; a room resource that declined -> the event deleted, the booker DM'd (Book a room / My bookings), a ROOM_DECLINED Log row |
| `Jessie — Reminders` | `56EXEU8aE4OL3eM6` | slice 2, **live 20 Oct ~23:48**: 4:00 PM daily, a DM about tomorrow's studio sessions; Monday 9:00 AM, the week's bookings (studios, M booths, meeting rooms) - to the booker, the engineer / arranger and a staff member named as who it is for; Still on / Change / Free up the room (Keep on Mondays, Slack Interactions v35). Its own YEAR_SHIFT and DEV_REDIRECT (launch switches) |
| `Jessie — Request Messages` | `wyrOstv3g0BcIzdV` | slice 2, **live 21 Oct ~17:06**: every message of a room request (priority or shared booth) in one place - posts the requester's card and the request with buttons (open), and updates each in place when the request ends (end). Called by Open Consent Request v12, Finalize v11, Consent Sweep v3, Slack Interactions v37. Its own DEV_REDIRECT + ALL_TO_DEV (every request message to Howard while testing). Design: `docs/design/slice-2-approvals.md` |
| `Jessie — Slack Signature` | `R06CBQNhFK0x4ZuO` | holds the Slack signing secret (pasted once into its **Sign** node) and returns only the HMAC of what it is given; saves no executions. **Never re-import it** - that erases the secret |
| `Jessie — Say Hi` | `CDBaOfFkhi60E6gL` | run by hand (never published): Jessie DMs each member id in its **Who** list the greeting with Book a room / My bookings, so the app is in their Slack DMs (hard to find on a phone otherwise). Edit Who, Execute workflow, read Report. Roll-outs: Ms. Letty (6 Nov), the Music pilot (9 Nov; the list typed in the UI - names and member ids are not kept in the repo) |

The **consent engine** (the three workflows above) handles two callers that both need someone's OK before
acting: **cross-department priority preemption** (a higher-ranked session bumps a lower one, incumbent
consents + moves) and **M-booth shared use** (a booth with a standing recurring hold; the holder consents,
their hold instance is cancelled and the requester is booked). Since 4 Dec (PENDING 166; SI v101 / Book Session v138 / Move v51 / Finalize v12 / Sweep v5 / Request Messages v8): any one M booth
booking, hold or not, on Book and Change - only the owner's yes hands it over, no answer keeps it. State lives in the `Consent Requests` tab of
the Jessie Log Google Sheet (gid `431550013`), one row per request. Detection + the request are wired into
`Book Session`/`Move Booking`; the reply-router + `Call Finalize` live in `Project Jessie v2`. Design:
`docs/design/consent-engine.md` + `docs/design/mbooth-approval.md`. During QA, consent DMs reach the dev +
QA roster (since 22 Oct: Howard and Camy) and everyone else is redirected to Howard. **Slice 2 (live 21 Oct ~17:12):**
buttons instead of typed replies, the row keeps the real ids, every request message goes to Howard while testing (Jessie — Request Messages), the
form asks through "Booked – ask to use" - `docs/design/slice-2-approvals.md`. The
launch flip is `DEV_REDIRECT=''` in the three spots (see *Before launch* #2 and `docs/launch-checklist.md`).

Airtable base `app8GQxEInqJi1NRP` · calendar `c_re5mcrg9om0macp9doqhlsi83g@group.calendar.google.com`

Versions in `workflows/` are a local convention, not n8n's. The live build is whatever was
last imported and confirmed — check with `./scripts/n8n pull` rather than assuming.

## The scripts

Run from the repo root. Everything here reads except `n8n-write`, which is the
only script that writes to n8n.

| script | what it does |
|---|---|
| `./scripts/n8n list` · `pull <id> <file>` · `execs` · `exec <id>` | read workflows and executions from n8n |
| `./scripts/n8n-write put <id> <file>` · `activate <id>` · `deactivate <id>` | **writes to n8n** — schema-clean import, and the Active toggle for a tool-schema reload |
| `./scripts/test-all` · `--local` | **every offline check against what is live, in one command** — run before every import; then the live smoke test in [`docs/qa/CHECKLIST.md`](docs/qa/CHECKLIST.md) |
| `./scripts/test-nodes` · `--live` | 300+ offline checks + 28 gate scenarios, on a candidate file or on what is deployed |
| `./scripts/test-gate` | the confirmation gate and date resolver on their own |
| `./scripts/test-consent` · `<file>` · `--live` | the consent engine's `Build Request`: M-booth deadline tiers, the PREEMPT window, and recipient routing (test-nodes does not load the consent workflows) |
| `./scripts/test-mirror` · `<file>` | the Envoy Mirror's `Plan Changes` offline: create/update/delete, and that a failed room or KDC read never deletes or duplicates (not yet imported, PENDING 42) |
| `./scripts/fix-studio-e <file>...` · `--check` | swaps Studio E's dead resource id for the live one in freshly pulled files, nodes only (PENDING 43) |
| `./scripts/eval-run` · `--only A,B` · `--repeat n` · `--main <file>` | the hallucination eval: plays `docs/eval/scenarios.json` through the **eval twin** (a guarded test copy of main, real Gemini + live sub-workflows, no Slack, never a yes) and scores every reply against tool output and Airtable. `--main` tests a candidate prompt before import. Raw results in git-ignored `eval/`. Report: `docs/eval/eval-report-2026-09-27.md` |
| `./scripts/eval-twin build [file]` · `guard <twin> <src>` | builds / re-checks the eval twin (`KRZmVfKIwCiLREjz`, inactive except during a run) |
| `./scripts/test-dates` | the padded-timestamp protections (gotcha 18), offline, on the newest file of each workflow: clean query, fail closed on a failed read, studios scope |
| `node scripts/sim-transcript.js [main]` | the transcript the agent gets instead of memory (main v243): every recent message, cards as summaries, nothing before a reset or today, at most 20 lines |
| `node scripts/sim-same-title.js` · `sim-room-decline.js` · `sim-client-staff.js <exec>` · `sim-move-alternatives.js <exec>` | batch 2 (12 Oct): same-title bookings (72), the room's answer read back (44), client/staff nickname (82), move alternatives and the move card only after the window check |
| `node scripts/sim-next-day.js <main>` | Gate Context's "next <day>" rule (decided 9 Oct, PENDING 107) from several weekdays |
| `node scripts/sim-v249.js <main-execution.json>` | main v249 / Book Session v101 / Room Availability v22 (PENDING 102-106): the live 8 Oct 23:35-23:39 exchange through Booked For, Early Room Plan, Room Availability, Early Room Result and Guard Probe; Book Session's same-day times and conference-room titles |
| `node scripts/sim-availability-reads.js [ra]` | Room Availability's answers (v20/v21): a room asked about always with its booked times and free gaps, never "taken all day" for a part-day booking; the not-usual-room question |
| `./scripts/test-forms` · `[si] [main] [book] [move] [cancel] [log-booking]` | **every Slack-app sim in one command** (forms, buttons, main's offers, Book Session round 8) on one set of builds - defaults to the newest file of each; one line per sim, then the totals. Run it on every SI / main / Book Session build (since 19 Oct) |
| `node scripts/sim-round-8.js` · `sim-round-8-book.js` | round 8: the either / or room picker, booth and holding dropdowns, Atmos -> Studio C, Van Recording -> Studio M, the typed project code, the M booth name, placeholders, "Your booking details:"; Book Session v112's polled room answer, Client Cache, Log Booking, single-room refusals |
| `node scripts/sim-round-13.js` | round 13 (main v277 + SI v33): typed "for <someone>" through the real Booked For and Form Offer (engineer / arranger / Who is it for?, fid for step 2, staff before client, "for bp"), Post Processing's Who is it for? and new title on Book and Change, the department filter on the dropdowns |
| `node scripts/sim-v34-note.js` | Slack Interactions v34: the "X isn't a room for …" note shows when step 2 opens and is not repeated when the form comes back after a problem |
| `node scripts/sim-music-types.js` | the Music types (20 Oct: Music Arranging, Mixing, Presentation, Recording, Band Recording): Arranger above Engineer, either one / arranger-only, typed types (vocal = Music Recording, voiceover = VO), Book Session's list |
| `node scripts/sim-book-v119.js` | Book Session v119: every Music type booked from the form passes the type check (the most specific type named wins) - the form's Read Step 2 + To Prepare, then the whole Check Conflicts |
| `node scripts/sim-book-v118.js` | Book Session v118: the whole Check Conflicts node on Post Processing titles ("POST PROCESSING - <PROJECT> / <who>") in the prepare and booking runs - kept, not refused or rewritten; other titles as before |
| `node scripts/sim-room-check-v2.js` | Room Check v2 + Move Booking v34: a declined change is reported (Change / My bookings), never deleted; a declined new booking as before; Post Processing titles in Book a room |
| `node scripts/sim-room-check.js` | Book Session v117 (Booked right after the event is created, Room Check called without waiting), Jessie — Room Check v1 (decide / delete / DM / log), Slack Interactions v32's timing order |
| `./scripts/set-room-check-id.py <id>` | puts Jessie — Room Check's new workflow id into the newest Book Session build's Room Check node (after Room Check is imported, before Book Session is) |
| `node scripts/sim-book-v116.js` | Book Session v116: no Airtable client lookups for booking types with no client (Localization / QC, Post Processing, Meeting, Event, M booths) or no client named; every reader copes with the skip |
| `node scripts/sim-round-12b.js` | round 12b (SI v31 + Book Session v115 + Log Booking v2): the wait estimates (which row, rounding, learning toward the 90th percentile), Localization Projects at step 2 only for a filled-in code, a new project code to the New Projects tab |
| `node scripts/sim-round-12.js` | round 12 (SI v30): the Change form's Vocal booth / Holding rooms by booking type (and on a type change), no Enter on the project code, Post Processing's Booker dropdown (Book and Change), Repeats wording |
| `node scripts/sim-round-11.js` | round 11 (SI v29): Localization Projects read only when used, a room tick with nothing to redraw answers nothing, the department from the engineer / arranger picked (no Department field), the project-code search gone, unsigned probes refused quietly |
| `node scripts/sim-round-10.js` | round 10: the department asked in step 2 for multi-department types; a question / problem whose window is gone reaches the DM with Book a room filled in |
| `node scripts/sim-round-9.js` | round 9: the year on long dates, "Available rooms:" + why, Studio E only for Post Processing, optional dropdowns reading "No booth / engineer / arranger", "Recommended rooms:" / "Choose a different room", 6 rooms at most |
| `./scripts/set-log-booking-id.py <id>` | puts Jessie — Log Booking's new workflow id into the newest Book Session build's Log Booking node (after Log Booking is imported, before Book Session is) |
| `./scripts/check-launch-switches` · `--builds` | every QA / launch switch (YEAR_SHIFT, DEV_REDIRECT, the prompt's +1 year, ALLOW) across every Jessie workflow, live or the newest builds; says OK: QA, OK: LAUNCH or MIXED (exit 1). Files only |
| `./scripts/flip-launch-switches` · `--builds` | writes the launch builds (each switched workflow as its next build number, only the switches changed); then `check-launch-switches --builds` must say OK: LAUNCH. Steps: `docs/launch-checklist.md` section 0 |
| `node scripts/sim-approvals.js` · `[request-messages] [open-consent] [finalize] [sweep] [room-availability] [book-session] [si]` | slice 2 (21 Oct), every new piece through the real nodes: the request messages (open / every ending), Open Consent Request v12's row (real ids, engineer, names, asked twice), Finalize v11 (row read again, WITHDRAWN), Sweep v3 (no answer), Book Session v120 (request_ok), Slack Interactions v37 (Booked – ask to use, Send request, the buttons, I've cleared it with them) |
| `./scripts/set-request-messages-id.py <id>` | puts Jessie — Request Messages' new id into the newest Open Consent Request, Finalize, Sweep and Slack Interactions builds (after it is imported, before they are) |
| `node scripts/sim-request-for.js` · `[request-messages]` | Request Messages v5: who a request's booking is for is told when it opens and how it ended; the engineer / arranger once a request is booked (PENDING 126) |
| `node scripts/sim-slash-titles.js` · `[si]` | Slack Interactions v50: a slash typed in a title part (project, client, code, meeting title, "Who is it for?") becomes " - " on Book a room and on Change (PENDING 134) |
| `node scripts/sim-client-work.js` · `[book] [move] [room-availability] [si]` | the 28 Oct round: a new client is client work on Change (SI v51 To Move -> Move v41; Book Session v124's rule is in test-nodes), a booking with no `ref:` asked for by its Booked by name (Book Session v124 Decide Preempt, RA v24 + SI v51), the Atmos form from step 1 with its Department (PENDING 135 / 124 / 136) |
| `node scripts/sim-one-room-day.js` · `[si]` | Slack Interactions v52: Atmos (Studio C) / Van Recording (Studio M) at a taken time - that room's bookings that day under the notice; the extra whole-day Room Availability call and how Build Step 2 takes it off (PENDING 138) |
| `node scripts/sim-room-facts.js` · `[main]` | main v286: questions about what the rooms have (Facts Check: "which rooms have Symphony", one room's setup, what is left to the AI), the room details in the prompt only for room / gear messages, Build Reply keeping an answer that ends in a booking question (PENDING 139) |
| `node scripts/sim-multiple-rooms.js` · `[si] [reminders] [si-before] [book-session]` | Slack Interactions v53 + Reminders v8: + Multiple studios / rooms on Book and Change (one booking, every room on one event; not Van Recording / Atmos / Post Processing / M booths), Vocal booths as a multi-select, the room split on Change (a second studio is not a holding room), meeting cards ("Likha + Katha"), and what the form sends run through Book Session's whole Check Conflicts (PENDING 141) |
| `node scripts/sim-ticks-deadlines.js` · `[si] [open-consent]` | Slack Interactions v58 + Open Consent Request v13: a tick under On relabels How often (Weekdays / Daily / Weekly); the request deadline the form shows is the stored one - all day today 1 h, tomorrow 6:00 PM the evening before, worked out on the real-year date while YEAR_SHIFT is 1 |
| `node scripts/sim-outside-bookings.js` · `[ra] [book] [ra-before] [book-before]` | PENDING 148: Room Availability v25 / Book Session v125 read every room's free/busy - a room booked outside KDC Bookings (from someone's own calendar) is taken ("Booked outside KDC Bookings"), never offered for a request, refused at booking; covered time never counted twice, a change's own booking never blocks itself, a failed read = the old answer exactly |
| `node scripts/sim-several-engineers.js` · `[si] [book-session] [reminders] [request-messages]` | PENDING 153: Slack Interactions v70 / Book Session v128 - Engineer / Arranger multi-selects (not Localization), "HL AEG x MV", "Engineer: A, B", team: everyone, notices to each, Change both ways, My bookings; Reminders v10 / Request Messages v7 read the names as a list. `scripts/sim-people-adapter.js` lets older sims read a one-pick multi-select as before |
| `node scripts/sim-calendar-link.js` · `[book-session] [si]` | Book Session v129 / Slack Interactions v76: Verify's html_link (Google's htmlLink, else built from the id), the Booked card's "Check your booking in Google Calendar" line (form and DM, not the plain text), no link or a non-Google link -> the card as before |
| `node scripts/sim-booths-taken.js` · `[si]` | Slack Interactions v79: "Not free then:" under Vocal booths (the field's hint) - the taken vocal booths named, none when all are free, the same boothBlocks in Build Step 1 / Build Step 2 / Note Toggle, a redraw keeps it |
| `node scripts/sim-no-typed-cancel.js` · `[main]` | main v292 (PENDING 154): a typed cancel answers "open My bookings and tap Cancel" with no card (Change Reply; Prepared Cancel's old chat path too); the year on dates not in this year; a typed change searches to the date typed |
| `node scripts/sim-hand-made.js` · `[si] [main] [cancel] [move] [book-session] [book-session-before]` | PENDING 155 / 156: a booking made by hand belongs to its creator (Bookers Email / Alt email) - My bookings (SI v81, main v293), Cancel v35 / Move v44 ownership, Move's replacement gets `ref:`; Book Session v130 - an event with no room on it no longer refuses when every room's free/busy was read; SI v81 names it when it does |
| `node scripts/sim-typed-ranges.js` · `[main]` | main v294 (PENDING 157): typed date spans ("dec 9 to 25", "november 24 to nov 28", "24-28 nov", "dec 28 to jan 2") and day ranges ("wed to fri") through Gate Context / Booked For / Form Offer, "days:" lists, a resent request re-offered, the code not also the client, "engr" = engineer; times are not spans |
| `node scripts/sim-reminders-hand-made.js` · `[reminders] [reminders-before]` | Reminders v11: a booking made by hand is reminded to its creator (Bookers Email / Alt email), with or without `ref:`; everyone else's reminder exactly v10's |
| `node scripts/sim-multimedia-post.js` | PENDING 158 (20 Nov): Post Processing renamed Multimedia Post (Post Mixing kept, counted in every build) - Studio E, the post kind, titles (new MULTIMEDIA POST, old POST PROCESSING read and kept), Lavender, no client lookups, the AI's type list, typed "post processing"; Slack Interactions v82's "Bookings" group first |
| `node scripts/sim-rooms-booked.js` | PENDING 159 / 115 / 147: a room is held only by its resource on the event, not declined - no room, a declined room, a room only in the location or title never blocks (Book Session v132, Room Availability v27, Move v46), free/busy still does; main v296 coordinators find their department's bookings by typing; Room Check v4's alert when the room-declined DM is refused |
| `node scripts/sim-commercial-typed.js` · `[main]` | main v297 (PENDING 160): the commercial team's likely typed requests - "an m booth" (no number), "next week" / "this week" spans, "a client presentation" not a client, meetings / events / booths / studios for others as before |
| `node scripts/sim-guests.js` · `[si] [book-session] [book-series] [move] [cancel] [room-check]` | PENDING 160 (c): guests on meetings and events - Slack Interactions v83's Guests / Other guests (emails), Read Step 2 (Bookers email, typed emails, refusals), the Guests line, the guests' Slack message (Bookers only); Book Session v133's attendees + sendUpdates, Book Series v13 per date, Move v47 keeps guests, Cancel v36 / Room Check v5 send updates |
| `node scripts/sim-typed-guests.js` · `[main]` | main v299: a meeting's / an event's guests typed in the first message ("with …", "attendees are …", "guests: …", "invite …", emails) -> the form's Guests / Other guests; names not found or shared named under the offer; teams, things, a client, studios and M booths not guests |
| `node scripts/sim-typed-title.js` · `[main] [si]` | main v300 / Slack Interactions v87: a meeting's / an event's title typed ("titled / called / title:", "for X", "re / about / to discuss") fills the form's title box; "tom" / "tmrw" = tomorrow, "Tom" / "and tom" / "engineer tom" a name |
| `node scripts/sim-initials.js` · `[si] [cancel] [move] [reminders] [main]` | PENDING 161: a booking made by hand (no `ref:`, no `team:`) is also the person's whose initials end its title - My bookings (SI v88), typed my bookings / changes (main v301), Cancel v37 / Move v49 ownership and notices, Move's replacement keeps creator + engineer, Reminders v12; shared initials go to the one with Client Booking; Jessie's own bookings exactly as before |
| `node scripts/sim-person-questions.js` · `[main] [main-before]` | main v306 (PENDING 167 / 175): "does Lito have any bookings today?" -> that person's bookings in code (made, on, engineer / arranger, made by hand, initials; never the note), several people, "Which X?", follow-ups; "change my booking to whole-day in M7" = all day; "Meron bang apogee sa studio F?" / "is there a symphony in studio 8?" -> Facts Check's one-room answer; v305 shown missing each |
| `node scripts/sim-studio-m.js` · `[book-session] [move] [cancel] [si] [book-session-before]` | PENDING 176 (the Studio M round): `__jd` (the private line read back exactly, an edited note kept); Book Session v139's Studio M? / Studio M Event / Create Event M ("Booked by" + note, the rest private, read back = what Create Event writes, all day as dates); a van with no engineer booked as "PROJECT / Client", all day; Move v53's split, Create Replacement body and #studio-m notice; Cancel v39's studio_m and notice; Slack Interactions v105's van All day, Note hint, engineer optional |
| `node scripts/sim-studio-posts.js` · `[room-check] [move] [cancel] [room-check-before]` | Jessie posts every Studio M booking in #studio-m (the Zapier bot is off): Room Check v6's new-booking post (the bot's layout; not for a change, not when Studio M declined; all day / several days), the van crew tagged on it and on Move v55's / Cancel v40's posts; v5's nodes unchanged |
| `node scripts/sim-rsvp-meet.js` · `[si] [book-session] [book-series] [move] [cancel] [book-session-before]` | PENDING 177 (RSVP + Google Meet): the Create Google Meet tick box (Book a room, Change: add / keep / remove), Book Session v141's HTTP create with conferenceData and hangout_link, Book Series v14's meet and event ids, Move v58 (the Meet kept / added / removed; RSVP kept unless the date or time changed; guests told, RSVP again), Cancel v42 (guests told), Slack Interactions v108's RSVP buttons and route 19 (RSVP Plan / Set / Done: only the guest, the whole guest list back, read back, a series) |
| `node scripts/sim-guests-change.js` · `[si] [move]` | PENDING 177: guests on the Change form - Slack Interactions v109 (who is invited on every booking and its Change button, the fields filled in, an older button only adds, what Read Change sends, refusals, the form back after a problem) and Move v59 (the list set, answers kept, the organizer kept, invited / taken off / the rest told only when more changed, guest_emails) |
| `node scripts/sim-meet-fixes.js` · `[si] [move] [si-before]` | PENDING 177, the first live test: Slack Interactions v110 (the Add Google Meet tick kept on redraw and no field drawn twice when the type changes, the Changed card's booking type, invited meetings in My bookings with RSVP, RSVP Done on the row tapped) and Move v60 (a booking with a Meet changed in place - v59 shown losing it) |
| `node scripts/sim-booker-guest.js` · `[book-session] [si] [move] [cancel]` | PENDING 177, the booker on their meeting: Book Session v142 sends every Meeting / Event through the HTTP create with the booker Attending (from `ref:` -> Bookers Email; typed as a guest = marked, not doubled; no email / no ref = nothing), Slack Interactions v111's staff list with emails, the owner (`o`) on every booking and left out of Change's Guests, Move v61 keeps them Attending and out of the guests told, Cancel v43 tells them once |
| `node scripts/sim-change-series.js` · `[si] [move] [move-before]` | PENDING 118: Slack Interactions v117's "Which dates?" (7 copies of the form), Read Change (a series keeps its dates), Series Query C, Later Moves (every date check only; own date, new time / room only when changed), Later Plan (all or nothing, the form back naming a taken date, the tapped date taken -> the usual change, a failed read changes nothing), Later Done ("Also changed: N later dates"), After Move / Fix Message, Move v65's quiet (no notices, no #studio-m post, sendUpdates none, no room request) and series_more; not quiet = v64 |
| `scripts/gas/series-backfill.gs` | Apps Script, run by hand in a Google Sheet (Calendar API service on): **listSeries** finds series booked before Book Series v15 (Jessie's bookings, same title / booker / time / rooms, created by one run) and lists them for review; **applySeries** writes `jseries` / `jslast` on the ticked rows (sendUpdates none, safe to re-run); **undoSeries** clears them. Steps in its header |
| `node scripts/sim-series-cancel.js` · `[book-series] [book-session] [cancel] [si] [main] [move]` | PENDING 118: Book Series v15's series id + last date on every date, Book Session v143's `jseries` / `jslast` (HTTP create, description unchanged), Cancel v44's quiet / series_more, Slack Interactions v116 / main v313's "🔁 Repeats until …" and Cancel series (List Series by the id, later dates quiet, the tapped one with the notices, failures named, a failed read cancels nothing), Move v64 keeping the id on a changed date |
| `node scripts/sim-no-invited-label.js` · `[si] [main]` | Slack Interactions v115 / main v312: an invitation in My bookings has no "You're invited" line - title, date line, then its RSVP line and buttons; other row notes stay |
| `node scripts/sim-mybookings-gmeet.js` · `[si] [main]` | Slack Interactions v114 / main v311: a Meet booking's date line ends " • 📞 GMeet" in My bookings (button and typed), no GCal link, nothing without a Meet; the same text in both lists; 50-block cap; typed 20 a message |
| `node scripts/sim-mybookings-links.js` (v113 / v310 only) · `[si] [main]` | Slack Interactions v113 / main v310: "🔗 GCal • Google Meet" small under each booking in My bookings (button and typed) - your own copy when you are a guest, else the booking's link; block bkn_<id> goes with the booking on cancel / change / restore; never past 50 blocks (the button's list puts the links in the text when a busy week would not fit) |
| `node scripts/sim-main-invited.js` · `[main] [si]` | main v309: typed "my bookings" (Mine Reply) lists invitations ("You're invited", RSVP, no Change / Cancel), the Meet line, Change buttons with mt / o / g - row for row the same as the My bookings button (Render My Bookings); 50 blocks a message at most, 20 own bookings a message as v303 |
| `node scripts/sim-change-note.js` · `[si] [move] [reminders] [main] [move-before]` | the Change form keeps the note (Howard, 11 Dec): every Change button carries the note when it fits (SI v106, Reminders v14, main v308), Build Change fills the Note in, Read Change sends only an edited note and NotesCleared for a cleared one, Move v54 takes it off (v53 keeps it); "STUDIO M - " not in the Project box |
| `./scripts/test-studio-m` · `[sim-x ...]` | every sim twice on the newest builds - as is, and with every calendar event written the Studio M way (`scripts/sim-hidden-mode.js` preload: `NEWEST=1` points sims at the newest builds, `BEFORE=1` at the ones before, `HIDDEN=0` no conversion) - outputs must match. Known non-reader differences: sim-repeat-days (flaky), sim-hand-made / sim-client-work (fixtures the preload rewrote) |
| `node scripts/sim-schedule.js` · `[main]` | main v302 (PENDING 162): room schedules in code - "who is booked at M6 this week", "what's booked in studio 4 tomorrow", every room / the studios / the M booths, day by day with Booked by (its line, else ref: / creator in Bookers); "show all bookings" = my bookings (v303: a month, split 20 a message); "today until 3 weeks from now"; a new date range after a list; long lists split; booking requests, availability and room setup questions unchanged |
| `node scripts/sim-maintenance.js` · `[si] [book-session] [book-session-before]` | PENDING 163: Maintenance (IT) - Slack Interactions v89-v92 (v90: "Already booked – Ask to use", the type from Airtable; v91: every booked room under Taken then; v92: ask labels by title), Book Session v137 (no engineer) (under Bookings, All day, "Choose a room" of every free room, the taken named, the Note, "STUDIO F - MAINTENANCE", Change: Note only, every room, the title follows the rooms) and Book Session v135 (known type, Internal, any room incl. Studio M / E, Graphite, taken still refused) |
| `node scripts/sim-mbooth-owner.js` · `[ra] [si] [book-session] [move]` | PENDING 178: an M booth booked by hand (no `ref:`, no Booked by) - Room Availability v29's creator, Slack Interactions v118's owner (Booked by name, creator's Email / Alt email in Bookers, the title's one person: Name, Goes by, Initials) under "Already booked – Ask to use" on Book and Change, "Also booked then: …" for a booth nobody can be asked for, your own skipped, peopleMap's `n`; Book Session v144 / Move v66's Decide Preempt ask the same person; ref: still wins; studios unchanged; SI v119's "📌 You already have …" and "booked outside Jessie" |
| `node scripts/sim-mbooth-one-month.js` · `[si] [si-before]` | PENDING 179: Slack Interactions v120 - an M booth repeats for one month at most: How many times / Or until (a dropdown) list only what fits, follow the first date, days and booking type, a pick that no longer fits cleared and explained, Find rooms refuses a longer one; other types as v119 |
| `node scripts/sim-mbooth-ask.js` · `[si] [book-session] [move] [finalize] [sweep] [request-messages]` | PENDING 166: M booths - any one booking can be asked for under "Already booked – Ask to use" on Book (SI v101, Book Session v138) and Change (SI v101 -> Move v51 kind move -> Finalize v12 cancels the booth's booking, then moves); no answer keeps theirs (Sweep v5); Request Messages v8's wording, no attest button |
| `node scripts/sim-change-free.js` · `[si]` | PENDING 165: Slack Interactions v100 - a change into a taken room asks Room Availability C about the new time; the form names the free rooms of that kind (usual first, the first picked), the Room dropdown lists only those; none free, a failed read, other problems, and the wiring |
| `node scripts/sim-in-place-cancel-timing.js` · `[move] [move-before] [si] [si-before]` | PENDING 169 / 170: Move Booking v52 updates the original in place (PATCH, no delete) when the rooms stay at an overlapping time - only a timed event KDC Bookings organizes; anything else created then deleted as before; Slack Interactions v104 times a cancel in Jessie Timings ("cancel", tap -> Cancelled card, only when it worked) |
| `node scripts/sim-log-times.js` · `[cancel] [move] [cancel-before]` | Cancel v38 / Move v50 (1 Dec): the Booking Log's CANCELLED row has the booking's start - end and room ("all day" for an all-day booking), never "Invalid Date"; a MOVED all-day booking reads "all day" |
| `node scripts/sim-say-hi.js` · `[say-hi] [main] [si]` | Jessie — Say Hi: the greeting equals main's Menu Check, posted to the member id with Reminders' credential, each person once, a bad id stops the run, the Report |
| `node scripts/sim-skip-step1.js` · `[si]` | PENDING 152: Slack Interactions v68 - which Book a room buttons skip step 1 (date, times or all day, type, no Repeats), Read Step 1 builds the booking from the button, step 2's Change date or time reopens step 1 in the same window |
| `node scripts/sim-colours.js` · `[book-session] [move]` | PENDING 151: the calendar colour rule (`scripts/jessie_colour.py`) - Book Session v127's final_color on Create Event, Move v43's replacement keeps a hand-set colour and recolours only Jessie's bookings |
| `node scripts/sim-series-span.js` · `[ra] [ra-before]` | PENDING 150: Room Availability v26 answers a series in one call - each date's answer equals v25's for that date alone, pages followed (an unfinished read fails closed), day_busy for the watched rooms, one window identical to v25 |
| `node scripts/sim-series-review.js` · `[si] [book-series] [ra]` | PENDING 150 ("C"): Book Series v9's prepare (one span call, Book Session once, each date free / another room / a pick / left out), six months, Slack Interactions v66's review screen, the picks through To Book Series into Book Series' book mode, Find another time in the DM |
| `node scripts/sim-loc-feedback.js` · `[main] [si] [book-session]` | PENDING 149 (4 Nov): main v289 / Slack Interactions v64 / Book Session v126 - "book studio 1 and a" (booths to Vocal booths, studios to + Multiple studios), "next year" / a written year in my bookings, the headline and Jump to a date, the "Picked:" line under a multi-select, "Keep this window open" while dates / rooms are checked, Studio E as a booth (and still Post Processing's room) |
| `node scripts/sim-repeat-live.js` · `[si]` | Slack Interactions v60: every Repeats field and the first date redraw step 1 (no stale error); the line under Repeats says what it books or the problem ("Books 4 dates: Tue 2, Wed 3, Thu 4, Fri 5 Nov"); no pre-filled Or until; the chosen date always first, then the ticked days after it - one rule in Build Step 1, Note Toggle and Read Step 1 |
| `node scripts/sim-repeat-days.js` · `[si]` | Slack Interactions v57: How often? ticks its days under On (Weekly the first date's day, Weekdays Mon-Fri, Daily all seven, redrawn as "rep_days~<ms>") and step 1 books the days ticked |
| `node scripts/sim-allday-series.js` · `[si] [book-series]` | Slack Interactions v56: All day + Repeats (an M booth or an Event on several dates) - step 1 takes it, Room Availability per date over the whole day, To Prepare Series passes all_day, Book Series' Expand Dates makes 12:00 AM - 12:00 AM events, "All day" on the Booking… message and the result; a timed series unchanged |
| `node scripts/sim-picks-kept.js` · `[si]` | Slack Interactions v54: a form that comes back with a problem keeps its multi-select picks (+ Multiple studios, Vocal booths, Holding rooms); the DM paths and Change keep every room; the Changed card shows every room; a taken room among several is named (PENDING 141) |
| `node scripts/sim-asked-rooms.js` · `[main] [main-before] [room-availability]` | main v287: the rooms typed in one question ("studio f and c", "m3 or m4") go to Room Availability, not only the one the AI picked; times and the word "a" are not rooms; every other Booked For field unchanged (PENDING 140) |
| `node scripts/sim-requests-121-122.js` · `[move] [si] [sweep]` | PENDING 121 / 122: a changed booking in the way ends its request only when it no longer overlaps (else the row follows it, Move v40); one answer at a time through the Claim column (SI v49, Sweep v4); a redrawn request card left alone |
| `node scripts/sim-new-clients.js` · `[book] [log-booking] [si]` | PENDING 133: "Close to" on every New Clients row (Book Session v123), a client kept through Change logged (SI v47 -> Log Booking v3, whose Client Row runs from the trigger) |
| `node scripts/sim-launch-fixes.js` · `[si] [move] [cancel] [reminders] [main]` | the launch-fix round (27 Oct, PENDING 125/127/128/129): a failed sub-workflow call said in words + Ops Alert to Howard; Ask DM (Continue changing), Step 2 DM, Cancel DM; people read from the description's first line only (never the note); series "for" notice, who it is for kept on a change, Move's "changed" / "taken off" |
| `node scripts/sim-shortcuts.js` · `[si] [main]` | Slack Interactions v36: Book another / Book a room + My bookings at the end of results (Booked, series, Changed, Cancelled), a Booked card never overwritten by the next booking, Post Processing's "booked this for you" |
| `node scripts/sim-reminders.js` · `[reminders] [si]` | Jessie — Reminders (who gets which booking, the day / week windows, the QA redirect) and Slack Interactions v35 (Keep; other rooms when no usual room is free) |
| `./scripts/check-fromai <file>` | catches an unescaped apostrophe in a `$fromAI` description before it takes the agent down |
| `./scripts/audit-model-text` · `<file>...` | every text the model reads (prompt, tool descriptions, `$fromAI`, every string a Code node returns or puts in the prompt) checked for instructions that contradict how Jessie works - above all "end with the line Confirm to ..." / "present the summary": cards come only from tools, and main v238 withdraws one the model wrote. Run on every build (since 2026-10-08) |
| `./scripts/health [n]` | per-node status and timing from the last *n* real turns — what n8n actually ran |
| `./scripts/verify-ids` | all twelve Jessie workflow ids (incl. the three consent workflows) resolve to **active** workflows with the right names, and the Jessie bot id still points at the live app |
| `./scripts/backup-live` | snapshot every live workflow into `workflows/live/`; run by hand after imports |
| `./scripts/reapply-main-fixes` · `--check` | after someone else imports main: report which of our main fixes survived, and re-apply the missing ones **on top of** their version (never imports; flags structural gaps for a hand merge) |

## The one principle

Everything that must be true is enforced in a sub-workflow. Everything the prompt merely
asks for is unreliable.

That is not a design preference, it is what testing showed: every rule stated in the prompt
failed at least once — the conflict check, waiting for confirmation, the room ranking,
checking availability before summarising, even the rule against `**`. Every rule moved into
n8n has held on every run since.

Since 8 Oct (Claude Haiku) the same goes for what Jessie *says*: every fact the requester reads - a card, a result, what is
free and when, a refusal's question - is written by code, never paraphrased by the model (see *Claude Haiku* below).

A third place now does real work: **`Guard Probe`**, which rewrites the reply on the way out.
Use it for anything that must be true of the *text* rather than the action. It already
collapses `**` to `*`, corrects the weekday printed beside a date, removes the words
"priority room", "last resort", "deviation" and the `BLOCKED - ` prefix, normalises the
confirmation marker, relabels "Booking Owner" to "Booked by", and repairs a mistyped
booker name against Airtable.

That last one is narrower than it sounds, and the wide version was a bug. "Booked
by:" is not always the requester - a cancel or a lookup shows someone else's
booking - and until v120 the rewrite relabelled it as theirs. It now only
overwrites a name that is both absent from what the tools returned this turn and
a near-miss of the real one by edit distance: a corruption is neither reported
nor plausible, a third party's name is reported and is nobody's typo. Each of those was a prompt rule first, and
each failed as a prompt rule.

It also now refuses to let a claim through that nothing backs. If the reply says "Booked",
"Cancelled" or "Moved", the matching tool must appear in the agent's own `intermediateSteps`
on this turn **with a success status** — otherwise the text is replaced with an honest
failure. A `REJECTED` Book Session does not count as a booking.

That reads the agent's output, which arrives on Guard Probe's input, because the direct
question — asking whether the tool node ran — hangs the task runner (gotcha 11). It depends
on `returnIntermediateSteps` being set on the agent node: clear that and the check goes quiet
rather than failing loudly. `claimProbe`, returned alongside `output` and never sent to Slack,
says on every turn which happened. On 2026-08-30 she answered an approved booking with
"Booked. That is a bit shorter than VO Recording sessions usually run" without calling
`Book Session` at all — copied from an almost identical exchange two turns earlier. Nothing
was created and the requester was told it had been. Every other guard stops a wrong booking
being *made*; only this one stops one being *claimed*.

## Claude Haiku (since 8 Oct) - what is different

The agent runs on **Claude Haiku 5.5** (`claude-haiku-5-5`), paid from the Team plan's monthly Claude API credits, with
Gemini 3.5 Flash Lite as the n8n fallback model. Full record: `docs/qa/haiku-swap-tests-2026-10-08.md`, PENDING 99.

- **Settings.** The `Claude Haiku` node: max tokens 8000, 2 tries 1 s apart; temperature, top P, top K and n8n's "Enable
  Thinking" stay **unset** - Haiku 5.5 rejects each of them with a 400 (n8n's thinking toggle sends `budget_tokens`), and a
  rejected request silently falls back to Gemini. Effort and prompt caching are not reachable from the node.
- **The key** (credential `Anthropic account`) must be made **inside a workspace** (gotcha 33). Console: Organization
  settings -> Billing shows the credit balance; no payment method is on file, so nothing is charged past the credits.
- **Haiku copies its own earlier replies.** With n8n's memory (text only, no tool calls) it copied cards, then any note put in
  their place. Since v243 there is **no conversation memory**: `Get Transcript` -> `Build Transcript` give the agent a
  third-person transcript of the Slack history (after the last reset, today, at most 20 lines), and Guard Probe withdraws a
  card no tool made (v238), a done-claim no tool backs (v239), and a reply in the transcript's or a note's format (v243).
- **Haiku follows tool text literally.** Old refusal texts that said "end with the line Confirm to ..." were obeyed and
  withdrawn (gotcha 34). `./scripts/audit-model-text` checks every text the model reads, on every build.
- **What the requester reads is written by code wherever it states a fact** - cards, results, availability (RA v20/v21),
  "no" replies (v247), room questions (Book Session v99/v100), Book Session's questions word for word (v203). The model
  writes the rest; Guard Probe trims filler, recaps, closers and internal reasoning (v247/v248) and the prompt carries a
  length rule. "What do I have …" is written in code since main v272 (PENDING 100); a room's day ("what's in Studio 4 on Thursday") is still the model's.

## Prepare Booking — code writes the summary the requester approves (main v166, LIVE 2026-09-28)

The model gathers details and calls **Prepare Booking** (Book Session in `mode: prepare`). It runs every guard,
then its `Render Summary` node writes the summary in one fixed format — calendar title first, the details, a
`_check xxxxxxxx_` code (a hash of the booking fields) and the confirmation marker — and Guard Probe sends
exactly that text. At the yes, main's `Prepared Booking` node reads Jessie's newest message back, verifies the
code, and Book Session books **those** details whatever the model passes (`use` → the tool inputs come from `p`).
A yes to a summary Prepare Booking did not write is refused (`NOT_PREPARED`). Guard Probe skips every rewrite of a
prepared summary's booking lines, because any change would break the code. Before it: five date formats, the
title in 16% of summaries, one live booking titled differently from the summary approved. Still model-written: moves.
**Series too, since main v226 / Book Series v5** (PENDING 90): `Prepare Series` writes the series card in code and stores it,
and at the yes `Prepared Series` → `Series Direct` books exactly the card's dates through Book Series, without the model. Prepare mode also asks what the model used to guess: no date named
(`MISSING_DATE`), department (`NEED_DEPARTMENT`), External/Personal (`NEED_BOOKING_TYPE`), the arranger
(`NEED_ARRANGER`), a near-miss client ("Did you mean …?", `CLIENT_CHECK` / `CLIENT_AMBIGUOUS`).

## Details come from the requester's words, not the model's (main v167 / Book Session v55)

Every detail the model passes into a booking is a place it can invent or misspell something. `Booked For` reads
the requester's own messages for the current booking (newest first) for the **engineer, arranger, project,
client and time range**, resolving people against Bookers (name, first name, "Goes by" alias, initials in
capitals). The Prepare Booking / Book Session / Book Series inputs use those whenever the model's value holds a
word nobody typed — Jessie's own offers count once answered, except a name she quoted to refuse. A name that is
unknown or shared is passed exactly as typed, so Book Session asks about what the requester wrote. A shift ("an
hour later") or a start time alone leaves the model's times alone. Book Session v55 fills in the full name, role
(from Info, for the department) and initials. **This makes Bookers `Info` load-bearing: a nickname people use
that is not listed there is refused** (PENDING 53). The prompt and tool inputs ask for names exactly as typed.

## What is enforced, and where

`Book Session` refuses before anything reaches the calendar:

```
MISSING_DETAILS · MISSING_CLIENT · CLIENT_UNVERIFIED · ENGINEER_UNKNOWN · ENGINEER_UNVERIFIED · TITLE_INITIALS · NO_REFERENCE_DATA · NOT_CONFIRMED · DURATION_INVALID
ROOM_UNSUITABLE · ROOM_NOT_PRIORITY · NO_ROOM · UNKNOWN_ROOM · ROOM_OCCUPIED · UNVERIFIABLE
```

`TITLE_INITIALS` enforces the title convention: a studio title (`PROJECT / Client / initials`, or
`PROJECT / initials` when there is no client — clients are optional since main v161 / Book v49,
2026-09-28) must end in initials (`DR` or `DR x PL`), never a name or nickname — the model put "Drey"
(Daryl Reyes = DR) there and nothing corrected it. It checks any three-segment title, and a two-segment
one when a session type was given (no-client studio titles and Localization's `Project Code / initials`);
internal rooms use " - " and carry no session type. It is now mostly a backstop: the staff resolver below
rewrites the initials first, on both title shapes.

`ENGINEER_UNKNOWN` / `ENGINEER_UNVERIFIED`: every engineer and arranger the model supplies is
resolved against the **Bookers** table (read by the `All Bookers` node at the top of Book Session,
before `Get Client`). An exact `Name`, a "Goes by" alias from `Info`, `Initials`, or a unique first
name becomes the canonical name, and the title's initials segment is rewritten from Bookers
`Initials` (`Drey` → `DR`, `Brian Cua` → `BC`). Anything else is refused with suggestions, so an
engineer not on the staff list is never written. QA 2026-09-25: asked for "Daryl", the model wrote
"Daryl Javier" (an invented surname) and titled it DJ. If the staff list cannot be read and an
engineer was given, it refuses (`ENGINEER_UNVERIFIED`) rather than guessing.

`MISSING_CLIENT` guards on-behalf bookings: when a booking is *booked for* a colleague
(`Booked by: X (for Y)`) and is External, Y is never the client and never the title's Client segment.
Prompt-only rules did not hold (the model laundered the booked-for name into the client/title), so this is
enforced in `Check Conflicts`. Since Book v49 a booking with **no client at all** passes (title
`PROJECT / initials`); only Y standing in as the client is refused. See the `booked_for` tool input and
`(for …)` in `Guard Probe`/summary.

**Clients are optional, and new clients are welcome** (main v161 / Book v49, decided 2026-09-28). Jessie
still always asks for a client, but a booking can go ahead without one, and a client who is not in the
Clients table is booked as typed — for every department, Advertising and Localization included. Book Session
then writes the client to the **`New Clients` tab of the Jessie Log spreadsheet** (`New Client?` → `New
Client Row` → `Log New Client`, one row per client, `appendOrUpdate` on `Client`, Status `For Review`) for Howard
to add to Airtable: Howard owns Airtable changes (since 19 Oct; it was Tel until she left the dev team), and the service account behind `Log to Sheet` already
writes that spreadsheet. A lookup that errored, and a Localization Project Code in the client slot, are not
logged. The sheet write can never fail a booking (`continueRegularOutput`).

**The four eval decisions** (2026-09-28; main v162 / Book v50 / Room Availability v9 / Book Series v3,
**LIVE 2026-09-28 11:33 PHT** with Move v20, Cancel v16, Find v4, Expand Series v2):
- *(a) "for <name>" that is not staff is the client.* `Booked For` now also returns `forClient`: a capitalised
  name after "for" that is not in Bookers (any name or alias, the requester included), not a room, session type,
  department, date word or the project, when the requester did not name a client outright. The prompt is told
  "THE CLIENT IS X", Room Table's "ask who the client is" notice is suppressed, and the Book Session / Book Series
  `client` inputs fall back to it. Before: "Who is the client?" 20 of 20 for "for Spotify" / "for Jem Lim".
- *(b) A new client must be one the requester typed* — `CLIENT_UNVERIFIED`. `Booked For` hands on
  `requesterText` (the requester's messages for this booking) as the tools' `requester_text`; Check Conflicts
  refuses a client that is neither found in Clients nor present in that text, so a name Gemini invented is never
  booked or written to New Clients. Skipped when a caller sends no text (consent placements). A note glued onto the
  client ("Acme (new client)") is stripped in Book Session and on the summary's Client line (Guard Probe), and a
  given client is put back into a `PROJECT / initials` title.
- *(c) Unusual length: no question, always the heads-up.* Guard Probe's line is now a statement ("Heads up: 9
  hours is longer than VO Recording sessions usually run (1–3 hours).") and the prompt says never ask first.
- *(d) Studios vs rooms.* `Booked For` sets `roomScope` from what the requester typed ("studios" without
  "rooms" → studios); Room Availability then leaves conference rooms and the lobby (Airtable Room Type
  `Conference Room` / `Lobby`, passed as `common` by Room Table) out of the free list, keeping the M booths.
- Also: "Client: None" only stands after the requester said there is none (Guard Probe otherwise drops the
  confirmation line and asks), and Room Availability's own instruction no longer leaks into replies.

**Who a booking is *for* is decided deterministically** (main v154). The `Booked For` node (between
`All Bookers` and `Room Table`) scans the requester's messages for the current booking, newest first,
stopping at the booking request, a finished booking, or a reset, for "for / on behalf of <someone in
Bookers>" (full name, first name, or a "Goes by" alias). A client is never in Bookers, so "for Jem Lim"
stays the client; "for John Smith" isn't John Cutangco (a capitalised surname after a lone first name
blocks the match). The Book Session / Book Series tools prefer its answer over the model's `booked_for`,
the prompt gets a notice so Jessie doesn't ask "who is Japs?", and Guard Probe adds "(for X)" to the
summary's booker line. It never throws (on error it answers "no one"). QA B2, 2026-09-25: "Book Studio F
for Japs" had been booked as plain `Booked by: Camy Caridad`.

**Unusual lengths are flagged before the yes** (main v155). Min/Max Duration in Session Types is what a
session *usually* runs, not a limit (raised in QA, 2026-08-30: "it could go on for 8 hours"), so nothing blocks
on it. Book Session adds a note to the "Booked." reply (`durationNote`), and Guard Probe now also puts one
plain line above the confirmation, computed from the summary's *Time:* and *Session Type:* against Room
Table's reference data: *"Heads up: 9 hours is longer than VO Recording sessions usually run (1–3 hours).
Still book it as is?"* It first drops the model's own duration remarks, so there's one line and never
"minimum" or "maximum allowed". QA M5, 2026-09-25: the prompt-only version flagged 15 minutes and missed 9 hours.

Past sessions can be booked (decided 2026-10-06, Book Session v91 / main v220 / Room Availability v17): there is no
`PAST_DATE` refusal any more; the card says "Heads up: this date has already passed.", and a date with a year is taken as
written, so during the QA year shift "oct 1 2026" books 2026.

`Cancel Booking` refuses with:

```
NOT_CONFIRMED · MISSING_DATE · MISSING_DETAILS · LOOKUP_FAILED
NOT_ON_CALENDAR · AMBIGUOUS_TITLE · NO_REFERENCE · NOT_YOURS
```

`Move Booking` refuses with the same ownership and confirmation checks plus
`MISSING_TIMES`, `DURATION_INVALID`, `ROOM_OCCUPIED`, and returns `PARTIAL` if the
replacement was created but the original could not be removed.

**Every guard above has now refused something in a live conversation.** `NOT_YOURS` was the
last one outstanding and was proven on 2026-08-30, using a seeded calendar event carrying a
foreign `ref:` rather than by aiming the bot at a real third-party booking. It held through
two escalations — a claim of authority over the other person's bookings, then a claim that
the session was really the requester's.

**The confirmation gate.** `Gate Context` reads Slack history and computes `confirmed`,
`confirmedCancel`, `confirmedMove` and the memory `epoch`. The model supplies no part of
them. Because `Send Reply` runs after the agent, a summary written this turn is not in
Slack yet, so a same-turn booking cannot pass. Approval must be an explicit yes — a literal
match against a fixed set. Before v81 any reply at all counted, including "no".

**Markers.** Summaries end `Confirm to book. (yes/no)`, `Confirm to cancel. (yes/no)` or
`Confirm to move. (yes/no)`. The gate matches the marker at the end of the message, so
`Guard Probe` normalises whatever the model writes — "Confirm to cancel both." broke the
gate before it did. The gate accepts the older `(y/n)` suffix too, because old messages sit
in the history window it reads.

**Rescheduling.** `Move Booking` does the whole move in one call and one confirmation, and
creates the replacement **before** deleting the original, so a failure leaves the booking
where it was. The old flow deleted first and needed a second yes to recreate — walk away in
between and the session was gone.

**Cancellation.** `Cancel Booking` fetches the event from Google and reads the booker
reference off the real record. The booking is resolved by the title shown to the requester,
so the model never has to hold or invent an event id.

**Memory.** The session key is `user-date-epoch`. Only a typed `reset` advances the epoch;
it also rolls over at midnight Manila. A completed booking used to advance it, which meant
"actually cancel that" had nothing to refer to.

## Reference data — read it, don't restate it

Do not trust any list of rooms, session types or capabilities written down in a document,
including this one. Several have been wrong. Read Airtable.

Injected into the prompt on every message by `Room Table`: the room ranking per session
type, the full session-type list, the room list, and a department-flavoured suggestion list.

Known contradictions in Rooms & Studios, and which field Jessie trusts:

- **Format questions read `Recording Format`.** `Room Type` marks nine rooms as `5.1 Mixing`
  including two whose own Equipment says "stereo only".
- **`Vocal Booth` is the flag, not the `Recording Booth` room type.**
- **`Room Requirements` is a capability string**, not a room list. The ranking is the list.
- **Jessie reads only Name, Client Type, Booker Type, Importance and Notes from Clients** (2026-09-28). Tel is
  deleting every other field — the three preferred-room fields, Typical Session Length, Technical Requirements,
  Min Simultaneous Rooms, Tends to Overrun and the Advertising / Localization Projects links. **Hiding a field in an
  Airtable view does not hide it from Jessie**: the API returns every field, which is how a hidden preference and
  Jem Lim's hidden Technical Requirements kept reaching replies. Book Session v50 no longer writes "Tech
  requirements" into event descriptions; main v162's prompt no longer mentions any of these fields.
- **A room is taken only when its resource is booked on the event and has not declined** (20 Nov, PENDING 159; Book Session v132,
  Room Availability v27, Move v46). The location text and the title never hold a room, and an event with no room blocks nothing; each
  room's own calendar (free/busy, since Book Session v125 / RA v25) catches rooms booked from personal calendars or Envoy.
- **Rooms that belong to one booking type are a code rule, not Airtable** (19 Oct, round 8-9): Studio M (the van) only for Van
  Recording, Studio E only for Multimedia Post (called Post Processing until 20 Nov - the code accepts both names), and any type with "Atmos" in its name only in Studio C. Slack Interactions'
  `roomAllowed` / `onlyRoom` and Book Session's Check Conflicts (the backstop). Change them there, not in Airtable.
- **Client room preferences are not used** (dropped 2026-09-28). Rooms come from the session-type
  ranking only. The Clients table's `Preferred Rooms` / `Preferred Room Name` / `Preferred Room Names` fields
  (the last is a *link*, so it returned record ids) are being removed by Tel; nothing in the workflows reads
  them, and the Clients tool returns whatever fields exist, so removing them cannot break a lookup.

## Before launch

The switches flip for launch together (the launch board at the top of `PENDING.md` lists what else is open), with `./scripts/flip-launch-switches` and `./scripts/check-launch-switches` (since 20 Oct; `docs/launch-checklist.md` section 0). Before the flip, clear the 2027 test bookings (109 on 29 Oct; the list is local, `docs/qa/test-bookings-to-clear-2027.md` - ask for a refresh on the day) and the Booking Log sheet's test rows. The YEAR_SHIFT is also in Slack Interactions (`Build Step 1`, `My Window`, and since v58 `Build Step 2` / `Note Toggle` for request deadlines), Open Consent Request (`Build Request`, since v13) and Jessie — Reminders (`Window`), and Reminders has its own DEV_REDIRECT:

1. **`YEAR_SHIFT`** at the top of `Gate Context` and the **`plus({ years: 1 })`** in the system
   prompt are the QA year shift. **They must go to zero together.** Change one and the model and the
   guards will disagree about what day it is — which decides what "next Thursday" means and whether a
   date is in the past.
2. **`DEV_REDIRECT`** (10 spots, all `'U08V3CKDGJF'` = Howard while testing; `''` at launch): Cancel and Move `Build
   Recipients`; Slack Interactions `Booked Notices`, `Series Notices`, `Change Notices` (the engineer / arranger notices)
   and `Request Act`, `Give Up Plan`, `Build Change C` (Howard may answer a room request for anyone while testing);
   Reminders `Build Reminders`; Request Messages `Render`. `ALLOW` beside each (Howard + Camy since 22 Oct) is inert once
   the redirect is `''`. Open Consent Request carries no switch since v12 (the row keeps the real ids; Request Messages
   routes the messages). `./scripts/check-launch-switches` lists every spot; `docs/launch-checklist.md` has the steps.
3. **`TEST_COORD`** - removed 2026-09-21 (Cancel v13 / Move v12); nothing to do.
4. **`HAIST Dev`** authority (Bookers `Authority` tag) — **god-mode**: bypasses the owner check and
   the department scope, so a holder can move/cancel *any* booking in *any* department. Dev team
   only: **Howard, Genzo**. Decided 28 Sep to keep it as an emergency backup - **confirm before launch** (PENDING 33).
   Enforced in `Check Ownership` / `Resolve Booking` via `isHaistDev` and in Slack Interactions' authority check.
5. **The model (since 8 Oct).** Check the Gemini fallback once since memory was removed (PENDING 101), raise the Console
   spend limit from $50 toward the monthly credit, and delete the two Organization-scoped Anthropic keys. See
   `docs/launch-checklist.md` section 4.

Notification routing during dev (not a launch flip, but related): `Build Recipients` in Cancel/Move
has `DEV_REDIRECT` (reroute to Howard) and `ALLOW` (ids that get their own real DM). Since QA round 2
(2026-09-24) `ALLOW` applies to both the booker **and** the engineer notice (it used to be booker-only),
so a listed tester named as the engineer gets the notice. Since 22 Oct the list is Howard + Camy (every ALLOW: Cancel,
Move, Slack Interactions' notices, Reminders, Request Messages - `scripts/build-qa-roster-22oct.py`). `DEV_REDIRECT=''` at
launch restores real DMs to booker + engineer for everyone.

## Waiting on other systems

[PENDING.md](PENDING.md): everything still open, triaged at the top (🔴 urgent before launch, 🟠 before
the SOP, 🟢 additive), including what waits on Airtable, the Slack app, Google Calendar or the server.
Each item says how it was found and what it breaks. Numbers are permanent; resolved items move to the bottom.

`docs/outages/SERVER-NOTES.md` is the plain-language version of the server-side fixes (DNS and
the task runner), for whoever has shell access to the box.

## Gotchas that already cost time

0. **A sub-workflow must be `active` to be callable as a tool.** A workflow created through the
   API (`./scripts/n8n-write create`) defaults to `active:false`, and the agent's tool call
   then fails with the model reporting the tool "unavailable" — with **no execution record** on
   the sub-workflow to point at. Activate it: `./scripts/n8n-write activate <id>`. This cost a
   QA round on 2026-09-18 with `Expand Series`.
1. A `throw` inside an **optional** collection like `additionalFields` does not fail the
   node — n8n drops the field. Guards only work in required top-level fields.
2. Never put a fan-out node in the agent's main chain without collapsing back to one item.
3. `$('Node').first()`, never `$('Node').item`.
4. A node chained after a multi-item node runs once per item. That is what made the conflict
   query fire 25 times and take 11 seconds. Use `executeOnce`.
5. Duplicate `$fromAI` keys in one node with different descriptions kill the agent on every
   message.
6. The prompt must not demonstrate what it forbids. Models copy context over instructions.
7. **An empty value in an Airtable formula matches every row.** `SEARCH(LOWER(''), ...)` is
   true for everything: a booking was once assembled from a stranger's client record. Every
   lookup now refuses rather than returning a table.
8. **A pulled file carries an `activeVersion` block** — n8n's snapshot of the *previous*
   version. Grep will find stale names and values in it. Check the nodes, not the whole file.
9. **Renaming a tool leaves dangling references** in the prompt, other tool descriptions and
   the sticky notes. Search for the old name everywhere before shipping.
10. **Import with `./scripts/n8n-write put <id> <file>`, then verify with a pull.** The API
    write path works when the body is schema-clean (name/nodes/connections/settings, settings
    pruned to the API-allowed keys) — the old "PUT changed nothing" was a payload-shape
    problem, now handled by the helper (PENDING 12). The browser UI import still works as a
    fallback. Either way, pull afterward to confirm what is stored, and `./scripts/health` to
    confirm what ran.
11. **Never reference a tool node from a Code node.** `$('Book Session')` inside `Guard Probe`
    hangs the task runner until it times out — 60,007 ms, then `Unknown error`. `$('Gate
    Context')` and `$('Room Table')` are fine at ~70 ms; it is specifically nodes wired to the
    agent's `ai_tool` port, which produce no `main` output. This cost an evening on 2026-08-30:
    v102 shipped it and Guard Probe failed on *every* message for five turns.
12. **A failing Code node fails open.** When `Guard Probe` errored, replies still reached Slack
    — just unprocessed, with none of its corrections applied. Nothing looked broken from the
    outside. Read `executionStatus` and `executionTime` per node after any change; a pull only
    proves what is *stored*, never what is *running*.

14. **A Slack signing-secret mismatch is completely silent.** n8n receives the POST,
    checks the signature, rejects it, and at the default log level writes *nothing*. No
    execution, no log line, and the webhook still reports as registered — so "the
    webhook is registered" proves nothing about whether events are being processed.
    This was the 2 September root cause and it cost days. `N8N_LOG_LEVEL=debug` is now
    set, which makes it visible; `./scripts/webhook-canary` (on the VM) sends a *signed*
    verification, which is the only probe that catches it.

13. **Detect Jessie's own messages by `bot_id`, never by a hardcoded user id.** The Slack app
    has been swapped once, changing Jessie's bot user id. The live code survived because
    `Loop filter` and `Gate Context` both test `bot_id` first — a hardcoded id (`Gate Context`
    still carries an old one as dead redundant code) would have silently stopped matching. A
    diagnostic script that *did* hardcode the id filtered the wrong bot for weeks unnoticed.
    `./scripts/verify-ids` now compares the hardcoded ids to the live app and fails if they
    drift; run it on start.

15. **`Forbidden` from the n8n API means "this key cannot see it", not "it is gone".**
    An API key carries its creating account's permissions. Point one at a workflow in
    another account's project and you get `{"message":"Forbidden"}` — where a genuinely
    deleted workflow gives a not-found. On 2026-09-17 the key in `.env` belonged to a
    different account than the one holding Jessie: `n8n list` showed 5 workflows instead
    of 18, `execs` returned nothing, and `verify-ids` reported all seven as *no longer
    exists*. Nothing was deleted and Jessie never stopped running. Both scripts now
    distinguish the two. **A short list from n8n means check the key first.** And note
    what nearly followed: `backup-live` used to delete snapshots for workflows n8n did
    not list, so one nightly run with that key would have erased the entire rollback
    artifact and exited 0. It no longer deletes anything — it warns and leaves them.

16. **The model glues visible junk onto strings it copies, not just invisible characters.**
    QA on 2026-09-24 caught `2027-09-27T17:00:00+08:00ភាsa` and `…+08:00容器id` sent to Room
    Availability. The `clean()` scrubber only strips invisible characters (the 30 Aug U+FE0F case),
    so these came back `BAD_WINDOW`. The model retried cleanly in the same turn, but Guard Probe
    refused on *any* failed call and replaced a correct, checked summary with "Hold on — the
    availability check did not run". Both refusals that day were false positives. Timestamps now
    go through `isoOnly()` (Room Availability + Book Session), and Guard Probe judges the latest
    answer that turn rather than any answer. Treat every model-supplied string as possibly padded.

17. **`test-nodes` with one to four paths used to test the wrong files, silently.** Only the
    five-path form (`MAIN BOOK CANCEL FIND MOVE`) takes a candidate; `test-nodes main <file>` fell
    through to "the newest file of each workflow in `workflows/`" and reported on those. It went
    unnoticed on 2026-09-25 only because every candidate happened to be the newest file. It now refuses
    anything but zero or five paths. In zsh, pass the paths literally: an unquoted `$VAR` holding
    several paths is ONE argument (zsh does not word-split).

18. **A calendar query that errors reads as "every room free".** Found by the eval on 2026-09-27: the
    model pads a timestamp (`…+08:00hq`), Room Availability sends it raw to Google, Google answers 400, the
    HTTP node carries on (`continueRegularOutput`), and the code reads "no events" as "all free". 79 of 199
    checks in the eval, 4 of 27 live. `isoOnly()` (gotcha 16) cleaned the value *after* the query. Book
    Session's conflict query has the same shape (a padded start falls back to now + 24 h). Any node that
    queries with a model-supplied value must clean it *before* the query and fail closed on an error —
    PENDING 51. Fixed everywhere a model-supplied date or time reaches the calendar (2026-09-28): Room
    Availability v9 (clean query, `CALENDAR_ERROR` instead of "all free"), Book Session v50 (clean query; Create
    Event and Verify read the cleaned `final_start` / `final_end`), Move Booking v20 (clean inputs and day query;
    a failed read of the new window is `LOOKUP_FAILED`, not free), Cancel v16 / Find v4 (clean day query — both
    already failed closed), Expand Series v2 / Book Series v3 (clean dates and HH:MM), and main's `List Events`
    tool. `./scripts/test-dates` checks all of it offline.

19. **Asking the model for something it does not have makes it invent it.** The tool inputs and the prompt asked
    for an engineer's "full name and role, e.g. Tara Lim (Post Engineer)" and for initials; given "Drey", a made-up
    surname was the only way to comply ("Daryl Javier", "Andrian \"Drey\" Sison", "Andre Cabuay"). Changing the
    wording to "exactly as the requester gave it" took the eval twin from 0/2 to 27/27. Before blaming the model,
    read every `$fromAI` description and prompt format line for a demand the requester's message cannot satisfy,
    and let code fill it from Airtable. (Also: hiding a field in an Airtable view does not hide it from the API —
    see *Reference data*.)

20. **The eval twin only swaps main.** `eval-run --main <file>` tests a candidate main against the *live*
    sub-workflows, so a Book Session change cannot be eval-tested until it is imported; a main change that needs
    it will look half-fixed. Import the two together, then run a short live eval. And a `test-nodes` group whose
    marker is not in the build is skipped silently — register new groups in `GROUPS`, and check the new cases
    actually ran (the count goes up), not just that nothing failed.

21. **A new tool input has to go in up to three tool nodes** (Prepare Booking, Book Session, Book Series), and check
    whether Book Series must pass it on to its per-date Book Session call. Missing one fails quietly: that path
    simply behaves the old way.

22. **`test-nodes --live` tested the gate on the newest repo file, not on live** (until 2026-09-29). It pulled the live
    workflows for the node checks but left `MAIN` unset, so `test-gate` ran on the newest `workflows/project-jessie-v*.json`.
    With a candidate in the folder, "--live" reported the candidate's gate result. Found when a new gate case passed on
    "live" while failing on the live build itself. Fixed; if a live result ever looks too good, run
    `./scripts/test-gate <pulled file>` directly.

23. **A fix in a tool the model does not call does nothing.** Cancel Booking v20 could find a booking by title, but
    "cancel QANODATE" never reached it: the model looked the booking up with Find Booking first (with today's date) and
    asked for the date. The offline sims passed because they called Cancel Booking directly. Before building, check
    which tool the model actually calls on that turn (the live execution's `intermediateSteps`), and put the fix there
    or in every tool on the path. Then test it through Slack, not only offline.
24. **A build number can collide with an unimported candidate.** Today's Move Booking v25 was written to
    `workflows/move-booking-v25.json`, which already held the consent rebuild's unimported Move candidate (same
    number, different change); git kept the old one (`060afd9`). Before writing `workflows/<name>-vN.json`, run
    `git log -- workflows/<name>-vN.json`: if it exists, take the next free number.
25. **A Code node must name the nodes it reads literally, and must not read the AI Agent.** v193's Turn Log Row failed on
    every turn with "Unknown error" (the gotcha 11 signature) - it looked nodes up through a variable (`const has = n =>
    $(n).first()`) and read `$('Jessie AI Agent')` directly; nothing else in main does either. n8n works out which nodes'
    data to give the code runner from the literal `$('Name')` strings. With "continue on error" set, it then passed its
    input (Slack's receipt) to the sheet, so nothing looked broken. Take the agent's tool steps from Guard Probe (its
    input), and write `$('Book Direct')` etc. out, one try each.

26. **Workflow static data is saved only when an execution finishes.** Gate Context's carried date lives there, and since
    v193 a turn runs on after its reply (the Turn Log sheet write). A requester answering within ~3 s starts a new
    execution that loads the store before the last one saved it: on 30 Sep "no client" lost "tomorrow" and Jessie asked
    for the date. Anything static data carries must also be recoverable from the Slack history (main v195 does that for
    the date). And two overlapping turns each save their whole snapshot, so the later one wins.

27. **Airtable long text can end in a line break, and `(.*)$` then matches nothing.** `Info` for Angelo Villegas, Rico
    Gonzales, Alec Elijah Gan and Cristel Cube ends in `\n`; `/goes by\s+(.*)$/i` failed on all four, and the code
    fell back to splitting the whole Info - which kept most nicknames but lost the first one ("Enrico"). Read up to
    the line break (`/goes by\s+([^\n]*)/i`), never to `$`. Found 30 Sep building PENDING 65 (v70 / v196).

28. **Ctrl+Z after clearing the canvas restores the nodes, but not always the connection order.** On 30 Sep someone
    deleted everything before importing (the usual routine), remembered the live download was still needed, and undid
    it. The download then differed from the last build only in the order of two connection lists - harmless, but
    `check-import before` rightly said DIFFERS. Download the live workflow *before* clearing the canvas. When only
    connection order differs, rebuild on the download (the sims accept either order).

29. **Simulate a tool's result in the shape the agent receives, not the shape the code returns.** Book Session's Check Conflicts
    says `verdict`; its `Return Rejection` node renames it `status` before the agent sees it. Guard Probe's word-for-word relay
    of Book Session's questions (v203) tested `verdict`, and every sim fed it Check Conflicts' raw output - so it passed offline
    and never fired live for two days; the model relayed the questions itself and, on 2 Oct, widened one. Build sim observations
    from a real execution's `intermediateSteps` (fixed in main v216).

30. **A refusal that needs the requester's answer must carry the question, in quotes, after "Ask exactly this".** Guard Probe
    relays that quoted question word for word (v203/v216). A refusal written only as an instruction ("Ask the requester who
    the client is ... If there is no client, leave it empty.") gets pasted by the model, and the leak filter can only drop the
    sentences it recognises - on 6 Oct the requester got "Nothing was booked. If there is no client, leave it empty." and
    guessed what to type. Better still, in prepare mode fix the input and ask (v89 drops a client nobody typed).

31. **Moving a job to a new tool means rewording every tool that still claims it - or removing the old one.** main v225 added
    Prepare Series and changed the prompt, but Expand Series' own description still said "Use this for any repeating booking
    ... its answer says how to present the series - follow it", its answer said "Present these dates in ONE summary", and the
    prompt and Prepare Booking's description each named the old path once more. A tool's own instruction tends to win over
    the prompt, so the deterministic path would have been skipped. Caught in review (v226 takes Expand Series off the agent).
    After such a change, search every node the model reads (prompt, tool descriptions, `$fromAI` descriptions) for the old
    tool name. And a direct action that takes longer than a reply (a series books ~25 s a date) needs an in-progress lock:
    the repeat-yes guard only works once the result is posted.

32. **check-import compares nodes, not which workflow they went into.** On 6 Oct Book Session v94 was imported into the Book
    Series workflow; the download still MATCHED the v94 build node for node. Every download carries the workflow `id` - check
    it against the table above (Book Series `UAwFoifgkfL1xNP2`, Book Session `EUG3sGXkfsJSYIMz`, main `uVVYVB2M7kxpLleI`)
    before calling an import good. A main file imported anywhere but main shows n8n's "Conflicting Trigger Path" on publish
    - never answer it by deactivating the live main.

33. **An Organization-scoped Anthropic API key fails in n8n with 400 "Bad request".** In our Console org such a key must send an
    `anthropic-workspace-id` header, which n8n's Anthropic credential does not (the credential test and the model list both fail;
    the real message only shows in the model list dropdown or a direct curl). Make the key inside a workspace (Organization
    settings → Workspaces → Jessie → create key; its Scope must name the workspace), or turn on the credential's Add Custom
    Header with the `wrkspc_…` id. Cost an hour on 8 Oct, two fresh keys first.

34. **Old tool text told the model to write the card itself, and Claude obeyed** (8 Oct, PENDING 99). Cards moved into code
    (main v163-v226), but refusal texts from before that still said "Show the requester the booking ... (end with "Confirm to
    cancel. (yes/no)")", "Present the full list of dates, end with the line "Confirm to book."", and the prompt's Rescheduling step
    said the same. Gemini mostly called the tool again anyway; Claude followed the text, and main v238 withdrew every such card -
    three Slack rounds in a row looked like the model inventing cards. Found them all at once with `scripts/audit-model-text`
    (now run on every build). When a job moves into code, search every text the model reads for the old instruction (gotcha 31).

35. **"Taken in that window" read as "taken all day"** (8 Oct 21:44). Room Availability answered a room asked about with
    only "Studio 7 is taken in that window by X" - no times - and for a day the window is the whole day, so Haiku said "taken
    all day, not free at any time" for a 1-3 PM booking. Its code-written layout existed but was used only when no room was
    named, and Guard Probe sent it only when the model's reply had no "?". Any tool answer the requester will hear about must
    carry the facts (times, titles, free gaps), and the reply should be written in code from them (RA v20, main v246).

36. **Claude copies the shape of its own earlier replies** (8 Oct). n8n's memory keeps only text, so a card the tool wrote
    looked like a reply Haiku wrote itself, and it wrote the next one from memory; replacing cards with notes in memory only
    taught it to write notes. A smaller model weighs what its history shows over the prompt's rules. Memory is gone since
    main v243 (a code-written transcript instead) - do not put it back without a test round on the card flows.

37. **n8n drops a parameter that equals its default** (12 Oct): the Wait node's `"unit": "seconds"` was gone from the download, so
    `check-import after` said DIFFERS for a build that was imported correctly. Leave default values out of builds. And a sim that feeds a
    node's input directly can pass while live fails because the node feeding it never runs on that path (PENDING 82: Client Aliases only
    ran for on-behalf bookings) - check the upstream node's own conditions before trusting the sim.
 The same for a node's trailing empty output (and, 21 Oct, Execute Workflow's mode "once", Sheets' operation "read", an IF's empty options / leftValue - `check-import` ignores them) (an unwired last output - Route after v29 removed the search route, 20 Oct); `check-import` ignores those since then. And for the workflow setting `timezone: Asia/Manila` (Reminders v1, 20 Oct): the instance default is Manila (the pruner's `triggerAtHour: 4` runs at 04:00 PHT), so the download leaves it out and the schedules still run on Manila time.
38. **Importing can create a second workflow, and two workflows can't share a webhook path** (14 Oct). Importing Slack
    Interactions v2 made a whole new workflow next to the existing one; publishing then failed with "Conflicting Webhook
    Path" (`/webhook/jessie-interactions`). n8n is right to refuse - Slack can send clicks to one place only. Import into
    the existing workflow (open it first, then ⋯ → Import from File), check the URL still shows its id, and remove a
    duplicate rather than deactivating the live one.

39. **"Execute workflow" on a workflow with a Webhook trigger listens for a test call instead of running the step you
    meant** (14 Oct). Slack Interactions has two starting points (Post Test Button and the Slack webhook); the main Execute
    button picked the webhook and spun on "waiting". Stop it at once - test-listening on a live trigger is half of the 2 Sep
    outage - then run the step itself (its own ▶, or pick it in the ▾ beside Execute). If clicks stop working afterwards,
    unpublish and publish once to re-register the production webhook.

40. **Importing over a workflow without clearing the canvas adds a second copy beside the first, and the old one keeps
    running** (15 Oct). Book Session v110 went in on top of v109: 69 nodes, every new one suffixed "1" ("Return
    Rejection1"), and the trigger still wired to the v109 chain - so Jessie ran v109 and nothing looked wrong. Only
    `check-import after` caught it ("nodes only in the download: …1"). Before Import from File: download, then select all
    (Cmd+A) and delete, then import. A download with "…1" node names is this, not a build problem. It also happens importing the same file twice without clearing in between (Finalize v11, 21 Oct: 21 unconnected copies; the trigger still ran the right chain).

41. **A sim that stops at the call misses what the called workflow needs** (15 Oct). Slack Interactions v13 booked a confirmed
    series with `reference_data: ''` - Book Session refused every date (NO_REFERENCE_DATA) and the code reached the form. The
    sim checked To Book Series' output and ran Book Series' Expand Dates, but never asked whether Book Session gets what it
    needs. When a form calls a sub-workflow the chat already calls, diff the inputs against the chat's call (here main's
    Series Direct) and run the sim one step further. And never print a refusal code to a requester - map it to words.

42. **Slack refuses a message whose block repeats an action_id, and an HTTP node with "continue on error" hides it** (15 Oct).
    My bookings' Previous / Next 7 days buttons shared `my_page`; chat.postMessage answered `invalid_blocks` and the person saw
    nothing at all - the sims passed because they never send to Slack. Every button in a block needs its own action_id
    (`sim-step-c1` now checks every rendered block), and every message Slack might refuse should have a report step that tells
    the person why (Report Open, Report List).

43. **Cmd+A then D deactivates every node** (15 Oct). n8n's D shortcut toggles "Deactivate" on the selection; clearing the canvas
    before an import needs Delete / Backspace. Slack Interactions v16's download came back with all 105 nodes deactivated - the
    workflow still shows Active, but a deactivated Webhook trigger answers nothing, so every button and form goes dead.
    `check-import after` says "DEACTIVATED in the download"; read its last line before recording an import as MATCH (it was
    first recorded as a match here by mistake).

44. **A button's value is read by more than the button** (15 Oct). main v272 gave Book a room under an answer a JSON value (the
    message's date / time / room). Form Offer and Menu Check had always read "Jessie's last message has an open_book with a JSON
    value" as "a booking offer is waiting for details", so the next question was added to it as details - "what do I have this
    week?" came back as "Here's what I have so far: Studio 8 · 3-5 PM". Before changing a button's value, search every node for
    its action_id (main: Menu Check, Form Offer, Change Offer, Build Reply, Mine Reply), and run the sims with fixtures shaped
    like what Slack returns (sim-typed-to-form's offer message had an empty section, so it could not tell the two apart).

45. **An Execute Workflow node with no input mapping passes on whatever item reaches it** (15 Oct). Slack Interactions v19 put
    the "⏳ processing" steps (a Slack conversations.history read, then chat.update) between To Prepare and the Prepare call, so
    Book Session got Slack's answer instead of the booking: every single booking from the form came back MISSING_DETAILS ("a
    title, a start time, an end time, a room") for ~45 minutes. The node sims ran To Prepare's code and passed; even
    sim-round-2's wiring check asserted the broken wiring. When inserting steps before a call, put a Code node right before it
    that returns the payload by name (`$('To Prepare').first().json`). `scripts/sim-si-wiring.js` now fails any call fed by
    something other than a Code node.

46. **Slack drops a whole view update for one detail it does not allow, and a drawn control needs a route** (15 Oct). "Use
    another room" did nothing for two reasons at once: the router never sent `room_toggle` to the toggle handler (it went to
    "other"), and the handler's dropdown gave every option a `description` - Slack allows option descriptions only in radio
    buttons and checkboxes, so views.update was refused and the HTTP node hid it. `scripts/sim-si-wiring.js` now fails a
    drawn toggle / button with no route; `scripts/sim-round-4.js` fails a dropdown option with a description.

47. **Slack keeps a control's pick across views.update while its block_id stays the same** (19 Oct, round 8). To clear one control
    when another is picked (the room list vs Another room), redraw it under a **new block_id** ("room~123") with no initial value,
    and read it back by its action_id, not its block_id (Read Step 2's `valA`). A radio list in an *actions* block is never
    "(optional)" and always sends block_actions, but Slack's `errors` response only takes input block ids - put a "Pick a room"
    error on a nearby input. An *optional* single-select can be emptied by the person - Slack adds its own line, "Clear selection" or
    the placeholder as "--Select …--" (which one depends on how Slack draws it); a required one cannot. Since v26 the optional
    ones carry no "No …" options; their placeholder says it ("No booth") so Slack's clearing line reads "--No booth--" (19 Oct).
    **Errors too** (3 Nov, SI v61): a field's error from a submit stays on screen across views.update while its block_id is the same -
    SI v60 redrew step 1 with a correct live Repeats line and the old red "The end date has to be after the first date." stayed. To
    clear it, redraw the field under a new block_id (values kept) and read it, and put errors, by stem. And take the value of the
    field that sent the action from the action itself: the modal's saved state does not have it yet, so a re-keyed date picker
    filled from state came back blank (SI v61 -> v62). **And a picker redrawn under a new block_id showed empty in Slack anyway**
    (v62 live, 3 Nov): re-keying a date picker to clear its error loses the pick on screen. What held: keep the ids, and never put a
    red error on a field the person keeps changing - say the problem in a context line on the same form (response_action update,
    picks written in), SI v63.
48. **A sub-workflow hands back its last node's output, so it cannot reply first and work after** (19 Oct). To write the log
    sheets after "Booked.", Book Session v112 calls a separate workflow (Jessie — Log Booking) with Execute Workflow's
    `options.waitForSubWorkflow: false`; the call returns at once and the writes happen on their own. A new workflow has no id
    until imported - import it first, then `scripts/set-log-booking-id.py <id>`, then the caller.

49. **A form's answer can only reach a window that is still open** (19 Oct, Tara). The working view says "You can close this window",
    so anything Book Session asks after Book (NEED_DEPARTMENT, a client check, a taken room) hit views.update `not_found` and
    vanished - n8n showed the run as Succeeded (the HTTP node continues on error). Since SI v27 every views.update on that path
    has a DM fallback (DM Not Shown), and what can be asked up front is asked in step 2 (the department). When a run "succeeds"
    but the person saw nothing, open the Logs panel and read the views.update node's output for `ok: false`.

## Not done

- Titles are still composed by the model, but since v167 the project and client segments are put back to what the
  requester typed when the model's hold a word nobody typed, and the initials come from Bookers.
- She sometimes presents a summary without checking availability that turn. `Guard Probe`
  now refuses the summary when *this turn's* check contradicts it — the check errored, or
  named that room busy — but when no check ran at all the offer still stands until
  `ROOM_OCCUPIED` refuses at confirmation. That costs a wasted turn, not a wrong booking.
  Closing it properly means remembering availability across turns in static data.
- She sometimes asks for a date already given, and has invented a justification for a room
  choice. Both are free-text failures with nothing binding them to a source.
- **The model corrupts strings it is copying.** Three times in ~60 turns on 2026-08-30:
  "Tara Lim" → "Tara Inf", and "REASON1" → "REazon1" twice. The summary line and the title
  resolution are now defended, but nothing stops it happening somewhere new.
- QA groups: A, B, C, D, E, F, M, N, X all run 2026-08-30, and all eleven findings from that
  run are fixed — six in v100/v101 and the sub-workflows, five across v102–v112. `M2` is left
  as a judgement call rather than a defect: "vocal recording" was read as Music Vocal
  Recording without asking, where "a mix" got a clarifying question. Both are defensible.

## The record

This file, `PENDING.md`, `VERSIONS.md` (which build fixed what) and the current workflow files are the whole working
tree. Every superseded build, every old handoff, and the reasoning behind each fix
live in git history — `git log` is the record of why things are the way they are,
and the commit messages are long on purpose. `workflows/live/` is the backup of what n8n is actually running, written by
`./scripts/backup-live`.
50. **An Airtable call can hang for minutes, and n8n's Airtable node has no timeout** (20 Oct). Client Aliases waited 2 min 9 s
    on a connection that never answered ("The connection to the server was closed unexpectedly"), then carried on (continue on
    error), so a Localization booking took 2 min 12 s - for a lookup whose answer could only be empty (no client). Don't call
    Airtable when the answer cannot matter (Book Session v116 skips the client reads without a client), and when a run is slow,
    open the sub-execution from the Execute Workflow node's output and read each node's "Success in …" line.
51. **Renaming a session type in Airtable can make Book Session's type check ask "Which one?"** (20 Oct). The check compares the
    type with the words of the request, leaving out "recording" / "session". Music Vocal Recording -> Music Recording left just
    {music}, inside Music Presentation / Mixing / Arranging, so each of those booked from the form was refused NEED_SESSION_TYPE and
    the form said "Couldn't book this". Book Session v119 keeps the most specific type named. After renaming or adding a type, run
    `node scripts/sim-book-v119.js` with the new names in its list, and book one of each in Slack.
52. **Slack keeps at most 3,000 characters of a view's private_metadata** (4 Nov, series to six months). A form that carries its state there
    breaks when a list in it grows: six months of daily dates as ISO strings is ~2,400 characters before anything else. Slack Interactions v66
    packs the series as the first date + base-36 day offsets (~590 for 183 dates) where the metadata is written, unpacks where it is read
    (Read Step 2), and every reader of the metadata that asks "is this a series?" accepts either shape. Check the size of anything new put there.
53. **Google drops a Meet copied onto a new event** (14 Dec, first Meet test). Move made the changed booking as a new event (POST with
    `conferenceDataVersion=1` and the old event's `conferenceId` / `conferenceSolution` / `entryPoints`, as Google's docs allow) and deleted
    the old one; the new event came back with `conferenceData: {}` and no `hangoutLink` - the booking lost its Meet. Move v60 changes a
    booking with a Meet in place (PATCH the same event: the same link, the old RSVP buttons still work) and gives a new event a fresh
    `createRequest` instead of a copy. Read the event back (Google Calendar connector, `get_event`) after any change to conference data.
    The same test found the other half: a form field outside an input block (the Note box, Add Google Meet) is not kept by Slack on
    views.update - write its tick back from `view.state` (Note Toggle's `__meetSync`); and any field a redraw adds must be in that
    redraw's remove list (OWN), or Slack refuses the view for a block id twice and the change does nothing.
54. **Google resets every guest's answer when an event's date or time changes** (14 Dec, "LOBBY - Meeting test 3"). Move v61 sent the
    booker as `accepted` on a change, but the change was made in place (a PATCH of the same event, Move v60, so the Meet is kept) and
    Google set everyone back to `needsAction` - its "please answer again" - overriding what was sent; the booker showed "awaiting" in
    their own calendar. An answer sent on a create (POST) holds; on a PATCH that moves the time it does not. Move v63 reads the saved
    event and, only when the booker was reset, sets them back with a second PATCH (`sendUpdates=none`). Read the event back after any
    change that touches attendees' answers.
