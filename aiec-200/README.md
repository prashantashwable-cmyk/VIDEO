# AIEC app (Vercel build): Marathi videos

Videos for the new AIEC app at <https://aiec-200-screen-build.vercel.app>. It is a React build of 20 planned modules (200 screens), of which screens 001–068 work today.
The videos in `../aiec-video/` show the **older** github.io app (AIEC Elevator OS). They do not match this app.

| Folder / file | What it is |
|---|---|
| `index.html` | The video plan page: build map, three layers, video system, guide scene by scene, ads with scripts, fixes, decisions, specs. Every ad and guide chapter plays on it (built by `plan/build_plan.py` from `plan/template.html`; posters in `plan/posters/`) |
| `ads/videos/` | Six vertical Marathi ads (1080×1920, under 60 s, −14 LUFS) + `.srt` |
| `ads/POSTING.md` | What to post when, ready-to-paste Marathi messages, what to count, and the YouTube upload kit for the 16:9 guide (titles, tags, playlist, pinned comment) |
| `guide-wide/` | The **detailed 16:9 guide** (1920×1080, about 45 min, 13 chapters, 164 scenes): `aiec-guide-wide-full.mp4` (+ `.srt`, YouTube description with chapter times) `chapters/` (one file per chapter, each under 16 MB) and `youtube/` (1280×720 thumbnails for the full video and each chapter, made by `tools/thumbs_wide.js`). Office chapters in the app's desktop layout, full screen; surveyor and joining chapters show the phone beside a large Marathi caption |
| `1.5x/` | **1.5× copies of every video** (same folders, names end in `-1.5x`): picture and voice 1.5× faster, voice pitch unchanged, `.srt` retimed, YouTube descriptions with the new chapter times. Made by `tools/speed.py`. The plan page plays these and has a Download button for each |
| `guide/` | The vertical phone guide: `aiec-guide-full.mp4` (+ `.srt`, YouTube description with chapter times) and `chapters/` (one file per chapter, for WhatsApp) |
| `script/ads.json`, `script/guide.json`, `script/guide-wide.json` | Scene-by-scene Marathi narration, key phrase, English summary (`guide-wide.json` also names each chapter's view: `desk` or `phone`) |
| `tools/record.js` | Drives the live app in demo mode in Marathi; records phone frames (1080×1920) or desktop frames (1920×1080, per segment `view`) with tap ripples, gold highlight rings and a focus log |
| `tools/segments-ads.js`, `tools/segments-guide.js`, `tools/segments-wide.js` | What each scene does on screen (grouped by signed-in role) |
| `tools/labels-mr.json` | English → Marathi labels read from the running app, so the wide guide's locators follow the Marathi UI |
| `tools/voice.py` | Free Marathi AI voice (SYSPIN VITS, CC BY 4.0); English words and digits spelled out in Marathi |
| `tools/frames2clips.py` | Recorded frames → one 30 fps clip per scene |
| `tools/overlays_ads.js`, `tools/assemble_ads.py`, `tools/qr.py`, `tools/music.py` | Ad layout in the app's brand, QR end cards, original music ducked under the voice |
| `tools/overlays_full.js`, `tools/assemble_full.py`, `tools/build_master.py` | Vertical guide: caption panel, chapter cards, master + chapter files (`build_master.py` takes `PREFIX` for the 16:9 guide) |
| `tools/speed.py` | Faster copies of finished videos into `1.5x/` (`SPEED=1.25` for another speed); full guides are joined from their faster chapters |
| `tools/overlays_wide.js`, `tools/assemble_wide.py` | 16:9 guide: cards, lower-third captions placed away from the highlight, phone bezel and caption column |
| `assets/` | Fonts (Martel, Hind, Fraunces; SIL OFL) and a plain test document for upload slots |
| `CREDITS.md` | Licences and the voice credit line for descriptions |

## How the recordings are made

- Live app, **demo mode** (sample data, no real money), Marathi UI. Phone viewport 480×853 at scale 2.25, so every frame is a real 1080×1920 pixel of the app; desktop viewport 1280×720 at scale 1.5 for 1920×1080. The scale factor is forced at launch (one browser per segment), because headless screencast frames otherwise come at CSS size.
- The clock is fixed at **10:05 AM IST, 4 Dec 2026**, so demo follow-ups read like a working morning. Location is set to Pune.
- Only built screens are filmed. The technician and customer home placeholders and the customer sign-up (which opens on a demo account) are left out.
- In the Admin demo, the account holder's personal name is shown as “प्रशासक” and the account's phone number as a neutral number. The recorder reads both from the running app's Settings and never stores them in code.

## Re-run

```bash
W=/tmp/aiec-work   # needs: node + playwright (Chromium), ffmpeg, python venv with torch/numpy/soundfile, SYSPIN model folder
# ads
python tools/voice.py script/ads.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice-ads 0.95
SEGMENTS=tools/segments-ads.js DURATIONS=$W/voice-ads/durations.json node tools/record.js script/ads.json $W/rec-ads
for g in $W/rec-ads/*/; do python3 tools/frames2clips.py $g $W/clips-ads; done
python tools/music.py $W/bed-raw.wav 60 && ffmpeg -i $W/bed-raw.wav -af "lowpass=f=7000,highpass=f=35,loudnorm=I=-20:TP=-2" $W/bed.wav
python tools/qr.py script/ads.json $W/layers-ads && node tools/overlays_ads.js script/ads.json $W/layers-ads
python3 tools/assemble_ads.py script/ads.json $W/rec-ads $W/clips-ads $W/layers-ads $W/voice-ads $W/bed.wav $W/out-ads
# long guide
python tools/voice.py script/guide.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice-guide 0.95
SEGMENTS=tools/segments-guide.js DURATIONS=$W/voice-guide/durations.json node tools/record.js script/guide.json $W/rec-guide
for g in $W/rec-guide/*/; do python3 tools/frames2clips.py $g $W/clips-guide; done
node tools/overlays_full.js script/guide.json $W/layers-guide
python3 tools/assemble_full.py script/guide.json $W/rec-guide $W/clips-guide $W/layers-guide $W/voice-guide $W/out-guide aiec-guide
python3 tools/build_master.py $W/master script/guide.json $W/out-guide
# detailed 16:9 guide (each segment records in its own view: desk or phone)
python tools/voice.py script/guide-wide.json $W/models/syspin-f mr_female_vits_30hrs.pt $W/voice-wide 0.95
SEGMENTS=tools/segments-wide.js DURATIONS=$W/voice-wide/durations.json node tools/record.js script/guide-wide.json $W/rec-wide
for g in $W/rec-wide/*/; do python3 tools/frames2clips.py $g $W/clips-wide; done
node tools/overlays_wide.js script/guide-wide.json $W/layers-wide
python3 tools/assemble_wide.py script/guide-wide.json $W/rec-wide $W/clips-wide $W/layers-wide $W/voice-wide $W/out-wide aiec-guide-wide
PREFIX=aiec-guide-wide TITLE="AIEC ॲप — सविस्तर मराठी मार्गदर्शक (How to use the AIEC app, detailed, 16:9)" python3 tools/build_master.py $W/master-wide script/guide-wide.json $W/out-wide
# 1.5x copies of every finished video (into 1.5x/), then the plan page plays and offers those (SPEED= for normal speed)
python3 tools/speed.py . $(git ls-files 'ads/videos/*.mp4' 'guide/*.mp4' 'guide-wide/*.mp4')
# plan page index.html (uses the finished videos' timings; WIDE defaults to $W/master-wide)
python3 plan/build_plan.py $W/master $W/out-ads
```

To record only some segments, add their ids after the output folder: `node tools/record.js script/guide.json $W/rec-guide G4 G5`.

## When new screens ship

Add scenes to `script/guide.json` (and an ad to `script/ads.json` if a role becomes usable), point each one at its screen in the segments file, and re-run. The technician (module 13) and customer (module 18) chapters are next. Their ads already exist and are on hold until sign-ups reach the office.
