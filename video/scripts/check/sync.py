"""Beat-sync check for the PV.

1. Audio: onset strength of pv.wav, sampled around every PV beat; reports the grid offset (where the
   onset peak falls relative to the beat) and the strongest accents.
2. Video: frame-difference energy of the rendered mp4 (downscaled); finds visual events (cuts,
   flashes, big moves) and reports how far each is from the nearest beat / half beat, and whether a
   strong audio accent has a visual event near it.
usage: python sync.py pv.wav video.mp4
"""
import subprocess
import sys

import librosa
import numpy as np

FPS = 30
BEAT = 60 / 156.99
FIRST = 3.266  # 3 s silent prelude + the song's first beat


def beat_of(t):
    return (t - FIRST) / BEAT


wav, mp4 = sys.argv[1], sys.argv[2]

# ---------- audio ----------
y, sr = librosa.load(wav, sr=22050, mono=True)
hop = 256
onset = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
ot = librosa.frames_to_time(np.arange(len(onset)), sr=sr, hop_length=hop)
onset = onset / onset.max()
nbeats = int(beat_of(len(y) / sr))

offsets = []
acc = []
for k in range(nbeats):
    t = FIRST + k * BEAT
    m = (ot > t - 0.12) & (ot < t + 0.12)
    if not m.any():
        continue
    i = np.argmax(onset[m])
    offsets.append((ot[m][i] - t) * 1000)
    acc.append((k, onset[m].max()))
offsets = np.array(offsets)
print(f"grid: median onset offset {np.median(offsets):+.1f} ms, IQR {np.percentile(offsets, 25):+.1f}..{np.percentile(offsets, 75):+.1f} ms")
for lo, hi in [(0, 150), (150, 300), (300, 450), (450, nbeats)]:
    seg = offsets[lo:hi]
    print(f"  beats {lo:3d}-{hi:3d}: median {np.median(seg):+.1f} ms")

# ---------- video ----------
w, h = 96, 54
raw = subprocess.run(
    ['ffmpeg', '-loglevel', 'error', '-i', mp4, '-vf', f'scale={w}:{h},format=gray', '-f', 'rawvideo', '-'],
    capture_output=True, check=True,
).stdout
frames = np.frombuffer(raw, dtype=np.uint8).reshape(-1, h, w).astype(np.float32)
diff = np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))  # diff[i] = change from frame i to i+1
diff_t = (np.arange(len(diff)) + 1) / FPS
# events: local maxima well above the local median
from scipy.ndimage import median_filter

base = median_filter(diff, size=45)
score = diff - base
events = []
for i in range(1, len(score) - 1):
    if score[i] > 6 and score[i] >= score[i - 1] and score[i] >= score[i + 1]:
        events.append(i)

print(f"\nvisual events: {len(events)}")
late = []
for i in events:
    b = beat_of(diff_t[i])
    near = round(b * 2) / 2  # nearest half beat
    off = (b - near) * BEAT * 1000
    if abs(off) > 70:
        late.append((b, off, score[i]))
print(f"events more than 70 ms from a half beat: {len(late)}")
for b, off, sc in late:
    t = FIRST + b * BEAT
    print(f"  beat {b:7.2f}  ({int(t // 60)}:{t % 60:05.2f})  off {off:+6.0f} ms  strength {sc:5.1f}")

# strong accents with no visual event within a quarter beat
thr = np.percentile([a for _, a in acc], 92)
evb = np.array([beat_of(diff_t[i]) for i in events])
miss = [(k, a) for k, a in acc if a >= thr and (len(evb) == 0 or np.min(np.abs(evb - k)) > 0.25)]
print(f"\nstrong accents (top 8%) without a visual event within 1/4 beat: {len(miss)}")
for k, a in miss:
    t = FIRST + k * BEAT
    print(f"  beat {k:4d}  ({int(t // 60)}:{t % 60:05.2f})  accent {a:.2f}")
