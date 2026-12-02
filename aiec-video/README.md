# AIEC Elevator OS — Marathi explainer video

Scripted pipeline that turns the live app (Practice mode) into a chaptered Marathi video.

| Folder | What it holds |
|---|---|
| `script/` | Scene-by-scene Marathi narration, key phrase and screen action (`ch00-03.json`) |
| `tools/record.js` | Drives the live app in Marathi and records each scene (Chrome screencast, tap ripples, gold highlights) |
| `tools/frames2clips.py` | Turns a recorded segment into one 30 fps MP4 per scene |
| `tools/overlays.js` | Renders the PNG layers: background, key phrase, phone frame, captions, chapter cards |
| `tools/assemble.py` | Combines clips + layers (+ voice when available) into the video and a Marathi `.srt` |
| `assets/fonts/` | Mukta and Noto Sans Devanagari (SIL Open Font License, see the OFL files) |
| `drafts/` | Rough cuts for review |

## Re-run

```bash
W=/tmp/aiec-work   # any scratch folder
node tools/record.js script/ch00-03.json $W/rec            # all segments (or list segment ids)
for g in $W/rec/*/; do python3 tools/frames2clips.py $g $W/clips; done
node tools/overlays.js script/ch00-03.json $W/layers
python3 tools/assemble.py script/ch00-03.json $W/clips $W/layers $W/out [voiceDir]
```

Scene timings come from the narration length (12.5 characters per second). When the AI voice is
ready, put one WAV per scene (`c1s2.wav`, …) in `voiceDir`; scenes then stretch to fit the voice.
