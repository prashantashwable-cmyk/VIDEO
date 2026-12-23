"""Generate an original, royalty-free background track (made in code, so AIEC owns it).
Usage: python music.py <out.wav> [seconds] [seed]
Warm 96 BPM progression D–A–Bm–G: plucked-string arpeggio (Karplus–Strong), soft pad, bass, kick, shaker, clap.
Ends with a 2.5 s fade so it can sit under a 30–60 s ad."""
import sys
import numpy as np, soundfile as sf

out = sys.argv[1]
secs = float(sys.argv[2]) if len(sys.argv) > 2 else 45.0
rng = np.random.default_rng(int(sys.argv[3]) if len(sys.argv) > 3 else 7)
SR, BPM = 48000, 96
beat = 60 / BPM; bar = 4 * beat
N = int(SR * secs)
mixL, mixR = np.zeros(N), np.zeros(N)

def hz(m): return 440 * 2 ** ((m - 69) / 12)
def put(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR); j = min(N, i + len(sig))
    if i >= N: return
    s = sig[: j - i] * gain
    mixL[i:j] += s * (1 - max(0, pan)); mixR[i:j] += s * (1 + min(0, pan))

def pluck(m, dur=0.9, bright=0.5):
    f = hz(m); p = max(2, int(SR / f)); n = int(SR * dur)
    buf = rng.uniform(-1, 1, p); outp = np.empty(n)
    for k in range(n):
        v = buf[k % p]; outp[k] = v
        buf[k % p] = bright * v + (1 - bright) * 0.5 * (v + buf[(k + 1) % p])  # damped average
        buf[k % p] *= 0.996
    return outp * np.exp(-np.linspace(0, 4, n))

def pad(ms, dur):
    t = np.arange(int(SR * dur)) / SR
    s = sum(np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * hz(m) * 2.003 * t) for m in ms)
    env = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.5)
    return s * env / len(ms)

def kick():
    t = np.arange(int(SR * 0.35)) / SR
    return np.sin(2 * np.pi * (110 * np.exp(-t * 18) + 45) * t) * np.exp(-t * 9)

def noise_hit(dur, decay, hp=True):
    n = rng.normal(0, 1, int(SR * dur))
    if hp: n = np.diff(n, prepend=0)
    return n * np.exp(-np.linspace(0, decay, len(n)))

def bass(m, dur):
    t = np.arange(int(SR * dur)) / SR
    return (np.sin(2 * np.pi * hz(m) * t) + 0.25 * np.sin(4 * np.pi * hz(m) * t)) * np.minimum(1, t / 0.02) * np.exp(-t * 2.2)

# chords (MIDI): D, A, Bm, G
prog = [([62, 66, 69], 50), ([61, 64, 69], 45), ([62, 66, 71], 47), ([62, 67, 71], 43)]
arp = [0, 1, 2, 1, 0, 2, 1, 2]
t, b = 0.0, 0
while t < secs:
    ch, root = prog[b % 4]
    intro = b < 1
    put(pad([m - 12 for m in ch], bar + 0.4), t, 0.10, 0.0)
    for k in range(8):  # eighth-note plucks
        m = ch[arp[k]] + (12 if k in (3, 7) else 0)
        put(pluck(m, 0.8, 0.45), t + k * beat / 2, 0.20, -0.3 if k % 2 else 0.3)
    if not intro:
        for k in range(4):
            put(kick(), t + k * beat, 0.55)
            if k in (1, 3): put(noise_hit(0.18, 22), t + k * beat, 0.06)
            put(bass(root - 12 if k % 2 == 0 else root, beat * 0.9), t + k * beat, 0.32)
        for k in range(8): put(noise_hit(0.06, 40), t + k * beat / 2 + 0.01, 0.018 if k % 2 else 0.01, 0.4)
    t += bar; b += 1

mix = np.stack([mixL, mixR], 1)
fade = int(SR * 2.5); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix[: int(SR * 0.05)] *= np.linspace(0, 1, int(SR * 0.05))[:, None]
mix = np.tanh(mix * 1.2)  # gentle saturation
mix /= np.max(np.abs(mix)) / 0.8
sf.write(out, mix.astype(np.float32), SR)
print(f'{out}: {secs:.1f}s')
