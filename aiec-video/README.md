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
