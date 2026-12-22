#!/bin/bash
# Second batch of task videos: the later project stages. One recording signs in as each person in turn (a relay),
# for several rounds, so what one person finishes becomes the next person's task: quotation -> agreement -> material ->
# installation -> inspection -> handover. Task types that already have a video (tasks.sh) are still done, because the
# project must move on, but quickly and unlogged; only new task types are held, narrated and shown.
# Then each person's new tasks are cut from the one recording into their own videos: part 2, and part 3… when they run past ~5 minutes.
# Usage: tools/relay.sh <workDir>                 ROUNDS=6 by default (stops after two rounds with nothing new)
#        SKIPWALK=1 tools/relay.sh <workDir>      rebuild the videos from the existing relay recording
#        SKIPWALK=1 KEEP=1 tools/relay.sh <workDir>  go on cutting: parts already built are kept
#        RESUME=1 tools/relay.sh <workDir>        the machine restarted: go on recording from the last checkpoint
#                                                 (saved after every logged task and every person's turn)
W=$1; shift
T=$(cd "$(dirname "$0")" && pwd)
PY=${PY:-$W/tts-venv/bin/python}
eval "$(sed -n '/^declare -A WHO/,/^declare -A GEO/p' $T/tasks.sh | grep -v '^declare -A GEO')"   # same people and titles as tasks.sh
ORDER="fld sal own adm cus fin qc sup tec prt tnw"   # the order work flows through a project
# the lead installer on most practice jobs (handover signature, material arrival and handover) and the partner company
# whose team installs: their later-stage tasks belong to the technician's and the partner's part-2+ videos
WHO[tec]="${WHO[tec]}|Raju Pawar"; WHO[prt]="${WHO[prt]}|Shree Lift Works"
R=$W/${RDIR:-relay}
# part 3 (special situations): RDIR=special INITKV=<seeded kv.json> PTITLE="खास प्रसंग" ADDWHO="tnw=Akash Lokhande" NOTRAIN=1
IFS=';' read -ra AW <<< "$ADDWHO"; for a in "${AW[@]}"; do [ -n "$a" ] && WHO[${a%%=*}]="${WHO[${a%%=*}]}|${a#*=}"; done   # "role=Full Name;role=Name"
COVK=mkt_pick,record_licence,onb_profile
[ -n "$INITKV" ] && COVK=$(python3 -c "import json;print(','.join(k[3:] for k,v in json.load(open('$T/../coverage/coverage.json'))['tasks'].items() if v['covered']))")   # every type a video already teaches
if [ -z "$SKIPWALK" ]; then
  python3 - "$W" > $W/seen-titles.json <<'PY'
import json, glob, sys
import re
out = []
for f in glob.glob(sys.argv[1] + '/tasks/*/rec/walk/walk.json'):
    for t in json.load(open(f))['tasks']:
        m = re.search(r'धडा \d+ / \d+ · ([^.]+)', ' '.join(s['text'] for s in t['steps']))
        out.append('प्रशिक्षण: ' + m.group(1).strip() if m and t['title'].strip('← ') == 'प्रशिक्षण' else t['title'])   # a training is named by its module
print(json.dumps(out, ensure_ascii=False))
PY
  PEOPLE=$(for r in $ORDER; do printf '%s|' "${WHO[$r]}"; done)   # A|B roles add both people
  if [ -n "$RESUME" ] && [ -f $R/rec/walk/ckpt.json ]; then echo "resuming the relay recording"; else rm -rf $R; mkdir -p $R/rec; fi
  # part-1 tasks whose screen title was not the app's task name: compare quotations, the statutory page, the profile
  PICK=1 COVK=$COVK INITKV=$INITKV NOTRAIN=$NOTRAIN SEEN=$W/seen-titles.json ROUNDS=${ROUNDS:-6} RESUME=$RESUME node $T/walk.js "${PEOPLE%|}" $R/rec/walk 6 1 2>&1 | tee -a $R/walk.log | grep -E "^task|^--- round|nothing new" || true
