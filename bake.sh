#!/usr/bin/env bash
# Re-bakes the soft light for one style after a piece is moved, added or removed.
# Usage: bash bake.sh [style] [bounces] [draft rays] [day rays] [evening rays]
# Styles: nordic, loft, japandi, straits, industrial (see walkthrough/styles.js)
set -e
cd "$(dirname "$0")"
STYLE="${1:-nordic}"
g++ -O3 -march=native -ffast-math -std=c++17 bake/bake.cpp -o bake/bake -lembree4 -lpthread
node -e "import('./walkthrough/plan.js').then(async p => (await import('fs')).writeFileSync('bake/rooms.json', JSON.stringify(p.ROOMS)))"
node bake/export.mjs 32 "$STYLE"
./bake/bake day "${2:-3}" "${3:-25}" "${4:-400}"
./bake/bake eve "${2:-3}" "${3:-25}" "${5:-256}"
python3 bake/post.py "$STYLE"
