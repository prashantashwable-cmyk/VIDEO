"""Join rendered guide parts into the full Marathi guide and one file per chapter (for WhatsApp).
Usage: python3 build_master.py <outDir> <script1.json> <outDir1> [<script2.json> <outDir2> ...]
Each outDirN is an assemble_full.py output folder (parts-v/ + <name>.srt). The first run's title card opens the
master; later runs' title cards are skipped. Writes aiec-guide-full.mp4/.srt, a description with chapter times,
and chapters/aiec-guide-chNN.mp4/.srt (chapter card + scenes, captions shifted).
Env: PREFIX (default aiec-guide) names every file, e.g. PREFIX=aiec-guide-wide for the 16:9 guide; TITLE replaces the
description's first line."""
import json, os, re, subprocess, sys

PREFIX = os.environ.get('PREFIX', 'aiec-guide')

out = sys.argv[1]; runs = list(zip(sys.argv[2::2], sys.argv[3::2]))
os.makedirs(os.path.join(out, 'chapters'), exist_ok=True)
dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def run(cmd): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + cmd, check=True)
def ts(t):
    h, m = int(t // 3600), int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
def parse_srt(p):
    cues = []
    for block in open(p, encoding='utf-8').read().strip().split('\n\n'):
        lines = block.split('\n')
        a, b = [x.strip() for x in lines[1].split('-->')]
        sec = lambda x: (lambda h, m, s: int(h) * 3600 + int(m) * 60 + float(s.replace(',', '.')))(*x.split(':'))
        cues.append((sec(a), sec(b), '\n'.join(lines[2:])))
    return cues
def write_srt(p, cues):
    with open(p, 'w', encoding='utf-8') as fh:
        for i, (a, b, t) in enumerate(cues, 1): fh.write(f'{i}\n{ts(a)} --> {ts(b)}\n{t}\n\n')
def concat(paths, dst):
    lst = dst + '.txt'; open(lst, 'w').write(''.join(f"file '{p}'\n" for p in paths))
    run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', dst]); os.remove(lst)

master, mcues, clock, chap_starts, title = [], [], 0.0, [], None
for ri, (script_path, odir) in enumerate(runs):
    script = json.load(open(script_path, encoding='utf-8'))
    parts = os.path.join(odir, 'parts-v')
    srt = [f for f in os.listdir(odir) if f.endswith('.srt')][0]
    cues = parse_srt(os.path.join(odir, srt))
    rclock = 0.0  # time inside this run's own video
    t_title = dur(os.path.join(parts, '000_title.mp4'))
    if ri == 0: title = os.path.join(parts, '000_title.mp4'); master.append(title); clock += t_title
    rclock += t_title
    for ch in script['chapters']:
        seq = ([os.path.join(parts, f"{ch['id']}_card.mp4")] if ch['num'] > 0 else []) + [os.path.join(parts, f"{s['id']}.mp4") for s in ch['scenes']]
        length = sum(dur(p) for p in seq)
        chap_starts.append((ch, clock if ch['num'] > 0 else 0.0))
        # captions of this chapter, shifted into the master and into the chapter file
        inside = [(a, b, t) for a, b, t in cues if rclock - 0.01 <= a < rclock + length]
        mcues += [(a - rclock + clock, b - rclock + clock, t) for a, b, t in inside]
        lead = [title] if ch['num'] == 0 else []
        off = dur(title) if ch['num'] == 0 else 0.0
        cfile = os.path.join(out, 'chapters', f"{PREFIX}-ch{ch['num']:02d}.mp4")
        concat(lead + seq, cfile)
        write_srt(cfile[:-4] + '.srt', [(a - rclock + off, b - rclock + off, t) for a, b, t in inside])
        master += seq; clock += length; rclock += length
        print(f"chapter {ch['num']:>2}: {length / 60:.1f} min")
full = os.path.join(out, f'{PREFIX}-full.mp4')
json.dump({'total': clock, 'chapters': [{'id': ch['id'], 'num': ch['num'], 'start': t} for ch, t in chap_starts]},
          open(os.path.join(out, f'{PREFIX}-chapters.json'), 'w'), indent=1)
concat(master, full); write_srt(full[:-4] + '.srt', mcues)
mmss = lambda t: f'{int(t // 3600)}:{int(t % 3600 // 60):02d}:{int(t % 60):02d}' if t >= 3600 else f'{int(t // 60)}:{int(t % 60):02d}'
app = json.load(open(runs[0][0], encoding='utf-8')).get('app', '')
lines = [os.environ.get('TITLE', 'AIEC ॲप — संपूर्ण मराठी मार्गदर्शक (How to use the AIEC app, Marathi)'), '',
         'लिफ्टचा प्रकल्प सर्वेक्षणापासून हस्तांतरणापर्यंत, एकाच ॲपमध्ये. सर्व स्क्रीन ॲपच्या डेमो मोडमधील आहेत — माहिती नमुना आहे, खरे पैसे हलत नाहीत.', '',
         'भाग / Chapters:']
lines += [f"{mmss(t)} भाग {ch['num']}: {ch['title']} · {ch['title_en']}" for ch, t in chap_starts]
lines += ['', f'ॲप उघडा → डेमो पहा: {app}', '', 'प्रत्येक मजला, आमची जबाबदारी.', '',
          'Marathi AI voice: SYSPIN project, IISc Bangalore — "tts_vits_coquiai_MarathiFemale" (CC BY 4.0).']
open(os.path.join(out, f'{PREFIX}-full-description.txt'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('\n'.join(lines)); print(f'full: {clock / 60:.1f} min')
