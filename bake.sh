#!/usr/bin/env bash
# Re-bakes the soft light after a piece in walkthrough/house.js is moved, added or removed.
# Usage: bash bake.sh [bounces] [draft rays] [day rays] [evening rays]
set -e
cd "$(dirname "$0")"
g++ -O3 -march=native -ffast-math -std=c++17 bake/bake.cpp -o bake/bake -lembree4 -lpthread
node -e "import('./walkthrough/plan.js').then(async p => (await import('fs')).writeFileSync('bake/rooms.json', JSON.stringify(p.ROOMS)))"
node bake/export.mjs 32
./bake/bake day "${1:-3}" "${2:-25}" "${3:-400}"
./bake/bake eve "${1:-3}" "${2:-25}" "${4:-256}"
python3 bake/post.py
