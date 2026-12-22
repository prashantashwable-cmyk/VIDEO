# AIEC Elevator OS — Marathi explainer video

Scripted pipeline that turns the live app (Practice mode) into a chaptered Marathi video with a free AI voice.
Main format: **vertical 9:16 (1080×1920)**. A 16:9 version can be built from the same recordings.

| Folder / file | What it does |
|---|---|
| `script/ch00-03.json` | Scene-by-scene Marathi narration, key phrase and screen action |
| `tools/voice.py` | Free Marathi AI voice (SYSPIN VITS, CC BY 4.0): one WAV per scene, English words/digits spelled out in Marathi |
| `tools/record.js` | Drives the live app in Marathi; records each scene with tap ripples, gold highlights and a focus log |
| `tools/frames2clips.py` | Turns a recorded segment into one 30 fps MP4 per scene |
| `tools/overlays_vertical.js` | Vertical layers: key phrase band, screen window, captions, chapter cards |
| `tools/assemble_vertical.py` | Vertical video with voice, follow-camera (pans to each tap/highlight) and Marathi `.srt` |
| `tools/overlays.js`, `tools/assemble.py` | Same for the 16:9 layout |
| `assets/fonts/` | Mukta and Noto Sans Devanagari (SIL OFL) |
| `drafts/` | Videos for review |
| `CREDITS.md` | Licences and the credit line for the description |

## Re-run (vertical)

```bash
W=/tmp/aiec-work
# 1. voice (needs: python venv with torch, numpy, soundfile; SYSPIN model folder from Hugging Face)
python tools/voice.py script/ch00-03.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice
# 2. screen recordings timed to the voice
DURATIONS=$W/voice/durations.json node tools/record.js script/ch00-03.json $W/rec
for g in $W/rec/*/; do python3 tools/frames2clips.py $g $W/clips; done
# 3. layers and final video
node tools/overlays_vertical.js script/ch00-03.json $W/layers-v
python3 tools/assemble_vertical.py script/ch00-03.json $W/rec $W/clips $W/layers-v $W/voice $W/out
```

## Role ads (vertical, under 60 s)

