"""Assemble the detailed 16:9 Marathi guide (1920x1080).
Desk chapters: the app's desktop layout fills the frame; a caption panel sits over the page (clear of the sidebar) at the
bottom, or at the top whenever the highlighted item is down there.
Phone chapters: the phone recording sits in a bezel on the left; the caption column (key phrase, caption, progress) on
the right changes with the narration.
Voice per scene; chapter cards between chapters. Same parts layout as assemble_full.py, so build_master.py joins it.
Usage: python3 assemble_wide.py <script.json> <recDir> <clipsDir> <layersDir> <voiceDir> <outDir> <name>
Env: CRF (default 21), REUSE=1 keeps parts already rendered, ONLY=w3,w7 renders only those chapters' parts."""
import json, os, subprocess, sys

script_path, rec_dir, clips, layers, voice_dir, out_dir, name = sys.argv[1:8]
script = json.load(open(script_path, encoding='utf-8'))
lay = json.load(open(os.path.join(layers, 'layers.json'), encoding='utf-8'))
tmp = os.path.join(out_dir, 'parts-v'); os.makedirs(tmp, exist_ok=True)
VENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', os.environ.get('CRF', '21'), '-pix_fmt', 'yuv420p', '-r', '30',
        '-tune', 'stillimage' if os.environ.get('STILL') else 'film']
AENC = ['-c:a', 'aac', '-b:a', '64k', '-ar', '48000', '-ac', '1']   # speech only: mono keeps the 45-minute master small
TOP, BOTTOM, GAP = 66, 1080, 18          # the demo bar ends ~66 px (44 CSS px at 1.5x)
PX = lay.get('panel_x', 400); SLOT = lay['slot']
ONLY = set(filter(None, os.environ.get('ONLY', '').split(',')))

dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def run(cmd): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + cmd, check=True)
def ts(t):
    h, m = int(t // 3600), int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
def fresh(out): return not (os.environ.get('REUSE') and os.path.exists(out) and os.path.getsize(out) > 0)
def card(png, seconds, out):
    if not fresh(out): return
    run(['-loop', '1', '-t', f'{seconds}', '-i', png, '-f', 'lavfi', '-t', f'{seconds}', '-i', 'anullsrc=r=48000:cl=mono',
         '-vf', f'fade=in:st=0:d=0.4,fade=out:st={seconds - 0.45}:d=0.45,format=yuv420p', *VENC, *AENC, '-shortest', out])

seg_of, focus_of = {}, {}
for seg in sorted(os.listdir(rec_dir)):
    mp = os.path.join(rec_dir, seg, 'markers.json')
    if not os.path.exists(mp): continue
    fp = os.path.join(rec_dir, seg, 'focus.json'); focus_of[seg] = json.load(open(fp)) if os.path.exists(fp) else []
    for m in json.load(open(mp)): seg_of[m['id']] = (seg, m)

def place(seg, m, a, b, h, w, k=1.0):
    """y for a desk caption of size w x h at x=PX, shown at scene time [a,b]: bottom unless the highlight is under it.
    The active highlight is the latest focus before the caption starts plus any during it; only overlap with the panel's
    own columns counts, so a highlight in the sidebar never moves it."""
    yb, yt = BOTTOM - GAP - h, TOP + GAP
    sa, sb = m['start'] + a * k, m['start'] + b * k
    scene_ev = [e for e in focus_of.get(seg, []) if m['start'] - 0.3 <= e['t'] <= sb]
    before = [e for e in scene_ev if e['t'] <= sa]
    ev = ([before[-1]] if before else []) + [e for e in scene_ev if sa < e['t'] <= sb]
    def over(y):
        tot = 0
        for e in ev:
            ox = max(0, min(e['left'] + e['w'], PX + w) - max(e['left'], PX))
            oy = max(0, min(e['top'] + e['h'], y + h + 12) - max(e['top'], y - 12))
            tot += (ox > 0) * oy
        return tot
    return yt if over(yb) > over(yt) else yb

parts, srt, clock = [], [], 0.0
def add(p):
    global clock
    parts.append(p); clock += dur(p)

card(os.path.join(layers, 'card_title.png'), 4.0, os.path.join(tmp, '000_title.mp4')); add(os.path.join(tmp, '000_title.mp4'))
frame = os.path.join(layers, 'phone_frame.png')
for ch in script['chapters']:
    if ch['num'] > 0:
        p = os.path.join(tmp, f"{ch['id']}_card.mp4"); card(os.path.join(layers, f"card_{ch['id']}.png"), 3.0, p); add(p)
    for sc in ch['scenes']:
        sid = sc['id']; clip = os.path.join(clips, f'{sid}.mp4'); wav = os.path.join(voice_dir, f'{sid}.wav')
        out = os.path.join(tmp, f'{sid}.mp4')
        vd = dur(wav); cd = dur(clip) if os.path.exists(clip) else vd + 0.4   # a clip not made yet only counts with ONLY
        spd = min(2.0, cd / (vd + 0.8)) if cd > vd + 2.5 else 1.0
        D = max(cd / spd, vd + 0.4)
        seg, m = seg_of[sid]
        subs = lay['scenes'][sid]['parts']; t0, t1 = 0.2, vd - 0.2; total = sum(c['weight'] for c in subs); t = t0; times = []
        for c in subs: d = (t1 - t0) * c['weight'] / total; times.append((t, t + d)); t += d
        render = fresh(out) and (not ONLY or ch['id'] in ONLY)
        if render:
            inputs = ['-i', clip] + sum((['-i', os.path.join(layers, c['file'])] for c in subs), [])
            if ch['view'] == 'desk':
                inputs += ['-i', wav]
                f = [f'[0:v]setpts=PTS/{spd:.4f},tpad=stop_mode=clone:stop_duration=60,setsar=1[v0]']; last = 'v0'
                for k, ((a, b), c) in enumerate(zip(times, subs)):
                    y = place(seg, m, a, b, c['h'], c['w'], spd)
                    f.append(f'[{1 + k}:v]loop=loop=-1:size=1:start=0,setpts=N/30/TB,format=rgba,fade=in:st={a:.3f}:d=0.18:alpha=1[p{k}]')
                    f.append(f"[{last}][p{k}]overlay={PX}:{y}:enable='between(t,{a:.3f},{b:.3f})'[s{k}]"); last = f's{k}'
                ai = 1 + len(subs)
            else:
                inputs += ['-i', frame, '-i', wav]
                fi, ai = 1 + len(subs), 2 + len(subs)
                f = [f'[1:v]loop=loop=-1:size=1:start=0,setpts=N/30/TB,format=yuv420p[b0]']; last = 'b0'
                # the caption column changes when the next chunk starts; the first one is up from the scene's first frame
                for k in range(1, len(subs)):
                    a = times[k][0]
                    f.append(f'[{1 + k}:v]loop=loop=-1:size=1:start=0,setpts=N/30/TB,format=yuv420p[q{k}]')
                    f.append(f"[{last}][q{k}]overlay=0:0:enable='gte(t,{a:.3f})'[b{k}]"); last = f'b{k}'
                f.append(f"[0:v]setpts=PTS/{spd:.4f},tpad=stop_mode=clone:stop_duration=60,scale={SLOT['w']}:{SLOT['h']}:flags=lanczos,setsar=1[ph]")
                f.append(f"[{fi}:v]loop=loop=-1:size=1:start=0,setpts=N/30/TB,format=rgba[fr]")
                f.append(f"[{last}][ph]overlay={SLOT['x']}:{SLOT['y']}[c0]")
                f.append(f"[c0][fr]overlay=0:0[s]"); last = 's'
            f += [f'[{last}]format=yuv420p[vout]', f'[{ai}:a]apad,atrim=0:{D:.3f}[aout]']
            run(inputs + ['-filter_complex', ';'.join(f), '-map', '[vout]', '-map', '[aout]', '-t', f'{D:.3f}', *VENC, *AENC, out])
        for c, (a, b) in zip(subs, times): srt.append((clock + a, clock + b, c['text']))
        if os.path.exists(out): add(out)
        else: clock += D
        print(f'{sid}: {D:.1f}s' + (f' (sped up {spd:.2f}x)' if spd > 1 else '') + ('' if render else ' (kept)'), flush=True)

if not ONLY:
    lst = os.path.join(tmp, 'list.txt')
    open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', os.path.join(out_dir, f'{name}.mp4')])
with open(os.path.join(out_dir, f'{name}.srt'), 'w', encoding='utf-8') as fh:
    for i, (a, b, text) in enumerate(srt, 1): fh.write(f'{i}\n{ts(a)} --> {ts(b)}\n{text}\n\n')
print(f'{name}: {clock / 60:.1f} min')
