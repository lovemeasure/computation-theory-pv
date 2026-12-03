#!/bin/sh
# Runs each quine shown in the PV and checks that it prints exactly its own source.
set -u
cd "$(dirname "$0")"
T=$(mktemp -d)
chk() { name=$1; shift; out=$("$@" 2>&1); [ "$out" = "$(cat "$name")" ] && echo "OK   $name" || echo "FAIL $name"; }
chk q.py python3 q.py
chk q.cjs node q.cjs  # .cjs: sloppy mode (the package is an ES module)
chk q.rb ruby q.rb
chk q.pl perl q.pl
gcc -std=c89 -w q.c -o "$T/c" && chk q.c "$T/c"
chk q.go go run q.go
chk q.sh bash q.sh
rustc -o "$T/rs" q.rs && chk q.rs "$T/rs"
swiftc -o "$T/sw" q.swift 2>/dev/null && chk q.swift "$T/sw"
