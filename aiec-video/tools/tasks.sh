#!/bin/bash
# Step-by-step task videos, one per role: the walker does the role's real tasks in Practice mode (full screen, recorded),
# the app's own on-screen instructions become the Marathi narration, then voice -> clips -> captions -> video.
# Usage: tools/tasks.sh <workDir> [role ...]      (roles: see ROLES below; default all)
#        SKIPWALK=1 tools/tasks.sh <workDir> sal    re-make narration/voice/video from the existing recording
W=$1; shift
T=$(cd "$(dirname "$0")" && pwd)
PY=${PY:-$W/tts-venv/bin/python}
declare -A WHO=( [own]="HEAD QUARTER" [adm]="Sunita Patil" [sal]="Priya Kulkarni" [fld]="Ramesh Jadhav" [tnw]="Ganesh Kale"
  [tec]="Mahesh Shinde" [fin]="Meena Joshi" [qc]="Vijay Shinde" [sup]="Kaveri Lift Supply" [prt]="Om Elevator Services" [cus]="Mrs. Kale" )
declare -A MR=( [own]="मालक / हेड क्वार्टर" [adm]="प्रशासक" [sal]="विक्री" [fld]="फील्ड कर्मचारी" [tnw]="नवीन तंत्रज्ञ"
  [tec]="तंत्रज्ञ / बसवणारे" [fin]="वित्त / अकाउंट्स" [qc]="QC तपासणीस" [sup]="साहित्य पुरवठादार" [prt]="भागीदार कंपनी" [cus]="ग्राहक" )
declare -A EN=( [own]="Owner / HQ" [adm]="Admin" [sal]="Sales" [fld]="Field staff" [tnw]="New technician"
  [tec]="Technician / installer" [fin]="Finance" [qc]="QC inspector" [sup]="Supplier" [prt]="Partner company" [cus]="Customer" )
declare -A GEO=( [tec]="18.5089,73.9260" [sup]="18.5975,73.7700" )   # Sai Hospital, Hadapsar · Mauli Heights, Wakad (practice sites)
declare -A EXTRA=( [fld]="नवीन साइट जोडा" [cus]="समस्या कळवा" )   # real work that starts from a home-screen button, not from the task list   # the technician stands at his site (Sai Hospital, Hadapsar) for check-in
ROLES=${*:-own adm sal fld tnw tec fin qc sup prt cus}
role() {   # one role; any failing step stops this role only
  set -e; local r=$1
  R=$W/tasks/$r
  if [ -z "$SKIPWALK" ]; then   # SKIPWALK=1: keep the recording, rebuild narration, voice and video only
    rm -rf $R/rec; mkdir -p $R/rec
    GEO=${GEO[$r]} EXTRA=${EXTRA[$r]} node $T/walk.js "${WHO[$r]}" $R/rec/walk 8 1 | grep -E "^task|^skip" || true
  fi
  rm -rf $R/voice $R/clips $R/layers $R/out
  python3 $T/walk2script.py $R/rec/walk/walk.json "${MR[$r]}" $r $R/script.json "${EN[$r]}"
  $PY $T/voice.py $R/script.json $W/models/syspin-f mr_female_vits_30hrs.pt $R/voice > $R/voice.log 2>&1
  python3 $T/frames2clips.py $R/rec/walk $R/clips > /dev/null
  node $T/overlays_full.js $R/script.json $R/layers > /dev/null
  FOCUS_TTL=1.2 python3 $T/assemble_full.py $R/script.json $R/rec $R/clips $R/layers $R/voice $R/out aiec-tasks-$r | tail -1
}
for r in $ROLES; do
  echo "=== $r: ${WHO[$r]}"
  ( role $r ) || echo "FAILED: $r"
done
