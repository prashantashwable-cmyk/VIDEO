#!/bin/bash
# Second batch of task videos: the later project stages. One recording signs in as each person in turn (a relay),
# for several rounds, so what one person finishes becomes the next person's task: quotation -> agreement -> material ->
# installation -> inspection -> handover. Task types that already have a video (tasks.sh) are still done, because the
# project must move on, but quickly and unlogged; only new task types are held, narrated and shown.
# Then each person's new tasks are cut from the one recording into their own "part 2" video.
# Usage: tools/relay.sh <workDir>                 ROUNDS=6 by default (stops after two rounds with nothing new)
#        SKIPWALK=1 tools/relay.sh <workDir>      rebuild the videos from the existing relay recording
W=$1; shift
T=$(cd "$(dirname "$0")" && pwd)
PY=${PY:-$W/tts-venv/bin/python}
eval "$(sed -n '/^declare -A WHO/,/^declare -A GEO/p' $T/tasks.sh | grep -v '^declare -A GEO')"   # same people and titles as tasks.sh
ORDER="fld sal own adm cus fin qc sup tec prt tnw"   # the order work flows through a project
# the lead installer on most practice jobs (handover signature, material arrival and handover) and the partner company
# whose team installs: their later-stage tasks belong to the technician's and the partner's part-2 videos
WHO[tec]="${WHO[tec]}|Raju Pawar"; WHO[prt]="${WHO[prt]}|Shree Lift Works"
R=$W/relay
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
  rm -rf $R; mkdir -p $R/rec
  # part-1 tasks whose screen title was not the app's task name: compare quotations, the statutory page, the profile
  PICK=1 COVK=mkt_pick,record_licence,onb_profile SEEN=$W/seen-titles.json ROUNDS=${ROUNDS:-6} node $T/walk.js "${PEOPLE%|}" $R/rec/walk 6 1 | grep -E "^task|^--- round|nothing new" || true
fi
for r in $ORDER; do
  name=${WHO[$r]}
  n=$(python3 -c "import json,sys; print(sum(1 for t in json.load(open(sys.argv[1]))['tasks'] if t.get('who') in sys.argv[2].split('|') and t['steps']))" $R/rec/walk/walk.json "$name")
  [ "$n" = "0" ] && continue
  echo "=== $r: $name ($n new tasks)"
  ( set -e; D=$R/$r; rm -rf $D; mkdir -p $D/rec/walk
    for f in frames frames.json focus.json walk.json; do ln -s $R/rec/walk/$f $D/rec/walk/$f; done
    WHO="$name" PART_TITLE="आणखी कामे, पायरी-पायरीने" python3 $T/walk2script.py $D/rec/walk/walk.json "${MR[$r]}" ${r}2 $D/script.json "${EN[$r]} · part 2"
    $PY $T/voice.py $D/script.json $W/models/syspin-f mr_female_vits_30hrs.pt $D/voice > $D/voice.log 2>&1
    python3 $T/frames2clips.py $D/rec/walk $D/clips > /dev/null
    node $T/overlays_full.js $D/script.json $D/layers > /dev/null
    FOCUS_TTL=1.2 python3 $T/assemble_full.py $D/script.json $D/rec $D/clips $D/layers $D/voice $D/out aiec-tasks-$r-2 | tail -1
  ) || echo "FAILED: $r"
done
