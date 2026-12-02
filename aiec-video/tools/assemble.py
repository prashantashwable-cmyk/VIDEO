"""Assemble the explainer video from scene clips + PNG layers (+ optional voice per scene).
Usage: python3 assemble.py <script.json> <clipsDir> <layersDir> <outDir> [audioDir]
Writes <outDir>/<name>.mp4 and <name>.srt (Marathi captions with global timings).
If audioDir/<scene>.wav exists, it is used and the scene is extended (last frame held) to fit the voice."""
import json, os, subprocess, sys

script_path, clips, layers, out_dir = sys.argv[1:5]
audio_dir = sys.argv[5] if len(sys.argv) > 5 else None
script = json.load(open(script_path, encoding='utf-8'))
lay = json.load(open(os.path.join(layers, 'layers.json'), encoding='utf-8'))
S, B = lay['layout']['screen'], lay['layout']['bezel']
os.makedirs(out_dir, exist_ok=True)
tmp = os.path.join(out_dir, 'parts'); os.makedirs(tmp, exist_ok=True)
FPS, VENC = 30, ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30']
AENC = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2']

def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))

def run(cmd):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + cmd, check=True)

def card(png, seconds, out):
    run(['-loop', '1', '-t', f'{seconds}', '-i', png, '-f', 'lavfi', '-t', f'{seconds}', '-i', 'anullsrc=r=48000:cl=stereo',
         '-vf', f'fade=in:st=0:d=0.4,fade=out:st={seconds - 0.45}:d=0.45,format=yuv420p', *VENC, *AENC, '-shortest', out])

def srt_time(t):
    h, m = int(t // 3600), int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'

parts, srt, clock = [], [], 0.0
def add(path):
    global clock
    parts.append(path); clock += dur(path)

card(os.path.join(layers, 'card_title.png'), 3.5, os.path.join(tmp, '000_title.mp4')); add(os.path.join(tmp, '000_title.mp4'))
for ch in script['chapters']:
    if ch['num'] > 0:
        p = os.path.join(tmp, f"{ch['id']}_card.mp4"); card(os.path.join(layers, f"card_{ch['id']}.png"), 3.0, p); add(p)
    for sc in ch['scenes']:
        sid = sc['id']; clip = os.path.join(clips, f'{sid}.mp4'); D = dur(clip)
        wav = os.path.join(audio_dir, f'{sid}.wav') if audio_dir else None
        has_voice = bool(wav and os.path.exists(wav))
        if has_voice: D = max(D, dur(wav) + 0.5)
        subs = lay['scenes'][sid]
        # caption timing: proportional to text length across the spoken part of the scene
        t0, t1 = 0.25, D - 0.35; total = sum(c['weight'] for c in subs); t = t0; times = []
        for c in subs:
            d = (t1 - t0) * c['weight'] / total; times.append((t, t + d)); t += d
        inputs = ['-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(layers, f'bg_{sid}.png'), '-i', clip,
                  '-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(layers, 'bezel.png')]
        for c in subs: inputs += ['-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(layers, c['file'])]
        inputs += (['-i', wav] if has_voice else ['-f', 'lavfi', '-t', f'{D:.3f}', '-i', 'anullsrc=r=48000:cl=stereo'])
        ai = 3 + len(subs)
        f = [f"[1:v]scale={S['w']}:{S['h']}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=30[ph]",
             f"[0:v][ph]overlay={S['x']}:{S['y']}:shortest=0[v0]", "[v0][2:v]overlay=0:0[v1]"]
        last = 'v1'
        for k, (a, b) in enumerate(times):
            f.append(f"[{last}][{3 + k}:v]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[s{k}]"); last = f's{k}'
        f.append(f'[{last}]format=yuv420p[vout]')
        f.append(f'[{ai}:a]apad,atrim=0:{D:.3f}[aout]')
        out = os.path.join(tmp, f'{sid}.mp4')
        run(inputs + ['-filter_complex', ';'.join(f), '-map', '[vout]', '-map', '[aout]', '-t', f'{D:.3f}', *VENC, *AENC, out])
        for c, (a, b) in zip(subs, times):
            srt.append((clock + a, clock + b, c['text']))
        add(out)
        print(f'{sid}: {D:.1f}s {"voice" if has_voice else "silent"}')

name = 'aiec-ch00-03' + ('' if audio_dir else '-roughcut')
lst = os.path.join(tmp, 'list.txt')
open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', os.path.join(out_dir, f'{name}.mp4')])
with open(os.path.join(out_dir, f'{name}.srt'), 'w', encoding='utf-8') as fh:
    for i, (a, b, text) in enumerate(srt, 1):
        fh.write(f'{i}\n{srt_time(a)} --> {srt_time(b)}\n{text}\n\n')
print(f'{name}.mp4: {clock / 60:.1f} min')
