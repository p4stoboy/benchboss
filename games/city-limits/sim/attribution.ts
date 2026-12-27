import { join } from "node:path";
import { required } from "../src/model";
import { read } from "./compare";
import { verify } from "./report";
import { fixtures, omissions, type simulate } from "./run";
import { type Strategy, strategies } from "./strategies";

// A and D supply complete council baselines for 1.3.0 and 1.4.0. B and C supply
// every field with Services or Transit under swapped scripts. In fields with
// neither mayor the scripts cannot differ, so B reuses A and C reuses D.
// Match by seed and ordered lineup, ignoring nonbaseline controls. Reject
// missing, duplicate, unfinished or unexpected baselines in any arm. Optional
// holdout inputs repeat the design on separate eight-seat fixture blocks.
type Game = ReturnType<typeof simulate>;
type Schedule = ReturnType<typeof fixtures>;
type Arms = [a: Game[], b: Game[], c: Game[], d: Game[]];
const key = (seed: string, lineup: Strategy[]) => JSON.stringify([seed, lineup]);
const affected = ({ lineup }: Schedule[number]) =>
  lineup.includes("services") || lineup.includes("transit");

function align(arm: string, games: Game[], schedule: Schedule, reuse?: Game[]) {
  const index: Record<string, Game> = {};
  for (const game of games) {
    const first = required(game[0]);
    if (first.variant !== "baseline") continue;
    verify(game);
    if (game.some((r) => !r.activity)) throw Error(`${arm} requires council data`);
    const id = key(
      first.seed,
      game.map((r) => r.strategy),
    );
    if (index[id]) throw Error(`Duplicate ${arm} baseline ${id}`);
    index[id] = game;
  }
  const expected = reuse ? schedule.filter(affected).length : schedule.length;
  if (Object.keys(index).length !== expected)
    throw Error(`Expected ${expected} baselines in ${arm}`);
  return schedule.map((f, i) => {
    if (reuse && !affected(f)) return required(reuse[i]);
    const id = key(f.seed, f.lineup);
    const game = index[id];
    if (!game) throw Error(`Missing ${arm} baseline ${id}`);
    return game;
  });
}

function matched([a, b, c, d]: Arms, schedule: Schedule): Arms {
  const old = align("A", a, schedule);
  const current = align("D", d, schedule);
  return [old, align("B", b, schedule, old), align("C", c, schedule, current), current];
}

function summary(games: Game[], name: Strategy) {
  let starts = 0;
  let wins = 0;
  let share = 0;
  let margin = 0;
  for (const game of games) {
    const city = game.find((r) => r.strategy === name);
    if (!city) continue;
    starts++;
    if (city.rank === 1) wins++;
    const rivals = game.filter((r) => r !== city);
    const beaten = rivals.filter((r) => r.score < city.score).length;
    const tied = rivals.filter((r) => r.score === city.score).length;
    share += (beaten + tied / 2) / rivals.length;
    margin += city.score - rivals.reduce((sum, r) => sum + r.score, 0) / rivals.length;
  }
  return { starts, wins, share: (100 * share) / starts, margin: margin / starts };
}

const focus: Strategy[] = ["balanced", "transit", "services"];
const order = [...focus, ...strategies.filter((p) => !focus.includes(p))];
const fixed = (x: number) => x.toFixed(2).replace(/^-0\.00$/, "0.00");

