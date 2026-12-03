#!/bin/sh
# Builds public/audio/pv.wav (3 s of prelude with keystrokes + 4:00) from public/audio/logic_magic.wav.
#   song beats 0–398  as is (intro, A, B, chorus 1 and part of the post-chorus)
#   jump to song beat 530 (the build of cycle 2, similar texture), then play to the end
# PV beat b maps to song beat b (b < 398), b + 132 (otherwise).
set -eu
cd "$(dirname "$0")/.."
mkdir -p public/audio
SRC=public/audio/logic_magic.wav
OUT=public/audio/pv.wav
t() { echo "0.266 + $1 * 60 / 156.99" | bc -l; }
# The cut is widened by half the crossfade on both sides so the beat grid stays exact after the seam.
H=0.015
p() { echo "$(t "$1") + $H" | bc -l; }
m() { echo "$(t "$1") - $H" | bc -l; }
# the keystrokes of the silent prelude (scripts/sfx.py) are laid over the start
uvx --with numpy python scripts/sfx.py
ffmpeg -loglevel error -y -i "$SRC" -i public/audio/prelude-sfx.wav -filter_complex "\
[0:a]atrim=0:$(p 398),asetpts=PTS-STARTPTS[a];\
[0:a]atrim=start=$(m 530),asetpts=PTS-STARTPTS[b];\
[a][b]acrossfade=d=0.03:c1=tri:c2=tri,adelay=3000:all=1[song];\
[1:a]aresample=48000[keys];\
[song][keys]amix=inputs=2:duration=first:normalize=0" "$OUT"
echo "wrote $OUT"
