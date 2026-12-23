"""Assemble one vertical ad per role: follow-camera scenes + voice + captions, end card with QR,
original music ducked under the voice, loudness set for social apps (-14 LUFS).
Usage: python3 assemble_ads.py <ads.json> <recDir> <clipsDir> <layersDir> <voiceDir> <music.wav> <outDir> [adId ...]"""
import json, os, subprocess, sys

ads_path, rec_dir, clips, layers, voice_dir, music, out_dir = sys.argv[1:8]
only = sys.argv[8:]
ads = json.load(open(ads_path, encoding='utf-8'))
lay = json.load(open(os.path.join(layers, 'layers.json'), encoding='utf-8'))
L = lay['layout']; SC = L['screen']; REC_W, REC_H, CROP_H = L['rec']['w'], L['rec']['h'], L['cropH']
tmp = os.path.join(out_dir, 'parts-ads'); os.makedirs(tmp, exist_ok=True)
VENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30']
AENC = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2']
MOVE, LEAD, END = 0.6, 0.25, 3.5

dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def run(cmd): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + cmd, check=True)
def srt_time(t):
    h, m = int(t // 3600), int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
NAV_TOP = 1770  # device px: taps at or below this are the app's bottom menu (tab change -> camera to top)
def cam_y(ev):
    if ev['top'] >= NAV_TOP: return 0.0
    y = ev['top'] - 40 if ev['h'] >= CROP_H * 0.85 else ev['top'] + ev['h'] / 2 - CROP_H * 0.45
    return max(0, min(REC_H - CROP_H, y))
def cam_expr(y0, keys):
    pieces, prev = [], y0
    for t, y in keys: pieces.append((t, prev, y)); prev = y
    expr = f'{prev:.1f}'
    for t, a, b in reversed(pieces):
        s = f'clip((t-{t:.3f})/{MOVE},0,1)'
        expr = f'if(lt(t,{t + MOVE:.3f}),({a:.1f}+({b - a:.1f})*({s}*{s}*(3-2*{s}))),{expr})'
    return expr

seg_of, focus_of = {}, {}
for seg in sorted(os.listdir(rec_dir)):
    mp = os.path.join(rec_dir, seg, 'markers.json')
    if not os.path.exists(mp): continue
    fp = os.path.join(rec_dir, seg, 'focus.json'); focus_of[seg] = json.load(open(fp)) if os.path.exists(fp) else []
    for m in json.load(open(mp)): seg_of[m['id']] = (seg, m)

for ad in ads['chapters']:
    if only and ad['id'] not in only: continue
    parts, srt, clock, cam_last = [], [], 0.0, {}
    for sc in ad['scenes']:
        sid = sc['id']; clip = os.path.join(clips, f'{sid}.mp4'); wav = os.path.join(voice_dir, f'{sid}.wav')
        vd = dur(wav); D = max(dur(clip), vd + 0.35)
        seg, m = seg_of[sid]
        keys = []
        for e in [e for e in focus_of[seg] if m['start'] - 0.2 <= e['t'] < m['end']]:
            y, t = cam_y(e), max(0.0, e['t'] - m['start'] - LEAD)
            if not keys or abs(y - keys[-1][1]) > 40: keys.append((t, y))
        y0 = cam_last.get(seg)
        if y0 is None: y0 = keys[0][1] if keys and keys[0][0] < 1.5 else 0.0
        if keys and keys[0][0] < 0.05: y0 = keys[0][1]; keys = keys[1:]
        cam_last[seg] = keys[-1][1] if keys else y0
        subs = lay['scenes'][sid]; t0, t1 = 0.15, vd - 0.15; total = sum(c['weight'] for c in subs); t = t0; times = []
        for c in subs: d = (t1 - t0) * c['weight'] / total; times.append((t, t + d)); t += d
        inputs = ['-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(layers, f'bg_{sid}.png'), '-i', clip,
                  '-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(layers, 'frame.png')]
        for c in subs: inputs += ['-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(layers, c['file'])]
        inputs += ['-i', wav]; ai = 3 + len(subs)
        f = [f"[1:v]tpad=stop_mode=clone:stop_duration=30,crop={REC_W}:{CROP_H}:0:'{cam_expr(y0, keys)}',scale={SC['w']}:{SC['h']}:flags=lanczos,setsar=1[ph]",
             f"[0:v][ph]overlay={SC['x']}:{SC['y']}:shortest=0[v0]", '[v0][2:v]overlay=0:0[v1]']
        last = 'v1'
        for k, (a, b) in enumerate(times):
            f.append(f"[{last}][{3 + k}:v]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[s{k}]"); last = f's{k}'
        f += [f'[{last}]format=yuv420p[vout]', f'[{ai}:a]apad,atrim=0:{D:.3f}[aout]']
        out = os.path.join(tmp, f'{sid}.mp4')
        if not (os.environ.get('REUSE') and os.path.exists(out) and os.path.getsize(out) > 0):
            run(inputs + ['-filter_complex', ';'.join(f), '-map', '[vout]', '-map', '[aout]', '-t', f'{D:.3f}', *VENC, *AENC, out])
        for c, (a, b) in zip(subs, times): srt.append((clock + a, clock + b, c['text']))
        parts.append(out); clock += dur(out)
    end = os.path.join(tmp, f"{ad['id']}_end.mp4")
    E = max(2.5, min(END, 59.5 - clock))   # keep every ad under 60 s (WhatsApp Status limit): shorten the end card if needed
    run(['-loop', '1', '-t', f'{E}', '-i', os.path.join(layers, lay['ends'][ad['id']]), '-f', 'lavfi', '-t', f'{E}', '-i', 'anullsrc=r=48000:cl=stereo',
         '-vf', 'fade=in:st=0:d=0.3,format=yuv420p', *VENC, *AENC, '-shortest', end])
    parts.append(end); clock += E
    lst = os.path.join(tmp, f"{ad['id']}_list.txt"); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    raw = os.path.join(tmp, f"{ad['id']}_raw.mp4")
    run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', raw])
    name = f"aiec-ad-{ad['id']}-{ad['code']}"
    # music: duck under the voice, rise for the end card, fade out; then social loudness
    fc = (f"[1:a]atrim=0:{clock:.3f},asetpts=PTS-STARTPTS,volume='if(gt(t,{clock - E:.3f}),1.7,0.5)':eval=frame,afade=t=out:st={clock - 1.6:.3f}:d=1.6[m];"
          f"[0:a]asplit=2[v][sc];[m][sc]sidechaincompress=threshold=0.015:ratio=12:attack=15:release=400[md];"
          f"[v][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]")
    run(['-i', raw, '-i', music, '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', *AENC, '-movflags', '+faststart',
         os.path.join(out_dir, f'{name}.mp4')])
    with open(os.path.join(out_dir, f'{name}.srt'), 'w', encoding='utf-8') as fh:
        for i, (a, b, text) in enumerate(srt, 1): fh.write(f'{i}\n{srt_time(a)} --> {srt_time(b)}\n{text}\n\n')
    print(f"{name}.mp4: {clock:.1f}s", flush=True)
