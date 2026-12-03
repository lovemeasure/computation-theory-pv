"""Finds the frames where the picture moves fast, for the motion-blur experiment (src/lib/blur-windows.json).

Frame-difference energy of a render (downscaled): runs of 3+ frames above the threshold are motion; a single-frame
spike is a cut and is left out. Each run is padded by a frame, and runs 2 frames apart are merged.
usage: python blur-windows.py render.mp4 > src/lib/blur-windows.json
"""
import json
import subprocess
import sys
import tempfile

TH = 2.5

with tempfile.NamedTemporaryFile(suffix='.txt') as f:
    subprocess.run(
        ['ffmpeg', '-loglevel', 'error', '-i', sys.argv[1], '-vf',
         f'scale=480:-1,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file={f.name}',
         '-f', 'null', '-'],
        check=True,
    )
    mov = [0.0] + [float(l.split('=')[1]) for l in open(f.name) if 'YAVG' in l]

runs = []
i = 0
while i < len(mov):
    if mov[i] > TH:
        j = i
        while j < len(mov) and mov[j] > TH:
            j += 1
        if j - i >= 3:
            runs.append([i - 1, j + 1])
        i = j
    else:
        i += 1
merged = []
for a, b in runs:
    if merged and a <= merged[-1][1] + 2:
        merged[-1][1] = max(merged[-1][1], b)
    else:
        merged.append([a, b])
print(json.dumps(merged))
