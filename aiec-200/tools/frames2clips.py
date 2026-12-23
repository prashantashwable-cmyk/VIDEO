"""Turn a recorded segment (screencast frames + markers) into one CFR MP4 per scene.
Usage: python3 frames2clips.py <segmentDir> <clipsOutDir>
Each frame is shown until the next frame arrives; scenes are cut on the recorder's markers."""
import json, os, subprocess, sys

seg_dir, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)
frames = json.load(open(os.path.join(seg_dir, 'frames.json')))
markers = json.load(open(os.path.join(seg_dir, 'markers.json')))
fdir = os.path.join(seg_dir, 'frames')
# keep the native frame size: desktop recordings 1920x1080, phone 1080x1920 (2.25x device pixels, 1080x1919 set to exactly
# 1080x1920); old phone recordings (430x932) are scaled to 860x1864
W, H = map(int, subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0',
                                          os.path.join(fdir, frames[0]['file'])]).decode().strip().split(','))
SIZE = '1920:1080' if W > H else ('1080:1920' if W >= 1000 else '860:1864')

def frame_at(t):
    """index of the frame visible at time t"""
    idx = 0
    for i, f in enumerate(frames):
        if f['t'] <= t: idx = i
        else: break
    return idx

for m in markers:
    start, end = m['start'], m['end']
    i0 = frame_at(start)
    seq = [(frames[i0]['file'], start)] + [(f['file'], f['t']) for f in frames if start < f['t'] < end]
    lines = []
    for k, (file, t) in enumerate(seq):
        nxt = seq[k + 1][1] if k + 1 < len(seq) else end
        lines.append(f"file '{os.path.join(fdir, file)}'\nduration {max(nxt - t, 0.001):.4f}")
    lines.append(f"file '{os.path.join(fdir, seq[-1][0])}'")  # concat demuxer needs the last file repeated
    lst = os.path.join(out_dir, f"{m['id']}.txt")
    open(lst, 'w').write('\n'.join(lines) + '\n')
    out = os.path.join(out_dir, f"{m['id']}.mp4")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
                    '-vf', f'fps=30,scale={SIZE}:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-crf', '18',
                    '-preset', 'medium', '-t', f'{end - start:.3f}', out], check=True)
    os.remove(lst)
    print(f"{m['id']}: {end - start:.1f}s ({len(seq)} frames)")
