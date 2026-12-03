"""Frame-by-frame comparison of two renders of the PV (made by regress.sh).

Every frame is compared with ffmpeg's PSNR. The drawing is deterministic (the grain is seeded by the frame
number), so frames that did not change come out identical (PSNR = inf). Frames below the threshold are
reported as ranges, with their PV beats and video times, so a change can be found in the code.
Measured noise: two renders of the same code differ in about 20 of 7290 frames, at 39.7–42.6 dB (the
drop-shadow glows of the 3SAT ≤p CLIQUE scene and the swarm of tapes). The default threshold sits below that.
usage: python compare.py before.mp4 after.mp4 [threshold_db=38]
exit status: 0 if every frame matches, 1 otherwise
"""
import os
import re
import subprocess
import sys
import tempfile

FPS = 30
BEAT = 60 / 156.99
FIRST = 3.266  # 3 s silent prelude + the song's first beat (video/src/lib/beats.ts)

a, b = sys.argv[1], sys.argv[2]
threshold = float(sys.argv[3]) if len(sys.argv) > 3 else 38.0

with tempfile.TemporaryDirectory() as d:
    stats = os.path.join(d, 'psnr.log')
    subprocess.run(
        ['ffmpeg', '-loglevel', 'error', '-i', a, '-i', b, '-lavfi', f'psnr=stats_file={stats}', '-f', 'null', '-'],
        check=True,
    )
    lines = open(stats).read().splitlines()

frames = []
for line in lines:
    n = int(re.search(r'n:(\d+)', line).group(1)) - 1
    v = re.search(r'psnr_avg:(\S+)', line).group(1)
    frames.append((n, float('inf') if v == 'inf' else float(v)))

bad = [n for n, p in frames if p < threshold]
print(f'{len(frames)} frames compared, {len(bad)} below {threshold} dB')


def where(n):
    t = n / FPS
    return f'{int(t // 60)}:{t % 60:05.2f} (beat {(t - FIRST) / BEAT:.2f})'


# group consecutive frames into ranges
ranges = []
for n in bad:
    if ranges and n == ranges[-1][1] + 1:
        ranges[-1][1] = n
    else:
        ranges.append([n, n])
worst = dict(frames)
for s, e in ranges:
    low = min(worst[k] for k in range(s, e + 1))
    print(f'  frames {s}-{e}  {where(s)} – {where(e)}  min {low:.1f} dB')
sys.exit(1 if bad else 0)