| File | What it does |
|---|---|
| `script/ads-roles.json` | 7 role ads: hook → 3 proof-backed benefits → one call to action (door + campaign code) |
| `tools/segments-ads.js` | Screen scenes for each ad (role take in Practice mode + call-to-action take) |
| `tools/music.py` | Original background track generated in code (no licence needed) |
| `tools/qr.py` | End-card QR + links (customer ad uses the app's own `#r=` referral format) |
| `tools/overlays_ads.js`, `tools/assemble_ads.py` | Social-safe-zone layout, end card, music ducked under the voice, −14 LUFS |
| `ads/strategy-*.png`, `ads/POSTING.md` | Who each video is for, roll-out, measurement, ready-to-paste Marathi messages |

```bash
python tools/voice.py script/ads-roles.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice-ads 0.95
SEGMENTS=tools/segments-ads.js DURATIONS=$W/voice-ads/durations.json node tools/record.js script/ads-roles.json $W/rec-ads
for g in $W/rec-ads/*/; do python3 tools/frames2clips.py $g $W/clips-ads; done
python tools/music.py $W/bed-raw.wav 60 && ffmpeg -i $W/bed-raw.wav -af "lowpass=f=7000,highpass=f=35,loudnorm=I=-20:TP=-2" $W/bed.wav
python tools/qr.py script/ads-roles.json $W/layers-ads ["<your Invite workers link>"]
node tools/overlays_ads.js script/ads-roles.json $W/layers-ads
python3 tools/assemble_ads.py script/ads-roles.json $W/rec-ads $W/clips-ads $W/layers-ads $W/voice-ads $W/bed.wav $W/out-ads
```

## Chapters 4–11 and the full training video

| File | What it does |
|---|---|
| `script/ch04-11.json` | 69 scenes: files & server, company setup, the 4-part lift journey, running the business, wrap-up |
| `tools/segments-ch04-11.js` | Recording scenes grouped by role login (the assembler restores script order) |
| `tools/build_master.py` | Joins chapters 0–11 into `aiec-training-full.mp4` (+ `.srt`, description with chapter times) and one file per chapter for WhatsApp |

The recorder shows the Head Quarter's personal name as "HEAD QUARTER" (read from the running app, never stored in code).

```bash
python tools/voice.py script/ch04-11.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice-411
SEGMENTS=tools/segments-ch04-11.js DURATIONS=$W/voice-411/durations.json node tools/record.js script/ch04-11.json $W/rec-411
for g in $W/rec-411/*/; do python3 tools/frames2clips.py $g $W/clips-411; done
node tools/overlays_vertical.js script/ch04-11.json $W/layers-v411
python3 tools/assemble_vertical.py script/ch04-11.json $W/rec-411 $W/clips-411 $W/layers-v411 $W/voice-411 $W/out-411 aiec-ch04-11-vertical
python3 tools/build_master.py $W/master script/ch00-03.json $W/out script/ch04-11.json $W/out-411
```

## Full-screen version (app fills the whole 1080×1920 frame) — `videos/training-fullscreen/`

`FULL=1` records the app at native phone-video size (viewport 1080×1920, page zoom 2.25), so every pixel is real app,
nothing is upscaled. One caption panel sits above the app's bottom menu, or under its header when the highlighted
item is down there. A scene whose screen action runs much longer than its narration is played faster (max 2×).

```bash
FULL=1 DURATIONS=$W/voice/durations.json node tools/record.js script/ch00-03.json $W/recF-03
FULL=1 SEGMENTS=tools/segments-ch04-11.js DURATIONS=$W/voice-411/durations.json node tools/record.js script/ch04-11.json $W/recF-411
for g in $W/recF-03/*/; do python3 tools/frames2clips.py $g $W/clipsF-03; done      # same for recF-411 -> clipsF-411
node tools/overlays_full.js script/ch00-03.json $W/layersF-03                         # same for ch04-11
python3 tools/assemble_full.py script/ch00-03.json $W/recF-03 $W/clipsF-03 $W/layersF-03 $W/voice $W/outF-03 aiec-ch00-03-full
python3 tools/assemble_full.py script/ch04-11.json $W/recF-411 $W/clipsF-411 $W/layersF-411 $W/voice-411 $W/outF-411 aiec-ch04-11-full
python3 tools/build_master.py $W/masterF script/ch00-03.json $W/outF-03 script/ch04-11.json $W/outF-411
```

Every chapter file is under 16 MB, so it goes as a normal WhatsApp video (no "document" download needed).

## Step-by-step task videos — one per role (`videos/tasks/`)

The training video explains the app; these show **doing the work**. `tools/walk.js` logs in as a role in Practice mode
and does that role's real tasks from "Start my next task" and today's plan: every wizard step, photo (Chrome's fake
camera), location, form, checklist, yes/no checks, choice and save, until the app's own "Done — what happens next"
screen. The narration is the app's **own on-screen Marathi instruction** for each step plus what was done on it, so
the video and the app always say the same thing. A gold ring shows each tap; every step is held for as long as its
narration takes. Each task type appears once (the same task on another project is skipped).

Special cases handled: technician check-in at the site's GPS, installation stages (opens the current ▶️ stage, does
it, returns to the list), the new technician's safety training quiz (answers from the lessons just shown), measured
values typed inside the stated range ("मान्य 45% ते 50%" → 48), and options that report a problem are never chosen.
Also: each measurement uses the minimum printed under its own box (QC: overhead height ≥ 3800 mm, so the site is
plainly approved, not "approved with a change quote"); real-looking door and floor heights; the supplier stands at the
practice site when logging arrival; handover signatures are drawn on the pad; a lesson wizard opened from a shared
page is named after its lesson; a licence renewal gets a new expiry date; every question group on a step is answered.

| Role | Video | Tasks shown | Length |
|---|---|---|---|
| Owner (HEAD QUARTER) | `aiec-tasks-own` | approve a quotation · unblock stuck work · decide a strike appeal | 2.4 min |
| Admin | `aiec-tasks-adm` | approve technician pay · unblock stuck work · permit, inspection and licence | 2.4 min |
| Sales | `aiec-tasks-sal` | record a payment · confirm the cabin finish · check a new lead · compare quotations | 2.8 min |
| Field staff | `aiec-tasks-fld` | add a new site (8 steps) · fix and resend a returned lead | 4.2 min |
| New technician | `aiec-tasks-tnw` | safety training, 3 lessons and quiz (3/3) | 1.8 min |
| Technician | `aiec-tasks-tec` | check in at the site · daily safety check · an installation stage | 3.4 min |
| Finance | `aiec-tasks-fin` | record a customer payment · confirm it in the bank | 1.9 min |
| QC inspector | `aiec-tasks-qc` | site check · who fixes a problem and by when · photo spot-check | 4.2 min |
| Supplier | `aiec-tasks-sup` | accept the order · pack and dispatch (seal, photos) · arrival at site | 3.9 min |
| Partner company | `aiec-tasks-prt` | profile · "how to use this app" training (3/3) · licence renewal | 3.1 min |
| Customer | `aiec-tasks-cus` | report a problem with a photo · sign the handover | 1.9 min |

