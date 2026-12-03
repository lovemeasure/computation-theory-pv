#!/bin/sh
# Renders every frame of the PV at quarter size, near-losslessly, for before/after comparisons (see compare.py).
#   sh scripts/check/regress.sh <name>   → out/regress/<name>.mp4
# Typical use around a refactor:
#   sh scripts/check/regress.sh before   (on the old code)
#   sh scripts/check/regress.sh after    (on the new code)
#   uvx python scripts/check/compare.py out/regress/before.mp4 out/regress/after.mp4
set -eu
cd "$(dirname "$0")/../.."
name=${1:?usage: regress.sh <name>}
mkdir -p out/regress
# no audio, near-lossless H.264 (crf 1; Remotion refuses 0). The encoder is deterministic, so unchanged frames
# come out identical and any difference comes from the drawing
npx remotion render PV "out/regress/$name.mp4" --scale=0.25 --crf=1 --muted --log=error
echo "wrote out/regress/$name.mp4"
