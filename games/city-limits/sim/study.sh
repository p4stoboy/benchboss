#!/usr/bin/env bash
# Run at the repository root. All scratch files stay in a fresh, ignored directory.
set -euo pipefail
workers=${WORKERS:-8}
[[ $workers =~ ^[1-9][0-9]*$ ]] && ((workers <= 32)) || { echo "Use 1–32 workers" >&2; exit 2; }
mkdir -p dist
study=$(mktemp -d dist/city-limits-study.XXXXXXXX)
echo "Study directory $study"
game=games/city-limits
old="$study/$game"
git archive b5c5e56 "$game/src" "$game/RESULTS.md" "$game/COUNCIL.md" | tar -x -C "$study"
cp -R "$game/sim" "$old/"

# Each invocation writes separate shards. The two archived report diffs also
# check that the current classic policy exactly reproduces the prior study.
batch() {
  local runner=$1 group=$2 mode=$3 policy=$4 output=$5 rounds=${6:-4}
  mkdir -p "$output"
  local prefix=$group
  if [[ $policy == no-* ]]; then prefix=$policy; fi
  seq 0 "$((workers-1))" | xargs -P "$workers" -n 1 sh -c '
    bun "$1/sim/run.ts" "$2" "$8" "$3" "$4" "$5" "$6" > "$7-$8.jsonl" || exit 255
  ' run "$runner" "$rounds" "$workers" "$group" "$mode" "$policy" "$output/$prefix"
}

full() {
  for group in baseline controls faceoff; do
    batch "$1" "$group" "$2" "$3" "$study/$4"
  done
  bun "$game/sim/report.ts" 4 "$study/$4/"*.jsonl > "$study/$4.md"
  diff -u "$1/$5.md" "$study/$4.md"
}
full "$old" original classic silent-old RESULTS
full "$old" council classic A COUNCIL
full "$game" original managed silent-new RESULTS
full "$game" council managed D COUNCIL
bun "$game/sim/compare.ts" "$study/A" "$study/D" > "$study/paired.md"
diff -u "$game/COMPARISON.md" "$study/paired.md"
batch "$old" growth council managed "$study/B"
batch "$game" growth council classic "$study/C"
for probe in no-housing no-welcome no-retrofit no-offices no-care no-balanced-retrofit; do
  batch "$old" eight council "$probe" "$study/probes"
done
batch "$old" holdout council classic "$study/holdout/A" 2
batch "$old" holdout council managed "$study/holdout/B" 2
batch "$game" holdout council classic "$study/holdout/C" 2
batch "$game" holdout council managed "$study/holdout/D" 2

# Reverse exactly one rule in each temporary copy. Never change the live game.
for name in pay environment crowding upkeep utilities
do
  m="$study/mechanics/$name"
  mkdir -p "$m"
  cp -R "$game/src" "$game/sim" "$m/"
  case "$name" in
    pay) sed -i 's/return Math.min(PAY_RANGE, Math.max(0, net - 400));/return net >= 800 ? PAY_RANGE : 0;/' "$m/src/population.ts" ;;
    environment) sed -i 's/n \* environmentQuality(ward.air, ward.noise)/n * (ward.clean ? 10000 : 0)/' "$m/src/population.ts" ;;
    crowding) sed -i 's/w.housed += Math.min(4, n);/w.housed += n;/' "$m/src/population.ts" ;;
    upkeep) git show b5c5e56:games/city-limits/src/catalog.ts > "$m/src/catalog.ts" ;;
    utilities) git show b5c5e56:games/city-limits/src/infrastructure.ts > "$m/src/infrastructure.ts" ;;
  esac
  if diff -qr "$game/src" "$m/src"; then echo "No rule change for $name" >&2; exit 1; fi
  batch "$m" eight council managed "$m"
done

bun "$game/sim/attribution.ts" "$study"/{A,B,C,D,probes,holdout,mechanics} > "$study/attribution.md"
diff -u "$game/ATTRIBUTION.md" "$study/attribution.md"
