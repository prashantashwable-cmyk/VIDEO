"""Assemble the vertical (1080x1920) explainer with voice and a follow-camera.
Usage: python3 assemble_vertical.py <script.json> <recDir> <clipsDir> <layersDir> <voiceDir> <outDir> [name]
The screen window shows a slice of the recording; the slice pans smoothly to each logged tap/highlight
(recDir/<segment>/focus.json). Each scene uses voiceDir/<scene>.wav and captions timed across the voice."""
import json, os, subprocess, sys

script_path, rec_dir, clips, layers, voice_dir, out_dir = sys.argv[1:7]
name = sys.argv[7] if len(sys.argv) > 7 else 'aiec-ch00-03-vertical'
script = json.load(open(script_path, encoding='utf-8'))
lay = json.load(open(os.path.join(layers, 'layers.json'), encoding='utf-8'))
L = lay['layout']; SC = L['screen']; REC_W, REC_H, CROP_H = L['rec']['w'], L['rec']['h'], L['cropH']
os.makedirs(out_dir, exist_ok=True)
tmp = os.path.join(out_dir, 'parts-v'); os.makedirs(tmp, exist_ok=True)
VENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30']
AENC = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2']
MOVE = 0.6     # seconds for a camera move
LEAD = 0.25    # camera starts moving slightly before the tap/highlight

def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))

def run(cmd):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + cmd, check=True)