Every file is under 12 MB (WhatsApp limit 16 MB). `SKIPWALK=1 tools/tasks.sh $W <role>` rebuilds a video from its
existing recording after a narration fix, without recording again.

```bash
tools/tasks.sh $W            # all roles; or e.g.  tools/tasks.sh $W tec qc
```

Per role: `walk.js` (record) → `walk2script.py` (script + scene markers) → `voice.py` → `frames2clips.py` →
`overlays_full.js` → `assemble_full.py`. Output: `$W/tasks/<role>/out/aiec-tasks-<role>.mp4` + `.srt`.

## Part 2+: the later project stages — "आणखी कामे, भाग N" (`videos/tasks/aiec-tasks-<role>-<N>.mp4`)

Part 1 shows the tasks each role has on day one. Most real work only appears once a project moves on: quotation,
agreement, site preparation, material lots, final inspection, handover, marketplace jobs. `tools/relay.sh` records them
as **one relay**: in Practice mode it signs in as each person in turn, round after round (9 rounds here), so what one
person finishes becomes the next person's task. Task types already shown in part 1 are still done so the project moves
on, but quickly and off-camera; only **new** task types are held, narrated and kept. The relay stops after two rounds
with nothing new. Each person's new tasks are then cut into parts of ~4 minutes (under 16 MB each).

| Role | Part | Tasks shown | Length |
|---|---|---|---|
| Sales | `aiec-tasks-sal-2` | answer a customer's chat question · call the customer · write the lift requirement (9 steps) | 3.5 min |
| Sales | `aiec-tasks-sal-3` | make the quotation · send it (WhatsApp) · record the customer's decision and payment plan · prepare the agreement | 4.2 min |
| Sales | `aiec-tasks-sal-4` | shaft and power readiness · sign the layout and civil commitments · sign the agreement · call for site inspection | 3.5 min |
| Sales | `aiec-tasks-sal-5` | measure the shaft before quoting (new lead) · share the customer's contact with the chosen company | 2.9 min |
| Admin | `aiec-tasks-adm-2` | resolve a blocker · approve a hold (customer's family function) · end the hold · record the erection permit · choose who gets a job · check a new staff member's documents | 3.8 min |
| Admin | `aiec-tasks-adm-3` | verify a fixed problem · issue drawings and pick the team · review a far-from-site check-in · capacity check · post a job for a team lead · review a safety issue | 4.7 min |
| QC inspector | `aiec-tasks-qc-2` | complete the handover and start the AMC · final inspection (8 steps) · check a marketplace lift before handover | 3.9 min |
| Technician | `aiec-tasks-tec-2` | check a colleague's step · put an unlicensed lift in inspection mode · fix a reported problem · rate your team | 2.5 min |
| Technician | `aiec-tasks-tec-3` | hand over material on site (signature) · installation-steps training · licence received: back to normal service | 4.7 min |
| Supplier | `aiec-tasks-sup-2` | send the next material lot · lot arrived at site: check and record | 2.9 min |
| Partner company | `aiec-tasks-prt-2` | review today's safety photos · confirm a marketplace job · ask AIEC to inspect the finished lift · record the handover after all payments | 1.7 min |
| Finance | `aiec-tasks-fin-2` | pay a technician · confirm a payment made to a partner company | 0.9 min |
| Customer | `aiec-tasks-cus-2` | rate the finished work | 0.6 min |
| New technician | `aiec-tasks-tnw-2` | training: working with customers | 2.0 min |

The owner (HEAD QUARTER) and field staff had no new task types beyond part 1. Each video has a `-description.txt`
with the start time of every task (YouTube chapters) and the voice credit.

```bash
tools/relay.sh $W                      # record the relay, then cut every role's parts
RESUME=1 tools/relay.sh $W             # the machine restarted: go on from the last checkpoint (ROUNDS=10 for more rounds)
SKIPWALK=1 KEEP=1 tools/relay.sh $W    # cut again; parts already built from the same tasks are kept
```

What makes the relay reliable: a step's button that opens another page (the quotation PDF) is used only when nothing
else is on the step; a task whose final button is not there yet (handover before the lift licence) is "not ready" and
retried later, never given up; a task that recorded nothing in the app is "stuck" and left out of the videos. The
Practice data (the app's own store and the phone's id) is checkpointed after every task, so a restart loses at most one
task. Captions sit just above the button the step ends on, never over it. Narration speaks practice names and
project codes as words ("मिस्टर पवार", "या प्रकल्पात") and skips price-table headings.

## Part 3: special situations — "खास प्रसंग, भाग N" (same file names, next part numbers)

Part 2 stopped when ordinary project work ran out: the remaining task types only appear when something unusual
happens (a cancellation and refund, a damaged part, an SOS, wrong PIN tries, a breakdown left too long, a new helper
joining). Part 3 makes those things happen in the Practice data and records them with the same relay.

- `tools/seedkv.js` loads saved Practice data, runs a seed file inside the app and lists every task the app now shows
  (`NEW` = no video teaches it yet). The seed uses the app's own action function with the right Practice person, so
  every record is checked exactly like a tap in the app — no hand-made data.
- `tools/special-seed.js` (first batch): a phone enquiry, an SOS on site, wrong PIN tries, a customer cancelling after
  material arrived (refund), a supplier invoice, a breakdown, a damaged part claim, site damage, a site expense, a rating
  appeal, a new helper added by the partner company, a stock reorder level, an injury on site, a customer's dispute over the last payment.
- `tools/special-seed2.js` (second batch, applied where the first run ended): a technician's "work is stuck" (one a day
  old), a follow-up, a customer's appointment, today's work plan, a surprise inspection, a referral, a breakdown past its
  time limit, a new lead not called in time.

