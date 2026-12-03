"""Builds public/audio/prelude-sfx.wav: the keystrokes of the silent prelude (3 s), one per typed character, then Enter.

The song's intro is quiet and the video opens on silence, so a viewer may turn the volume up and be hit by the
song. The keys give the ear a level to set the volume by before the song starts.

Sounds: ../PC-Keyboard04 (Single-Mid: eight separate strokes in one file; Enter-Mid: one stroke). Not in git.
The frames match the terminal in src/scenes/Intro.tsx (typedChars over RUN_AT, Enter on ENTER_KEY).
usage: uvx --with numpy python scripts/sfx.py   (run from video/)
"""
import math
import subprocess

import numpy as np

SR = 48000
FPS = 30
PRELUDE = 3.0
GAIN_DB = 1.0  # keys reach about -16.5 LUFS momentary: under the song (choruses about -7), loud enough to set the volume by
SRC = '../PC-Keyboard04'
OUT = 'public/audio/prelude-sfx.wav'


def load(name):
    raw = subprocess.run(
        ['ffmpeg', '-loglevel', 'error', '-i', f'{SRC}/{name}', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)


def cut(x, onset, length=0.22):
    # from just before the stroke; a short fade at the end so the cut does not click
    a = max(0, int((onset - 0.004) * SR))
    y = x[a : a + int(length * SR)].copy()
    fade = int(0.04 * SR)
    y[-fade:] *= np.linspace(1, 0, fade)[:, None]
    return y


# the same pseudo-random rhythm as typedChars in Intro.tsx
def h(n):
    x = math.sin(n * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


RUN_LEN = 9  # './計算理論.pv'
F0, F1 = 6, 26
ENTER_KEY = 32


def char_frames():
    w = [0.4 + h(k * 1.7 + RUN_LEN) * 1.2 for k in range(RUN_LEN)]
    total = sum(w)

    def typed(frame):
        if frame <= F0:
            return 0
        if frame >= F1:
            return RUN_LEN
        at = (frame - F0) / (F1 - F0) * total
        acc = 0
        for k in range(RUN_LEN):
            acc += w[k]
            if acc > at:
                return k
        return RUN_LEN

    return [f for f in range(F0, F1 + 1) if typed(f) > typed(f - 1)]


single = load('PC-Keyboard04-04(Single-Mid).mp3')
enter = load('PC-Keyboard04-08(Enter-Mid).mp3')
# stroke onsets measured with silencedetect (-45 dB)
strokes = [cut(single, t) for t in [0.125, 0.901, 1.567, 2.233, 2.895, 3.587, 4.414, 5.335]]
enter_stroke = cut(enter, 0.121, 0.4)

out = np.zeros((int(PRELUDE * SR), 2), dtype=np.float32)


def place(y, t, gain_db):
    a = int(t * SR)
    b = min(len(out), a + len(y))
    out[a:b] += y[: b - a] * 10 ** (gain_db / 20)


for i, f in enumerate(char_frames()):
    # a different stroke for each key, and slightly uneven force
    place(strokes[(i * 3) % len(strokes)], f / FPS, GAIN_DB + (h(i * 5.3) - 0.5) * 3)
place(enter_stroke, ENTER_KEY / FPS, GAIN_DB + 1)

pcm = (np.clip(out, -1, 1) * 32767).astype('<i2')
subprocess.run(
    ['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', OUT],
    input=pcm.tobytes(),
    check=True,
)
print(f'wrote {OUT}: keys at frames {char_frames()}, Enter at {ENTER_KEY}')