def srt_time(t):
    h, m = int(t // 3600), int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'

NAV_TOP = 1740  # device px: taps at or below this are the bottom menu (tab change -> camera to top)
def cam_y(ev):
    """top of the camera slice that frames a focus rect (device px of the recording)"""
    if ev['top'] >= NAV_TOP: return 0.0
    if ev['h'] >= CROP_H * 0.85: y = ev['top'] - 40
    else: y = ev['top'] + ev['h'] / 2 - CROP_H * 0.45
    return max(0, min(REC_H - CROP_H, y))

def cam_expr(y0, keys):
    """ffmpeg expression for the slice top over time t: hold, then ease (smoothstep) to each key"""
    expr, prev = f'{y0:.1f}', y0
    pieces = []
    for t, y in keys:
        pieces.append((t, prev, y)); prev = y
    # build from the last key backwards so each key wraps the later ones
    expr = f'{prev:.1f}'
    for t, a, b in reversed(pieces):
        s = f'clip((t-{t:.3f})/{MOVE},0,1)'
        move = f'({a:.1f}+({b - a:.1f})*({s}*{s}*(3-2*{s})))'
        expr = f'if(lt(t,{t + MOVE:.3f}),{move},{expr})'
    return expr

# scene -> (segment markers, focus events)
seg_of, focus_of = {}, {}
for seg in sorted(os.listdir(rec_dir)):
    mpath = os.path.join(rec_dir, seg, 'markers.json')
    if not os.path.exists(mpath): continue
    marks = json.load(open(mpath)); fpath = os.path.join(rec_dir, seg, 'focus.json')
    focus = json.load(open(fpath)) if os.path.exists(fpath) else []
    for m in marks: seg_of[m['id']] = (seg, m); focus_of[seg] = focus

def card(png, seconds, out):
    run(['-loop', '1', '-t', f'{seconds}', '-i', png, '-f', 'lavfi', '-t', f'{seconds}', '-i', 'anullsrc=r=48000:cl=stereo',
         '-vf', f'fade=in:st=0:d=0.4,fade=out:st={seconds - 0.45}:d=0.45,format=yuv420p', *VENC, *AENC, '-shortest', out])

parts, srt, clock, cam_last = [], [], 0.0, {}
def add(p):
    global clock
    parts.append(p); clock += dur(p)

card(os.path.join(layers, 'card_title.png'), 3.5, os.path.join(tmp, '000_title.mp4')); add(os.path.join(tmp, '000_title.mp4'))
for ch in script['chapters']:
    if ch['num'] > 0:
        p = os.path.join(tmp, f"{ch['id']}_card.mp4"); card(os.path.join(layers, f"card_{ch['id']}.png"), 3.0, p); add(p)
    for sc in ch['scenes']:
        sid = sc['id']; clip = os.path.join(clips, f'{sid}.mp4'); wav = os.path.join(voice_dir, f'{sid}.wav')
        vd = dur(wav); D = max(dur(clip), vd + 0.4)
        seg, m = seg_of[sid]
        evs = [e for e in focus_of[seg] if m['start'] - 0.2 <= e['t'] < m['end']]
        keys = []
        for e in evs:
            y = cam_y(e); t = max(0.0, e['t'] - m['start'] - LEAD)
            if not keys or abs(y - keys[-1][1]) > 40: keys.append((t, y))
        y0 = cam_last.get(seg)
        if y0 is None: y0 = keys[0][1] if keys and keys[0][0] < 1.5 else 0.0
        if keys and keys[0][0] < 0.05: y0 = keys[0][1]; keys = keys[1:]
        cam_last[seg] = keys[-1][1] if keys else y0
        expr = cam_expr(y0, keys)
        subs = lay['scenes'][sid]
        t0, t1 = 0.2, vd - 0.2; total = sum(c['weight'] for c in subs); t = t0; times = []
        for c in subs:
            d = (t1 - t0) * c['weight'] / total; times.append((t, t + d)); t += d
        # still images are decoded once and repeated in memory (loop filter) — much faster than -loop inputs
        inputs = ['-i', os.path.join(layers, f'bg_{sid}.png'), '-i', clip, '-i', os.path.join(layers, 'frame.png')]
        for c in subs: inputs += ['-i', os.path.join(layers, c['file'])]
        inputs += ['-i', wav]
        ai = 3 + len(subs)
        still = lambda i: f'[{i}:v]loop=loop=-1:size=1:start=0,setpts=N/30/TB[p{i}]'
        f = [still(0), still(2)] + [still(3 + k) for k in range(len(subs))]
        f += [f"[1:v]tpad=stop_mode=clone:stop_duration=30,crop={REC_W}:{CROP_H}:0:'{expr}',scale={SC['w']}:{SC['h']}:flags=lanczos,setsar=1[ph]",
             f"[p0][ph]overlay={SC['x']}:{SC['y']}:shortest=0[v0]", '[v0][p2]overlay=0:0[v1]']
        last = 'v1'
        for k, (a, b) in enumerate(times):
            f.append(f"[{last}][p{3 + k}]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[s{k}]"); last = f's{k}'
        f += [f'[{last}]format=yuv420p[vout]', f'[{ai}:a]apad,atrim=0:{D:.3f}[aout]']
        out = os.path.join(tmp, f'{sid}.mp4')
        if os.environ.get('REUSE') and os.path.exists(out) and os.path.getsize(out) > 0:
            for c, (a, b) in zip(subs, times): srt.append((clock + a, clock + b, c['text']))
            add(out); print(f'{sid}: reused'); continue
        run(inputs + ['-filter_complex', ';'.join(f), '-map', '[vout]', '-map', '[aout]', '-t', f'{D:.3f}', *VENC, *AENC, out])
        for c, (a, b) in zip(subs, times): srt.append((clock + a, clock + b, c['text']))
        add(out)
        print(f'{sid}: {D:.1f}s, camera moves {len(keys)}')

lst = os.path.join(tmp, 'list.txt')
open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', os.path.join(out_dir, f'{name}.mp4')])
with open(os.path.join(out_dir, f'{name}.srt'), 'w', encoding='utf-8') as fh:
    for i, (a, b, text) in enumerate(srt, 1): fh.write(f'{i}\n{srt_time(a)} --> {srt_time(b)}\n{text}\n\n')
print(f'{name}.mp4: {clock / 60:.1f} min')
