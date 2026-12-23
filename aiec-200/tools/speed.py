"""Make 1.5x versions of finished videos: picture and voice both 1.5x faster, voice pitch unchanged (atempo), subtitles retimed.
Each <project>/<path>/<name>.mp4 becomes <project>/1.5x/<path>/<name>-1.5x.mp4 (and .srt beside it, when the source has one).
A full guide is joined from its 1.5x chapters (same encoder settings, so a stream copy), so it is encoded only once.
Usage: python3 speed.py <project dir> <video path relative to it>...      Env: SPEED (default 1.5), CRF (default 21), REUSE=1"""
import os, re, subprocess, sys

proj, rels = sys.argv[1], sys.argv[2:]
S = float(os.environ.get('SPEED', '1.5')); TAG = f'{S:g}x'
CRF = os.environ.get('CRF', '21')

def probe(f, what):
    return subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', what[0], '-show_entries', what[1], '-of', 'csv=p=0', f]).decode().split()

def out_of(rel):
    d, n = os.path.split(rel)
    return os.path.join(proj, TAG, d, n[:-4] + f'-{TAG}.mp4')

def retime_srt(src, dst):
    def t(m):
        h, mi, s, ms = map(int, m.groups()); x = (h * 3600 + mi * 60 + s + ms / 1000) / S
        return f'{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(round((x - int(x)) * 1000)) % 1000:03d}'
    txt = open(src, encoding='utf-8').read()
    open(dst, 'w', encoding='utf-8').write(re.sub(r'(\d\d):(\d\d):(\d\d),(\d\d\d)', t, txt))

def speed(rel):
    src = os.path.join(proj, rel); out = out_of(rel); os.makedirs(os.path.dirname(out), exist_ok=True)
    if not (os.environ.get('REUSE') and os.path.exists(out)):
        ch = probe(src, ('a:0', 'stream=channels'))[0]
        ab = '64k' if ch == '1' else '128k'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src,
                        '-filter_complex', f'[0:v]setpts=PTS/{S},fps=30[v];[0:a]atempo={S}[a]', '-map', '[v]', '-map', '[a]',
                        '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1',
                        '-c:a', 'aac', '-b:a', ab, '-ar', '48000', '-ac', ch, '-movflags', '+faststart', out], check=True)
    if os.path.exists(src[:-4] + '.srt'): retime_srt(src[:-4] + '.srt', out[:-4] + '.srt')
    print(f'{rel} -> {os.path.relpath(out, proj)}  {os.path.getsize(out) / 1e6:.1f} MB', flush=True)

def join(full_rel, chapter_rels):
    out = out_of(full_rel); lst = out + '.txt'
    open(lst, 'w').write(''.join(f"file '{os.path.abspath(out_of(c))}'\n" for c in chapter_rels))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', out], check=True)
    os.remove(lst)
    src_srt = os.path.join(proj, full_rel[:-4] + '.srt')
    if os.path.exists(src_srt): retime_srt(src_srt, out[:-4] + '.srt')
    # YouTube description: chapter times from the faster chapters' own lengths
    desc = os.path.join(proj, full_rel[:-4] + '-description.txt')
    if os.path.exists(desc):
        starts, t = [], 0.0
        for c in chapter_rels:
            starts.append(t); t += float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out_of(c)]))
        fmt = lambda x: f'{int(x // 3600)}:{int(x % 3600 // 60):02d}:{int(x % 60):02d}' if x >= 3600 else f'{int(x // 60)}:{int(x % 60):02d}'
        lines = open(desc, encoding='utf-8').read().split('\n'); k = 0
        for i, L in enumerate(lines):
            m = re.match(r'^(\d+:)?\d+:\d\d (.*)$', L)
            if m and k < len(starts): lines[i] = f'{fmt(starts[k])} {m.group(2)}'; k += 1
        lines[0] += f' · {TAG}'
        open(out[:-4] + '-description.txt', 'w', encoding='utf-8').write('\n'.join(lines))
    print(f'{full_rel} -> {os.path.relpath(out, proj)}  {os.path.getsize(out) / 1e6:.1f} MB (joined from chapters)', flush=True)

fulls = [r for r in rels if r.endswith('-full.mp4')]
for r in rels:
    if r not in fulls: speed(r)
for f in fulls:
    d = os.path.dirname(f); stem = os.path.basename(f)[:-len('-full.mp4')]
    chs = sorted(r for r in rels if r.startswith(os.path.join(d, 'chapters', stem + '-ch')))
    join(f, chs) if chs else speed(f)
