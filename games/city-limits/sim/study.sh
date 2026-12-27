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
git archive dccf74a "$game/src" "$game/RESULTS.md" "$game/COUNCIL.md" | tar -x -C "$study"
cp -R "$game/sim" "$old/"

# Each invocation writes separate shards. The two archived report diffs also
# check that the archived policies exactly reproduce the prior study.
batch() {
  local runner=$1 group=$2 mode=$3 policy=$4 output=$5 rounds=${6:-4}
  mkdir -p "$output"
  seq 0 "$((workers-1))" | xargs -P "$workers" -n 1 sh -c '
    bun "$1/sim/run.ts" "$2" "$8" "$3" "$4" "$5" "$6" > "$7-$8.jsonl" || exit 255
  ' run "$runner" "$rounds" "$workers" "$group" "$mode" "$policy" "$output/$group"
}

full() {
  for group in baseline controls faceoff; do
    batch "$1" "$group" "$2" "$3" "$study/$4"
  done
  bun "$game/sim/report.ts" 4 "$study/$4/"*.jsonl > "$study/$4.md"
  diff -u "$1/$5.md" "$study/$4.md"
}
full "$old" original revised silent-old RESULTS
full "$old" council revised A COUNCIL
full "$game" original adaptive silent-new RESULTS
full "$game" council adaptive D COUNCIL
bun "$game/sim/compare.ts" "$study/A" "$study/D" > "$study/paired.md"
diff -u "$game/COMPARISON.md" "$study/paired.md"

batch "$old" specialists council adaptive "$study/B"
batch "$game" specialists council revised "$study/C"
batch "$old" omitted council adaptive "$study/B-no-transport"
batch "$game" omitted council revised "$study/C-no-transport"
batch "$old" holdout council revised "$study/holdout/A" 2
batch "$old" holdout council adaptive "$study/holdout/B" 2
batch "$game" holdout council revised "$study/holdout/C" 2
batch "$game" holdout council adaptive "$study/holdout/D" 2
for probe in skip-bus skip-metro skip-bike skip-relief skip-rail skip-welcome skip-homes skip-factory skip-exports skip-levy; do
  batch "$old" eight council "$probe" "$study/probes/$probe"
done
for policy in transit-alone growth-alone industry-alone; do
  batch "$game" eight council "$policy" "$study/$policy"
done

bun "$game/sim/attribution.ts" "$study"/{A,B,C,D,holdout} "$study" > "$study/attribution.md"
diff -u "$game/ATTRIBUTION.md" "$study/attribution.md"
