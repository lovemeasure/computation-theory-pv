"""Plots the loudness of the PV's audio over time (docs/audio/loudness.png).

usage: uvx --with matplotlib python scripts/check/loudness.py public/audio/pv.wav ../docs/audio/loudness.png
Momentary (400 ms) and short-term (3 s) loudness from ffmpeg's ebur128, in LUFS, with the sections of the song.
"""
import subprocess
import sys
import tempfile

import matplotlib

matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager

src, out = sys.argv[1], sys.argv[2]
with tempfile.NamedTemporaryFile(suffix='.txt') as f:
    subprocess.run(
        ['ffmpeg', '-nostats', '-i', src, '-af', f'ebur128=metadata=1,ametadata=print:file={f.name}', '-f', 'null', '-'],
        check=True,
        capture_output=True,
    )
    t, M, S = [], [], []
    cur = None
    for line in open(f.name):
        if line.startswith('frame'):
            cur = float(line.split('pts_time:')[1])
        elif 'r128.M=' in line:
            t.append(cur)
            M.append(max(-50.0, float(line.split('=')[1])))
        elif 'r128.S=' in line:
            S.append(max(-50.0, float(line.split('=')[1])))

for name in ['Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP']:
    if any(name in f.name for f in font_manager.fontManager.ttflist):
        plt.rcParams['font.family'] = name
        break

beat = lambda b: 3.266 + b * 60 / 156.99
SECTIONS = [(0, 3, ''), (3, beat(62), 'イントロ'), (beat(62), beat(222), 'A'), (beat(222), beat(310), 'B'),
            (beat(310), beat(398), 'サビ1'), (beat(398), beat(518), 'B（2周目）'), (beat(518), beat(582), 'サビ2'), (beat(582), 243, 'アウトロ')]

fig, ax = plt.subplots(figsize=(14, 5), dpi=150)
for k, (a, b, name) in enumerate(SECTIONS):
    if k % 2 == 0:
        ax.axvspan(a, b, color='#eef0f4', lw=0)
    ax.text((a + b) / 2, -4.5, name, ha='center', va='bottom', fontsize=9, color='#555')
ax.plot(t, M, color='#9db4d8', lw=0.8, label='モーメンタリー（0.4秒）')
# the keystrokes of the silent prelude, before the song
ax.annotate('冒頭のキー入力（曲の前）', xy=(0.9, -17), xytext=(14, -38), fontsize=9, color='#555',
            arrowprops=dict(arrowstyle='->', color='#888', lw=0.8))
ax.plot(t, S, color='#1f4e9a', lw=2, label='ショートターム（3秒）')
ax.set_xlim(0, t[-1])
ax.set_ylim(-50, -3)
ax.set_xticks(range(0, int(t[-1]) + 1, 15))
ax.set_xticklabels([f'{s // 60}:{s % 60:02d}' for s in range(0, int(t[-1]) + 1, 15)])
ax.set_ylabel('ラウドネス（LUFS）')
ax.grid(axis='y', color='#ddd', lw=0.6)
for s in ['top', 'right']:
    ax.spines[s].set_visible(False)
ax.legend(loc='lower right', frameon=False)
ax.set_title('計算理論PV の音量（ラウドネス）の推移', loc='left', fontsize=13)
fig.tight_layout()
fig.savefig(out)
print(f'wrote {out}')