fi
for r in $ORDER; do
  name=${WHO[$r]}
  # this person's finished new tasks, cut into videos of at most ~5 minutes (recorded time), so each stays under 16 MB
  parts=$(python3 - $R/rec/walk/walk.json "$name" <<'PY'
import json, sys
ts = [t for t in json.load(open(sys.argv[1]))['tasks'] if t.get('who') in sys.argv[2].split('|') and t['steps'] and t.get('result') != 'stuck']
out, a, acc, acc_prev = [], 0, 0.0, 0.0
for i, t in enumerate(ts):
    d = (t['steps'][-1].get('t1', t['steps'][-1]['t0']) - t['steps'][0]['t0']) + 8   # + title card
    if acc and acc + d > 240: out.append(f'{a}:{i}'); a, acc_prev, acc = i, acc, 0.0   # the voice runs ~8% past the recording: ~4.3 min videos
    acc += d
if ts:
    tail = sum((t['steps'][-1].get('t1', t['steps'][-1]['t0']) - t['steps'][0]['t0']) + 8 for t in ts[a:])
    if out and tail < 60 and acc_prev + tail <= 290: a = int(out.pop().split(':')[0])   # a one-short-task last part joins the one before
    out.append(f'{a}:{len(ts)}')
print(' '.join(out))
PY
)
  [ -z "$parts" ] && continue
  nm() { [ -n "$PNAME" ] && echo "$PNAME-$r" || echo "aiec-tasks-$r-$p"; }   # PNAME=aiec-me: one video per role, no part number
  p=2; [ -n "$INITKV" ] && while [ -e $T/../videos/tasks/aiec-tasks-$r-$p.mp4 ]; do p=$((p+1)); done   # part 3 goes on from the last part number
  for rng in $parts; do
    echo "=== $r part $p: $name (tasks $rng)"
    # KEEP=1 (cutting was stopped by a restart): a part already built from the same tasks is kept
    if [ -n "$KEEP" ] && [ -s $R/$r-$p/out/$(nm).mp4 ] && [ "$(cat $R/$r-$p/range 2>/dev/null)" = "$rng" ]; then echo "kept"; p=$((p+1)); continue; fi
    ( set -e; D=$R/$r-$p; rm -rf $D; mkdir -p $D/rec/walk
      for f in frames frames.json focus.json walk.json; do ln -s $R/rec/walk/$f $D/rec/walk/$f; done
      echo "$rng" > $D/range
      WHO="$name" TASKS=$rng PART_TITLE="${PTITLE:-आणखी कामे}$([ -z "$PNAME" ] && echo ", भाग $p")" python3 $T/walk2script.py $D/rec/walk/walk.json "${MR[$r]}" ${r}$p $D/script.json "${EN[$r]} · part $p"
      $PY $T/voice.py $D/script.json $W/models/syspin-f mr_female_vits_30hrs.pt $D/voice > $D/voice.log 2>&1
      python3 $T/frames2clips.py $D/rec/walk $D/clips > /dev/null
      node $T/overlays_full.js $D/script.json $D/layers > /dev/null
      FOCUS_AHEAD=1 FOCUS_TTL=1.2 python3 $T/assemble_full.py $D/script.json $D/rec $D/clips $D/layers $D/voice $D/out $(nm) | tail -1
      # WhatsApp sends up to 16 MB as a playable video: a busy screen that came out larger is encoded again, a little softer
      f=$D/out/$(nm).mp4
      for crf in 22 25 28; do [ $(stat -c %s $f) -le 15500000 ] && break
        ffmpeg -y -loglevel error -i $f -c:v libx264 -preset medium -crf $crf -pix_fmt yuv420p -c:a copy -movflags +faststart $f.tmp.mp4 && mv $f.tmp.mp4 $f
        echo "re-encoded at crf $crf: $(( $(stat -c %s $f) / 1000000 )) MB"; done
    ) || echo "FAILED: $r part $p"
    p=$((p+1))
  done
done
