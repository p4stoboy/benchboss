import { join } from "node:path";
import { required } from "../src/model";
import { read } from "./compare";
import { verify } from "./report";
import { fixtures, omissions, type simulate } from "./run";
import { strategies } from "./strategies";

type Game = ReturnType<typeof simulate>;
const key = (seed: string, lineup: string[]) => JSON.stringify([seed, lineup]);
const starts = fixtures(4).filter((f) => f.lineup.includes("growth"));

const eight = starts.filter((f) => f.lineup.length === 8);
const extra = fixtures(6)
  .filter((f) => f.lineup.length === 8)
  .slice(eight.length);

function matched(games: Game[], schedule = starts) {
  const index: Record<string, Game> = {};
  for (const game of games) {
    const first = required(game[0]);
    if (first.variant !== "baseline" || !game.some((r) => r.strategy === "growth")) continue;
    verify(game);
    if (game.some((r) => !r.activity)) throw Error("Expected council data");
    const id = key(
      first.seed,
      game.map((r) => r.strategy),
    );
    if (index[id]) throw Error(`Duplicate Growth start ${id}`);
    index[id] = game;
  }
  if (Object.keys(index).length !== schedule.length)
    throw Error(`Expected ${schedule.length} Growth starts`);
  return schedule.map(({ seed, lineup }) => {
    const id = key(seed, lineup);
    const game = index[id];
    if (!game) throw Error(`Missing Growth start ${id}`);
    const growth = required(game[lineup.indexOf("growth")]);
    const rivals = game.filter((r) => r !== growth);
    const beaten = rivals.filter((r) => r.score < growth.score).length;
    const tied = rivals.filter((r) => r.score === growth.score).length;
    return {
      game,
      n: growth.n,
      rank: growth.rank,
      share: (100 * (beaten + tied / 2)) / rivals.length,
      margin: growth.score - rivals.reduce((s, r) => s + r.score, 0) / rivals.length,
      population: required(required(growth.snapshots.at(-1))[1]),
      net: growth.directNet,
    };
  });
}

function summary(games: ReturnType<typeof matched>, eight: boolean) {
  const rows = games.filter((r) => !eight || r.n === 8);
  const mean = (field: "share" | "rank" | "margin" | "population" | "net") =>
    rows.reduce((s, r) => s + r[field], 0) / rows.length;
  return {
    count: rows.length,
    wins: rows.filter((r) => r.rank === 1).length,
    share: mean("share"),
    rank: mean("rank"),
    population: mean("population"),
    net: mean("net"),
    margin: mean("margin"),
  };
}

const fixed = (n: number) => n.toFixed(2);
function section(
  cells: ReturnType<typeof matched>[],
  eight: boolean,
  label = eight ? "Eight seats" : "All field sizes",
) {
  const results = cells.map((games) => summary(games, eight));
  const labels = [
    "A · old / classic",
    "B · old / managed",
    "C · new / classic",
    "D · new / managed",
  ];
  const lines = [
    `## ${label} · ${required(results[0]).count} Growth starts`,
    "",
    "| Rules / Growth script | Wins | Opponents beaten | Mean rank | Final population | Net intercity migration | Score margin |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...results.map(
      (r, i) =>
        `| ${labels[i]} | ${r.wins} | ${fixed(r.share)}% | ${fixed(r.rank)} | ${fixed(r.population)} | ${fixed(r.net)} | ${fixed(r.margin)} |`,
    ),
    "",
    "| Change | Opponents beaten (pp) | Score margin (points) |",
    "| --- | ---: | ---: |",
  ];
  function effect(label: string, delta: (a: number, b: number, c: number, d: number) => number) {
    const change = (field: "share" | "margin") => {
      const [a, b, c, d] = results.map((r) => r[field]);
      return fixed(delta(required(a), required(b), required(c), required(d)));
    };
    lines.push(`| ${label} | ${change("share")} | ${change("margin")} |`);
  }
  effect("Script under old rules (B − A)", (a, b) => b - a);
  effect("Script under new rules (D − C)", (_a, _b, c, d) => d - c);
  effect("Rules with classic Growth (C − A)", (a, _b, c) => c - a);
  effect("Rules with managed Growth (D − B)", (_a, b, _c, d) => d - b);
  effect("Interaction (D − C − B + A)", (a, b, c, d) => d - c - b + a);
  effect("Script contribution", (a, b, c, d) => (b - a + (d - c)) / 2);
  effect("Rules contribution", (a, b, c, d) => (c - a + (d - b)) / 2);
  effect("Combined (D − A)", (a, _b, _c, d) => d - a);
  if (eight) {
    lines.push(
      "",
      "| Script | Wins A | Wins B | Wins C | Wins D |",
      "| --- | ---: | ---: | ---: | ---: |",
    );
    for (const name of strategies) {
      const wins = cells.map(
        (cell) =>
          cell.filter(
            ({ game, n }) => n === 8 && game.some((r) => r.strategy === name && r.rank === 1),
          ).length,
      );
      lines.push(`| ${name} | ${wins.join(" | ")} |`);
    }
  }
  return lines.join("\n");
}

