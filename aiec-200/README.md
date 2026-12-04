# AIEC app (Vercel build): Marathi videos

Videos for the new AIEC app at <https://aiec-200-screen-build.vercel.app>. It is a React build of 20 planned modules (200 screens), of which screens 001–068 work today.
The videos in `../aiec-video/` show the **older** github.io app (AIEC Elevator OS). They do not match this app.

| Folder / file | What it is |
|---|---|
| `index.html` | The video plan page: build map, three layers, video system, guide scene by scene, ads with scripts, fixes, decisions, specs. Every ad and guide chapter plays on it (built by `plan/build_plan.py` from `plan/template.html`; posters in `plan/posters/`) |
| `ads/videos/` | Six vertical Marathi ads (1080×1920, under 60 s, −14 LUFS) + `.srt` |
| `ads/POSTING.md` | What to post when, ready-to-paste Marathi messages, what to count |
| `guide/` | The long Marathi guide: `aiec-guide-full.mp4` (+ `.srt`, YouTube description with chapter times) and `chapters/` (one file per chapter, for WhatsApp) |
| `script/ads.json`, `script/guide.json` | Scene-by-scene Marathi narration, key phrase, English summary |
| `tools/record.js` | Drives the live app in demo mode in Marathi; records 1080×1920 frames with tap ripples, gold highlight rings and a focus log |
| `tools/segments-ads.js`, `tools/segments-guide.js` | What each scene does on screen (grouped by signed-in role) |
| `tools/voice.py` | Free Marathi AI voice (SYSPIN VITS, CC BY 4.0); English words and digits spelled out in Marathi |
| `tools/frames2clips.py` | Recorded frames → one 30 fps clip per scene |
| `tools/overlays_ads.js`, `tools/assemble_ads.py`, `tools/qr.py`, `tools/music.py` | Ad layout in the app's brand, QR end cards, original music ducked under the voice |
| `tools/overlays_full.js`, `tools/assemble_full.py`, `tools/build_master.py` | Full-screen guide: caption panel, chapter cards, master + chapter files |
| `assets/` | Fonts (Martel, Hind, Fraunces; SIL OFL) and a plain test document for upload slots |
| `CREDITS.md` | Licences and the voice credit line for descriptions |

## How the recordings are made

- Live app, **demo mode** (sample data, no real money), Marathi UI. Phone viewport 480×853 at scale 2.25, so every frame is a real 1080×1920 pixel of the app. The scale factor is forced at launch, because headless screencast frames otherwise come at CSS size.
- The clock is fixed at **10:05 AM IST, 4 Dec 2026**, so demo follow-ups read like a working morning. Location is set to Pune.
- Only built screens are filmed. The technician and customer home placeholders and the customer sign-up (which opens on a demo account) are left out.
- In the Admin demo, the account holder's personal name is shown as “प्रशासक”. The recorder reads the name from the running app's Settings and never stores it in code.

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
# plan page index.html (uses the finished videos' timings)
python3 plan/build_plan.py $W/master $W/out-ads
```

To record only some segments, add their ids after the output folder: `node tools/record.js script/guide.json $W/rec-guide G4 G5`.

## When new screens ship

Add scenes to `script/guide.json` (and an ad to `script/ads.json` if a role becomes usable), point each one at its screen in the segments file, and re-run. The technician (module 13) and customer (module 18) chapters are next. Their ads already exist and are on hold until sign-ups reach the office.