function section(label: string, [a, b, c, d]: Arms) {
  const results = order.map((name) => ({
    name,
    a: summary(a, name),
    b: summary(b, name),
    c: summary(c, name),
    d: summary(d, name),
  }));
  const lines = [
    `## ${label} · ${a.length} matches · ${required(results[0]).a.starts} starts per strategy`,
  ];
  const metrics = {
    wins: "Wins",
    share: "Opponents beaten (%) · changes in percentage points",
    margin: "Mean score margin over rivals (points)",
  };
  for (const field of ["wins", "share", "margin"] as const) {
    lines.push(
      "",
      `### ${metrics[field]}`,
      "",
      "| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |",
      "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    );
    for (const row of results) {
      const A = row.a[field];
      const B = row.b[field];
      const C = row.c[field];
      const D = row.d[field];
      const scripts = (B - A + (D - C)) / 2;
      const rules = (C - A + (D - B)) / 2;
      const values = [A, B, C, D, scripts, rules, D - C - B + A, D - A];
      lines.push(
        `| ${row.name} | ${values.map((v) => (field === "wins" ? String(v) : fixed(v))).join(" | ")} |`,
      );
    }
  }
  return lines.join("\n");
}

type Load = (name: string) => Game[];

// Keep the same 64 end-to-end simulations in every contrast. Only the
// omitted orders are fixed. Every later decision may respond to the new city.
function controls([a, b, c, d]: Arms, load: Load) {
  const schedule = fixtures(4).filter((f) => f.lineup.length === 8);
  const extra = (name: string) => align(name, load(name), schedule);
  const lines = [
    "## Policy and rule checks at eight seats",
    "",
    "Each control uses the same 64 starts. Omissions remove chosen orders after planning under 1.3.0. The mayor can respond next turn.",
    "",
    "| Original policy | Orders removed | Wins before → after | Opponents beaten before → after |",
    "| --- | --- | ---: | ---: |",
  ];
  for (const [name, { policy, ids }] of Object.entries(omissions)) {
    if (!name.startsWith("probe-")) continue;
    const games = extra(`probes/${name.slice(6)}`);
    for (const g of games) {
      const actions = required(required(g.find((r) => r.strategy === policy)).actions);
      if (ids.some((id) => actions[id])) throw Error(`Unexpected order in ${name}`);
    }
    const before = summary(a, policy);
    const after = summary(games, policy);
    lines.push(
      `| ${policy} | ${ids.join(", ")} | ${before.wins} → ${after.wins} | ${fixed(before.share)}% → ${fixed(after.share)}% |`,
    );
  }
  lines.push(
    "",
    "Each cell shows wins and opponents beaten. Rows from B to D add rule changes in sequence with the revised scripts fixed. These increments depend on the order. The final two rows change one policy at a time under the new rules.",
    "",
    "| Configuration | Balanced | Transit | Services |",
    "| --- | ---: | ---: | ---: |",
  );
  function row(label: string, games: Game[]) {
    const cells = (["balanced", "transit", "services"] as const).map((name) => {
      const value = summary(games, name);
      return `${value.wins} · ${fixed(value.share)}%`;
    });
    lines.push(`| ${label} | ${cells.join(" | ")} |`);
  }
  row("B · original referee", b);
  row("Add routing and vehicle traffic", extra("routes"));
  row("Add municipal fare recovery", extra("fares"));
  row("D · add current-year welfare", d);
  row("C · new referee with original policies", c);
  row("New referee with only Transit revised", extra("transit-only"));
  row("New referee with only Services revised", extra("services-only"));
  return lines.join("\n");
}

export function attribution(
  a: Game[],
  b: Game[],
  c: Game[],
  d: Game[],
  holdout?: Arms,
  load?: Load,
) {
  const schedule = fixtures(4);
  const cells = matched([a, b, c, d], schedule);
  const eight = (games: Game[]) => games.filter((g) => g.length === 8);
  const fullField: Arms = [eight(cells[0]), eight(cells[1]), eight(cells[2]), eight(cells[3])];
  const reruns = schedule.filter(affected).length;
  const sections = [
    "# City Limits council attribution",
    "| Arm | Referee | Transit and Services scripts |\n| --- | --- | --- |\n| A | 1.3.0 | Original |\n| B | 1.3.0 | Revised |\n| C | 1.4.0 | Original |\n| D | 1.4.0 | Revised |",
    `Each arm uses the same seeds and seat orders. B and C rerun the ${reruns} matches containing Transit or Services. The remaining ${schedule.length - reruns} use A and D respectively. The two scripts change together. Script contributions for unchanged strategies such as Balanced measure their response to revised opponents.`,
    "Each start counts equally. Shared firsts count as wins. Opponents beaten gives half credit for ties. Score margin subtracts the mean rival score in the same match. Reversed seats share seeds.",
    "The script contribution averages B − A and D − C. The rule contribution averages C − A and D − B. These two contributions sum to the total change D − A before rounding. The interaction (D − C) − (B − A) measures how the script effect changes under the new rules. Each contribution already includes half the interaction.",
    section("All field sizes", cells),
    section("Eight seats", fullField),
  ];
  if (holdout) {
    const extra = fixtures(2, 4).filter((f) => f.lineup.length === 8);
    sections.push(section("Holdout at eight seats", matched(holdout, extra)));
  }
  if (load) sections.push(controls(fullField, load));
  return `${sections.join("\n\n")}\n`;
}

if (import.meta.main) {
  const [a, b, c, d, holdout, controlRoot, ...rest] = Bun.argv.slice(2);
  if (!a || !b || !c || !d || rest.length)
    throw Error(
      "Usage: bun games/city-limits/sim/attribution.ts <A> <B> <C> <D> [holdout] [controls]",
    );
  const extra = (arm: string) => read(join(required(holdout), arm));
  process.stdout.write(
    attribution(
      read(a),
      read(b),
      read(c),
      read(d),
      holdout ? [extra("A"), extra("B"), extra("C"), extra("D")] : undefined,
      controlRoot ? (name) => read(join(controlRoot, name)) : undefined,
    ),
  );
}