export function attribution(
  oldClassic: Game[],
  oldManaged: Game[],
  newClassic: Game[],
  newManaged: Game[],
) {
  const cells = [oldClassic, oldManaged, newClassic, newManaged].map((games) => matched(games));
  return `${[
    "# Growth attribution",
    "Old rules are 1.2.0 and new rules are 1.3.0. Each baseline council start has equal weight. Wins include tied firsts. Opponents beaten gives half credit for ties. Margin is Growth’s score minus the mean rival score. Population and net intercity migration are means at year 100.",
    section(cells, false),
    section(cells, true),
    "Contributions average the two orders of changing script and rules, splitting the interaction evenly. They sum to the combined change before rounding. These are effects for these scripted opponents and seeds, including their responses. Reversed seats reuse seeds. The rules comparison measures the whole patch together.",
  ].join("\n\n")}\n`;
}

export function removalStudy(baseline: Game[], load: (experiment: string) => Game[]) {
  const reference = matched(
    baseline.filter((g) => g.length === 8),
    eight,
  );
  const lines = [
    "## Single changes to 1.2.0 council orders",
    "",
    "Each row removes one group of orders from one classic script on the same 64 eight-seat starts. Later choices respond to the changed state. Deltas compare the affected mayor with its original results.",
    "",
    "| Script | Orders omitted | Wins before → after | Mean score change | Mean net intercity change |",
    "| --- | --- | ---: | ---: | ---: |",
  ];
  for (const [name, { policy, ids }] of Object.entries(omissions)) {
    const scenario = matched(load(name), eight);
    const rows = (cell: typeof reference) =>
      cell.map(({ game }) => required(game.find((r) => r.strategy === policy)));
    const before = rows(reference);
    const after = rows(scenario);
    if (after.some((r) => ids.some((id) => required(r.actions)[id])))
      throw Error(`Order still present in ${name}`);
    const wins = (rs: typeof before) => rs.filter((r) => r.rank === 1).length;
    const change = (key: "score" | "directNet") =>
      fixed(after.reduce((s, r, i) => s + (r[key] - required(before[i])[key]), 0) / after.length);
    lines.push(
      `| ${policy} | ${ids.join(", ")} | ${wins(before)} → ${wins(after)} | ${change("score")} | ${change("directNet")} |`,
    );
  }
  return lines.join("\n");
}

// Hold the final scripts and every other rule fixed. Each counterfactual is
// a separate copy of the referee, never an option in live game rules.
export function sensitivity(baseline: Game[], load: (name: string) => Game[]) {
  const lines = [
    "## Restoring one old mechanic at a time",
    "",
    "Managed Growth on the same 64 eight-seat starts. Each row restores only the indicated 1.2.0 rule. The effects can overlap.",
    "",
    "| Rule restored | Green wins | Balanced wins | Growth wins | Austerity wins | Other wins | Growth mean rank |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const [name, label] of Object.entries({
    baseline: "None (1.3.0)",
    pay: "All-or-nothing livelihood credit",
    environment: "All-or-nothing environment",
    crowding: "Unlimited housing credit per home",
    upkeep: "Free park, cycleway and solar operation",
    utilities: "Previous electricity and water allocation",
  })) {
    const games = name === "baseline" ? baseline.filter((g) => g.length === 8) : load(name);
    const cell = matched(games, eight);
    const winners = cell.flatMap(({ game }) => game.filter((r) => r.rank === 1));
    const names = ["green", "balanced", "growth", "austerity"];
    const wins = names.map((policy) => winners.filter((r) => r.strategy === policy).length);
    const other = winners.filter((r) => !names.includes(r.strategy)).length;
    lines.push(
      `| ${label} | ${wins.join(" | ")} | ${other} | ${fixed(summary(cell, true).rank)} |`,
    );
  }
  return lines.join("\n");
}

if (import.meta.main) {
  const [a, b, c, d, probes, holdout, mechanics, ...rest] = Bun.argv.slice(2);
  if (!a || !b || !c || !d || rest.length)
    throw Error(
      "Usage: bun games/city-limits/sim/attribution.ts <old-classic> <old-managed> <new-classic> <new-managed> [omissions] [holdout] [mechanics]",
    );
  const baseline = read(a);
  const managed = read(d);
  let result = attribution(baseline, read(b), read(c), managed);
  if (probes) result += `\n${removalStudy(baseline, (name) => read(probes, `${name}-`))}\n`;
  if (holdout) {
    const cells = ["A", "B", "C", "D"].map((arm) => matched(read(join(holdout, arm)), extra));
    result += `\n${section(cells, true, "Additional seeds at eight seats")}\n`;
  }
  if (mechanics) result += `\n${sensitivity(managed, (name) => read(join(mechanics, name)))}\n`;
  process.stdout.write(result);
}
