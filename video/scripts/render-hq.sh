#!/bin/sh
# High-quality render for upload: out/hq/keisan-riron-hq.mp4
#   video: lossless PNG frames (the normal render uses JPEG frames) → H.264 CRF 12, preset slow, BT.709
#   audio: public/audio/pv.wav has true peaks of +0.8 dBTP. Limit it at 4× oversampling (so the peaks between
#          samples are caught), then encode AAC 320k with AudioToolbox (ffmpeg's own AAC brings the peaks back up to
#          +1.4 dBTP). The -1.7 dB ceiling leaves the AAC file at about -1.3 dBTP, under the -1 dBTP target.
# The true peak of the result is printed at the end. macOS only (aac_at).
set -eu
cd "$(dirname "$0")/.."
mkdir -p out/hq
CEIL=0.8222 # -1.7 dB
RS="filter_size=64:cutoff=0.97"
ffmpeg -loglevel error -y -i public/audio/pv.wav -af "aformat=sample_fmts=dbl,aresample=192000:$RS,alimiter=limit=$CEIL:attack=1:release=60:level=disabled:asc=1,aresample=48000:$RS" -c:a pcm_s24le out/hq/pv-limited.wav
ffmpeg -loglevel error -y -i out/hq/pv-limited.wav -c:a aac_at -b:a 320k out/hq/pv-limited.m4a
npx remotion render PV out/hq/video.mp4 --image-format=png --crf=12 --x264-preset=slow --color-space=bt709 --muted
ffmpeg -loglevel error -y -i out/hq/video.mp4 -i out/hq/pv-limited.m4a -map 0:v -map 1:a -c copy -movflags +faststart -shortest out/hq/keisan-riron-hq.mp4
echo "wrote out/hq/keisan-riron-hq.mp4"
ffmpeg -nostats -i out/hq/keisan-riron-hq.mp4 -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+I:|Peak:"
