"""Assemble one full-screen vertical ad per role: app clip (fills the 1080x1920 frame) + Marathi voice + caption box,
end card with QR, original music ducked under the voice, loudness set for social apps (-14 LUFS).
Usage: python3 assemble_fs.py <ads.json> <clipsDir> <layersDir> <voiceDir> <music.wav> <outDir> [adId ...]
Also used for the tutorials (same script format); writes .srt and a YouTube .chapters.txt next to each video.
FRAME=desk: 16:9 1920x1080 (the office series)."""
import json, os, shutil, subprocess, sys, tempfile

ads_path, clips, layers, voice_dir, music, out_dir = sys.argv[1:7]
out_dir = os.path.abspath(out_dir); os.makedirs(out_dir, exist_ok=True)
only = sys.argv[7:]
ads = json.load(open(ads_path, encoding='utf-8'))
lay = json.load(open(os.path.join(layers, 'layers.json'), encoding='utf-8'))
tmp = tempfile.mkdtemp(prefix='aiec-parts-')  # per-scene parts; removed at the end
VENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30']
AENC = ['-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2']
END = 3.5
SIZE = '1920:1080' if os.environ.get('FRAME') == 'desk' else '1080:1920'

dur = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def run(cmd): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + cmd, check=True)
def srt_time(t):
    h, m = int(t // 3600), int(t % 3600 // 60); s = t % 60
    return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'

for ad in ads['chapters']:
    if only and ad['id'] not in only: continue
    parts, srt, clock, chapters = [], [], 0.0, []
    for sc in ad['scenes']:
        chapters.append((clock, sc['key']))
        sid = sc['id']; clip = os.path.join(clips, f'{sid}.mp4'); wav = os.path.join(voice_dir, f'{sid}.wav')
        vd = dur(wav); D = max(dur(clip), vd + 0.3)
        subs = lay['scenes'][sid]; t0, t1 = 0.1, vd - 0.1; total = sum(c['weight'] for c in subs); t = t0; times = []
        for c in subs: d = (t1 - t0) * c['weight'] / total; times.append((t, t + d)); t += d
        times[-1] = (times[-1][0], D)           # last caption stays until the cut
        inputs = ['-i', clip]
        for c in subs: inputs += ['-loop', '1', '-t', f'{D:.3f}', '-i', os.path.join(layers, c['file'])]
        inputs += ['-i', wav]; ai = 1 + len(subs)
        f = [f'[0:v]tpad=stop_mode=clone:stop_duration=30,scale={SIZE},setsar=1[v0]']
        last = 'v0'
        for k, (a, b) in enumerate(times):
            f.append(f"[{last}][{1 + k}:v]overlay=0:0:enable='between(t,{a:.3f},{b:.3f})'[s{k}]"); last = f's{k}'
        f += [f'[{last}]format=yuv420p[vout]', f'[{ai}:a]apad,atrim=0:{D:.3f}[aout]']
        out = os.path.join(tmp, f'{sid}.mp4')
        run(inputs + ['-filter_complex', ';'.join(f), '-map', '[vout]', '-map', '[aout]', '-t', f'{D:.3f}', *VENC, *AENC, out])
        for c, (a, b) in zip(subs, times): srt.append((clock + a, clock + min(b, D - 0.05), c['text']))
        parts.append(out); clock += dur(out)
    end = os.path.join(tmp, f"{ad['id']}_end.mp4")
    run(['-loop', '1', '-t', f'{END}', '-i', os.path.join(layers, lay['ends'][ad['id']]), '-f', 'lavfi', '-t', f'{END}', '-i', 'anullsrc=r=48000:cl=stereo',
         '-vf', 'fade=in:st=0:d=0.3,format=yuv420p', *VENC, *AENC, '-shortest', end])
    parts.append(end); clock += END
    lst = os.path.join(tmp, f"{ad['id']}_list.txt"); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    raw = os.path.join(tmp, f"{ad['id']}_raw.mp4")
    run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', raw])
    name = f"{os.environ.get('PREFIX', 'aiec-studio-ad')}-{ad['id']}-{ad['code']}"   # PREFIX=aiec-studio-tut for tutorials
    fc = (f"[1:a]atrim=0:{clock:.3f},asetpts=PTS-STARTPTS,volume='if(gt(t,{clock - END:.3f}),1.7,0.5)':eval=frame,afade=t=out:st={clock - 1.6:.3f}:d=1.6[m];"
          f"[0:a]asplit=2[v][sc];[m][sc]sidechaincompress=threshold=0.015:ratio=12:attack=15:release=400[md];"
          f"[v][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,aresample=192000,alimiter=limit=0.70:level=disabled,aresample=48000,alimiter=limit=0.75:level=disabled[a]")
    # peaks: band-limit to 48 kHz, limit at 192 kHz (catches peaks between samples), guard the 48 kHz samples again;
    # with the room left for the AAC encoder this ends near -2.5 dBTP (social apps and YouTube ask for -1 or lower)
    run(['-i', raw, '-i', music, '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', *AENC, '-movflags', '+faststart',
         os.path.join(out_dir, f'{name}.mp4')])
    with open(os.path.join(out_dir, f'{name}.srt'), 'w', encoding='utf-8') as fh:
        for i, (a, b, text) in enumerate(srt, 1): fh.write(f'{i}\n{srt_time(a)} --> {srt_time(b)}\n{text}\n\n')
    # YouTube chapter list (paste into the description; YouTube needs the first at 0:00 and each at least 10 s long)
    keep = [c for i, c in enumerate(chapters) if i == 0 or c[0] - chapters[i - 1][0] >= 10]
    with open(os.path.join(out_dir, f'{name}.chapters.txt'), 'w', encoding='utf-8') as fh:
        for t, key in keep: fh.write(f'{int(t // 60)}:{int(t % 60):02d} {key}\n')
    print(f"{name}.mp4: {clock:.1f}s", flush=True)
shutil.rmtree(tmp, ignore_errors=True)
