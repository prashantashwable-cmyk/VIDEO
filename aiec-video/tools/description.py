"""Write a YouTube/WhatsApp description with chapter timestamps for an assembled video.
Usage: python3 description.py <script.json> <partsDir> <out.txt>
Chapter start = sum of part durations before the chapter's card (or first scene for chapter 0)."""
import json, os, subprocess, sys

script_path, parts_dir, out_path = sys.argv[1:4]
script = json.load(open(script_path, encoding='utf-8'))
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
order = [l.split("'")[1] for l in open(os.path.join(parts_dir, 'list.txt')) if l.startswith('file')]
starts, clock = {}, 0.0
for p in order:
    base = os.path.basename(p)[:-4]
    for ch in script['chapters']:
        if base == f"{ch['id']}_card" or (ch['num'] == 0 and base == ch['scenes'][0]['id']):
            starts.setdefault(ch['id'], clock)
    clock += dur(p)
starts[script['chapters'][0]['id']] = 0.0  # YouTube needs the first chapter at 0:00
mmss = lambda t: f'{int(t // 60)}:{int(t % 60):02d}'
lines = ['AIEC एलिव्हेटर OS — ॲप कसे वापरावे (मराठी)', '',
         'ऑल इंडिया एलिव्हेटर्स कंपनीचे ॲप टप्प्याटप्प्याने शिका. सर्व स्क्रीन सराव मोडमधील आहेत — येथे काहीही खरे नाही.', '',
         'भाग / Chapters:']
for ch in script['chapters']:
    lines.append(f"{mmss(starts[ch['id']])} भाग {ch['num']}: {ch['title']}")
lines += ['', 'सराव मोड: प्रत्येक PIN 1111 आहे.', '',
          'Marathi AI voice: SYSPIN project, IISc Bangalore — "tts_vits_coquiai_MarathiFemale" (CC BY 4.0).']
open(out_path, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('\n'.join(lines))
