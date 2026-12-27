#!/usr/bin/env bash
# Run at the repository root. All scratch files stay in a fresh, ignored directory.
set -euo pipefail
workers=${WORKERS:-8}
[[ $workers =~ ^[1-9][0-9]*$ ]] && ((workers <= 32)) || { echo "Use 1–32 workers" >&2; exit 2; }
mkdir -p dist
study=$(mktemp -d dist/agent-mayor-study.XXXXXXXX)
echo "Study directory $study"
# Both sides of the published comparison use the original simulation APIs.
# The pinned commits predate Agent Mayor's package rename.
path=games/city-limits
old="$study/$path"
game="$study/reference/$path"
mkdir -p "$study/reference"
git archive cc7a4af "$path" | tar -x -C "$study/reference"
git archive d47facc "$path/src" "$path/RESULTS.md" "$path/COUNCIL.md" | tar -x -C "$study"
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
full "$old" original adaptive silent-old RESULTS
full "$old" council adaptive A COUNCIL
full "$game" original responsive silent-new RESULTS
full "$game" council responsive D COUNCIL
bun "$game/sim/compare.ts" "$study/A" "$study/D" > "$study/paired.md"
diff -u "$game/COMPARISON.md" "$study/paired.md"

batch "$old" specialists council responsive "$study/B"
batch "$game" specialists council adaptive "$study/C"
batch "$old" omitted council responsive "$study/B-no-transport"
batch "$game" omitted council adaptive "$study/C-no-transport"
batch "$old" holdout council adaptive "$study/holdout/A" 2
batch "$old" holdout council responsive "$study/holdout/B" 2
batch "$game" holdout council adaptive "$study/holdout/C" 2
batch "$game" holdout council responsive "$study/holdout/D" 2
batch "$old" holdout-omitted council adaptive "$study/holdout-omitted/A" 2
batch "$game" holdout-omitted council responsive "$study/holdout-omitted/D" 2

# Apply one new rule at a time to the archived referee and policies.
for change in college safety; do
  runner="$study/$change-only"
  mkdir -p "$runner"
  cp -R "$old/src" "$game/sim" "$runner/"
  file=services.ts
  if [[ $change == safety ]]; then file=civic.ts; fi
  cp "$game/src/$file" "$runner/src/"
  batch "$runner" eight council adaptive "$study/$change"
done
probes=$(cd "$game" && bun -e 'import { omissions } from "./sim/run.ts";
  console.log(Object.keys(omissions).filter(key => key.startsWith("omit-")).join(" "))')
for probe in $probes; do
  batch "$old" eight council "$probe" "$study/probes/$probe"
done
for policy in balanced-alone services-alone; do
  batch "$game" eight council "$policy" "$study/$policy"
done

bun "$game/sim/attribution.ts" "$study"/{A,B,C,D,holdout} "$study" > "$study/attribution.md"
diff -u "$game/ATTRIBUTION.md" "$study/attribution.md"
