#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p build
${CC:-cc} -std=c11 -O1 -Wall -Wextra -Wpedantic embed.c -o build/embed
build/embed < 計算理論.c > build/source.h.tmp
mv build/source.h.tmp build/source.h
${CC:-cc} -std=c11 -O1 -Wall -Wextra -Wpedantic -c 計算理論.c -o build/計算理論.o
${CC:-cc} -std=c11 -O1 -Wall -Wextra -Wpedantic -c 画面.c -o build/画面.o
${CC:-cc} build/計算理論.o build/画面.o -o 計算理論.pv
