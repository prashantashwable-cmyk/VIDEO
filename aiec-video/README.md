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

## Coverage audit — `coverage/coverage.md`

`tools/coverage.py` lists every role's menu tabs and "Me" items (collected from the live app) and every task type in
the app, and checks which ones the videos teach (narration, key phrases, recorded actions).
