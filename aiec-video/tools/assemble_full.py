"""Assemble the FULL-SCREEN training video: the app fills the whole 1080x1920 frame; one caption panel (chapter pill,
key phrase, Marathi caption) sits just above the app's bottom menu, or just below its header whenever the highlighted
item is down there. Voice per scene; chapter cards between chapters.
Usage: python3 assemble_full.py <script.json> <recDir> <clipsDir> <layersDir> <voiceDir> <outDir> <name>"""
import json, os, subprocess, sys

script_path, rec_dir, clips, layers, voice_dir, out_dir, name = sys.argv[1:8]
script = json.load(open(script_path, encoding='utf-8'))
lay = json.load(open(os.path.join(layers, 'layers.json'), encoding='utf-8'))
tmp = os.path.join(out_dir, 'parts-v'); os.makedirs(tmp, exist_ok=True)
VENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30']
AENC = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2']
NAV_TOP, HEADER_BOTTOM, GAP = 1800, 168, 14   # app bottom menu starts ~1800 px; header (with practice bar) ends ~168 px

dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def run(cmd): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + cmd, check=True)
def ts(t):
    h, m = int(t // 3600), int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
def card(png, seconds, out):
    run(['-loop', '1', '-t', f'{seconds}', '-i', png, '-f', 'lavfi', '-t', f'{seconds}', '-i', 'anullsrc=r=48000:cl=stereo',
         '-vf', f'fade=in:st=0:d=0.4,fade=out:st={seconds - 0.45}:d=0.45,format=yuv420p', *VENC, *AENC, '-shortest', out])

seg_of, focus_of = {}, {}
for seg in sorted(os.listdir(rec_dir)):
    mp = os.path.join(rec_dir, seg, 'markers.json')
    if not os.path.exists(mp): continue
    fp = os.path.join(rec_dir, seg, 'focus.json'); focus_of[seg] = json.load(open(fp)) if os.path.exists(fp) else []
    for m in json.load(open(mp)): seg_of[m['id']] = (seg, m)

def place(seg, m, a, b, h, k=1.0):
    """y for a panel of height h shown at scene time [a,b]: bottom, unless the highlighted item is under it.
    The active highlight is the latest focus before the caption starts (highlights stay on) plus any during it."""
    yb, yt = NAV_TOP - GAP - h, HEADER_BOTTOM + GAP
    sa, sb = m['start'] + a * k, m['start'] + b * k   # k: clip speed-up (scene time -> recording time)
    scene_ev = [e for e in focus_of.get(seg, []) if m['start'] - 0.3 <= e['t'] <= sb]
    ttl = float(os.environ.get('FOCUS_TTL', '1e9'))   # task videos: a tap ring lasts ~1 s, so older taps don't count
    before = [e for e in scene_ev if sa - ttl <= e['t'] <= sa]
    ev = ([before[-1]] if before else []) + [e for e in scene_ev if sa < e['t'] <= sb]
    over = lambda y, ev: sum(max(0, min(e['top'] + e['h'], y + h + 10) - max(e['top'], y - 10)) for e in ev)
    if os.environ.get('PANEL') == 'top': return yt
    if os.environ.get('FOCUS_AHEAD'):
        # task videos: the button this step ends on ("पुढे", "जतन करा") stays visible from the start of the caption, not only
        # once it is tapped. Places: bottom, just above that button, or under the header; the least covered wins.
        ahead = [e for e in focus_of.get(seg, []) if sb < e['t'] <= m['end'] + 0.3]
        ya = min(e['top'] for e in ahead) - GAP - h if ahead else 0
        cands = [yb] + ([ya] if yt < ya < yb else []) + [yt]
        return min(cands, key=lambda y: (over(y, ev) * 3 + over(y, ahead), cands.index(y)))
    return yt if over(yb, ev) > over(yt, ev) else yb

parts, srt, clock = [], [], 0.0
def add(p):
    global clock
    parts.append(p); clock += dur(p)

card(os.path.join(layers, 'card_title.png'), 3.5, os.path.join(tmp, '000_title.mp4')); add(os.path.join(tmp, '000_title.mp4'))
chap_t = []   # where each chapter starts, for the YouTube description
for ch in script['chapters']:
    chap_t.append((0.0 if not chap_t else clock, ch))
    if ch['num'] > 0:
        p = os.path.join(tmp, f"{ch['id']}_card.mp4"); card(os.path.join(layers, f"card_{ch['id']}.png"), 3.0, p); add(p)
    for sc in ch['scenes']:
        sid = sc['id']; clip = os.path.join(clips, f'{sid}.mp4'); wav = os.path.join(voice_dir, f'{sid}.wav')
        vd = dur(wav); cd = dur(clip)
        # a scene whose screen action ran much longer than its narration is played faster (max 2x) instead of sitting silent
        spd = min(2.0, cd / (vd + 0.8)) if cd > vd + 2.5 else 1.0
        D = max(cd / spd, vd + 0.4)
        seg, m = seg_of[sid]
        subs = lay['scenes'][sid]; t0, t1 = 0.2, vd - 0.2; total = sum(c['weight'] for c in subs); t = t0; times = []
        for c in subs: d = (t1 - t0) * c['weight'] / total; times.append((t, t + d)); t += d
        inputs = ['-i', clip] + sum((['-i', os.path.join(layers, c['file'])] for c in subs), []) + ['-i', wav]
        f = [f'[0:v]setpts=PTS/{spd:.4f},tpad=stop_mode=clone:stop_duration=30,setsar=1[v0]']
        last = 'v0'
        for k, ((a, b), c) in enumerate(zip(times, subs)):
            y = place(seg, m, a, b, c['h'], spd)
            f.append(f'[{1 + k}:v]loop=loop=-1:size=1:start=0,setpts=N/30/TB,format=rgba,fade=in:st={a:.3f}:d=0.18:alpha=1[p{k}]')
            f.append(f"[{last}][p{k}]overlay=40:{y}:enable='between(t,{a:.3f},{b:.3f})'[s{k}]"); last = f's{k}'
        ai = 1 + len(subs)
        f += [f'[{last}]format=yuv420p[vout]', f'[{ai}:a]apad,atrim=0:{D:.3f}[aout]']
        out = os.path.join(tmp, f'{sid}.mp4')
        if not (os.environ.get('REUSE') and os.path.exists(out) and os.path.getsize(out) > 0):
            run(inputs + ['-filter_complex', ';'.join(f), '-map', '[vout]', '-map', '[aout]', '-t', f'{D:.3f}', *VENC, *AENC, out])
        for c, (a, b) in zip(subs, times): srt.append((clock + a, clock + b, c['text']))
        add(out)
        print(f'{sid}: {D:.1f}s' + (f' (sped up {spd:.2f}x)' if spd > 1 else ''), flush=True)

lst = os.path.join(tmp, 'list.txt')
open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', os.path.join(out_dir, f'{name}.mp4')])
with open(os.path.join(out_dir, f'{name}.srt'), 'w', encoding='utf-8') as fh:
    for i, (a, b, text) in enumerate(srt, 1): fh.write(f'{i}\n{ts(a)} --> {ts(b)}\n{text}\n\n')
# YouTube / server description: chapter times (the first at 0:00, as YouTube needs), the Practice PIN, the voice credit
mmss = lambda t: f'{int(t // 60)}:{int(t % 60):02d}'
unit = script.get('unit', ['भाग', 'Chapter'])[0]
with open(os.path.join(out_dir, f'{name}-description.txt'), 'w', encoding='utf-8') as fh:
    fh.write(f"AIEC एलिव्हेटर OS — {script['title']}\n\n")
    fh.write('सर्व स्क्रीन सराव मोडमधील आहेत — येथे काहीही खरे नाही. प्रत्येक पायरीचे निवेदन ॲपच्या स्वतःच्या मराठी सूचनेतून आहे.\n\n')
    fh.write(f"{unit} / {script.get('unit', ['', 'Chapter'])[1]}s:\n")
    for t, ch in chap_t: fh.write(f"{mmss(t)} {unit} {ch['num']}: {ch['title']}\n")
    fh.write('\nसराव मोड: प्रत्येक PIN 1111 आहे.\n\n')
    fh.write('Marathi AI voice: SYSPIN project, IISc Bangalore — "tts_vits_coquiai_MarathiFemale" (CC BY 4.0).\n')
print(f'{name}.mp4: {clock / 60:.1f} min')