| Role | Part | Tasks shown | Length |
|---|---|---|---|
| Owner (HEAD QUARTER) | `aiec-tasks-own-2` | report an accident to the Lift Inspector and police (24 h) · SOS: check the person is safe | 1.6 min |
| Admin | `aiec-tasks-adm-4` | wrong PIN tries · decide a part claim · check a supplier invoice · stock below reorder level · approve a company's technician · decide a rating appeal | 3.7 min |
| Admin | `aiec-tasks-adm-5` | approve the refund · promotion ready · nobody applied for a job · work is stuck: help · who pays for site damage · settle the damage charge | 4.4 min |
| Admin | `aiec-tasks-adm-6` | a ticket passed its time limit · referral thank-you · records with a wrong phone clock | 2.6 min |
| Finance | `aiec-tasks-fin-3` | work out the refund · approve a site expense · pay a supplier invoice · pay the refund | 2.6 min |
| Sales | `aiec-tasks-sal-6` | call a new enquiry and turn it into a site visit (new lead, 8 steps) | 3.4 min |
| QC inspector | `aiec-tasks-qc-3` | surprise inspection today | 0.7 min |
| Supplier | `aiec-tasks-sup-3` | send the replacement part | 0.6 min |
| Technician | `aiec-tasks-tec-4` | accept a breakdown · receive the replacement part · answer an appointment · today's planned work | 2.4 min |
| New technician | `aiec-tasks-tnw-3` | fill in your profile · training: installation steps | 2.4 min |
| New technician | `aiec-tasks-tnw-4` | training: working with customers (full module) | 2.0 min |

```bash
node tools/seedkv.js $W/relay/rec/walk/kv.json tools/special-seed.js $W/kv-special.json   # make the situations
RDIR=special INITKV=$W/kv-special.json PTITLE="खास प्रसंग" ADDWHO="tnw=Akash" NOTRAIN=1 tools/relay.sh $W
```

The first run left three screens unfinished (the enquiry, the post nobody applied to, who pays for damage); the walker
now knows their right answer (turn the enquiry into a site visit, close the post, our team broke the tile), the second
batch was applied to the first run's saved data and the relay went on (`RESUME=1`), so each role's part 3 is cut from
both batches together. Known flaw: the first batch's enquiry was saved with a caller type the app does not know; it was
closed and taken again, but in `sal-6` the closed one shows "enq_secretary" in the closed list for a few seconds.

## Coverage audit — `coverage/coverage.md`

`tools/coverage.py` lists every role's menu tabs and "Me" items (collected from the live app) and every task type in
the app, and checks which ones the videos teach (narration, key phrases, recorded actions).
