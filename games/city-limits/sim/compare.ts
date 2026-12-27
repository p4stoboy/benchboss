import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { required } from "../src/model";
import { outcomes } from "../src/population";
import { report } from "./report";
import type { simulate } from "./run";
import { strategies } from "./strategies";

type Game = ReturnType<typeof simulate>;
type City = Game[number];

// A seed has two seat orders. In odd fields even the middle mayor can
// appear twice in the same seat, so match the entire ordered lineup.
const fixture = (g: Game) =>
  JSON.stringify([required(g[0]).seed, g.map((r) => [r.city, r.strategy])]);
const key = (g: Game) => `${required(g[0]).variant}/${fixture(g)}`;

function index(games: Game[], rounds: number) {
  report(games, rounds);
  return Object.fromEntries(games.map((g) => [key(g), g]));
}

function sample(g: Game, base: Game) {
  const scores = g.map((r) => r.score);
  const gap = Math.max(...scores) - Math.min(...scores);
  return g.map((r) => {
    if (
      !Number.isSafeInteger(r.shortfallYears) ||
      r.shortfallYears < 0 ||
      r.shortfallYears > 100 ||
      !Number.isSafeInteger(jobs(r)) ||
      jobs(r) < 0 ||
      !Number.isFinite(credits(r)) ||
      credits(r) < 0
    )
      throw Error("Invalid economic data");
    const ties = scores.filter((s) => s === r.score).length - 1;
    const beaten = scores.filter((s) => s < r.score).length;
    const delta = r.score - required(base[r.city]).score;
    return { ...r, delta, gap, share: (100 * (beaten + ties / 2)) / (r.n - 1) };
  });
}
type Sample = ReturnType<typeof sample>[number];
type Pair = { before: Sample; after: Sample };
type Metric = (r: Sample) => number;

function paired(first: Game[], second: Game[], rounds: number) {
  const before = index(first, rounds);
  const after = index(second, rounds);
  return Object.keys(before)
    .sort()
    .flatMap((id) => {
      const a = required(before[id]);
      const b = required(after[id]);
      const baseline = required(a[0]).variant === "mirror" ? id : `baseline/${fixture(a)}`;
      const old = sample(a, required(before[baseline]));
      const current = sample(b, required(after[baseline]));
      return old.map((r, i) => ({ before: r, after: required(current[i]) }));
    });
}

function both(rows: Pair[], f: Metric, digits = 2, mode: "mean" | "total" = "mean") {
  const value = (side: keyof Pair) => {
    const sum = rows.reduce((n, row) => n + f(row[side]), 0);
    if (!rows.length || !Number.isFinite(sum)) throw Error("Missing comparison data");
    return (mode === "total" ? sum : sum / rows.length).toFixed(digits);
  };
  return `${value("before")} → ${value("after")}`;
}
const wins = (rows: Pair[]) => both(rows, (r) => Number(r.rank === 1), 0, "total");
const closing = (r: City) => required(r.snapshots.at(-1));
const final = (r: City) => required(closing(r)[1]);
const jobs = (r: City) => required(closing(r)[2]);
const credits = (r: City) => required(closing(r)[5]);
const below = (rows: Pair[]) => both(rows, (r) => Number(final(r) < 500), 0, "total");
const above = (rows: Pair[]) => both(rows, (r) => Number(final(r) > 2500), 0, "total");
const moves = (r: City) => r.directMoves;
const commuter = (r: City) => r.commuterYears;
const short = (r: City) => r.shortfallYears;
const score = (r: City) => r.score;

const rating = (name: (typeof outcomes)[number]) => (r: City) =>
  required(r.ratings[outcomes.indexOf(name)]);

function row(...cells: (string | number)[]) {
  return `| ${cells.join(" | ")} |`;
}
function header(...cells: string[]) {
  return [row(...cells), row(...cells.map(() => "---"))];
}

export function compare(
  first: Game[],
  second: Game[],
  rounds = 4,
  revisions?: readonly [string, string],
) {
  if (revisions && !revisions.every((v) => /^\d+\.\d+\.\d+$/.test(v)))
    throw Error("Invalid revision labels");
  const all = paired(first, second, rounds);
  const base = all.filter((p) => p.before.variant === "baseline");
  const starts = base.length / strategies.length;
  const sizes = [2, 3, 4, 5, 6, 7, 8];
  const sampleByStrategy = strategies.map((name) => ({
    name,
    rows: base.filter((p) => p.before.strategy === name),
  }));
  const text = [
    "# City Limits balance comparison",
    "",
    `${revisions?.join(" → ") ?? "dccf74a → updated rules and policies"} across ${first.length} paired matches and ${all.length} paired city histories. Each pair has the same scenario, seed and seat order. Counts include reversed seats and are correlated.`,
    "",
    ...(!revisions
      ? [
          "The standard study changes the referee and the Transit, Growth and Industry policies together. See [the attribution study](ATTRIBUTION.md) for separate council comparisons.",
          "",
        ]
      : []),
    "## Baseline strategies",
    "",
    `${starts} starts per script. Wins include shared first. Opponents beaten gives half credit for ties. Rank changes count paired starts in which the new placement was better, unchanged or worse. Residents are measured at year 100. Shortfalls count years with insufficient operating funds.`,
    "",
    ...header(
      "Script",
      "Wins",
      "Opponents beaten (%)",
      "Rank ↑ / = / ↓",
      "Mean score",
      "Mean residents",
      "Mean shortfall years",
    ),
  ];
  for (const { name, rows } of sampleByStrategy) {
    const up = rows.filter((p) => p.after.rank < p.before.rank).length;
    const down = rows.filter((p) => p.after.rank > p.before.rank).length;
    text.push(
      row(
        name,
        wins(rows),
        both(rows, (r) => r.share),
        `${up} / ${rows.length - up - down} / ${down}`,
        both(rows, score),
        both(rows, final, 0),
        both(rows, short),
      ),
    );
  }
  text.push(
    "",
    "## Baseline population and finances",
    "",
    "Population thresholds count cities at year 100. Jobs and treasury balances are per-city means at that point. Total shortfall years sum the years of insufficient operating funds across all starts in the row.",
    "",
    ...header(
      "Script",
      "Below 500",
      "Above 2,500",
      "Mean jobs",
      "Mean credits",
      "Total shortfall years",
    ),
  );
  for (const { name, rows } of [...sampleByStrategy, { name: "All", rows: base }]) {
    text.push(
      row(
        name,
        below(rows),
        above(rows),
        both(rows, jobs, 0),
        both(rows, credits),
        both(rows, short, 0, "total"),
      ),
    );
  }
  text.push("", "## Wins by player count", "", ...header("Script", ...sizes.map(String)));
  for (const { name, rows } of sampleByStrategy) {
    text.push(row(name, ...sizes.map((n) => wins(rows.filter((p) => p.before.n === n)))));
  }
  text.push(
    row(
      "Starts per script",
      ...sizes.map((n) => base.filter((p) => p.before.n === n).length / strategies.length),
    ),
    "",
    "## Baseline outcomes",
    "",
    "Ratings are mean percentages under each revision's definitions. Gross moves count direct outbound person-moves, including repeat movers. Commuting counts worker-years across city borders. Means give each city history equal weight.",
    "",
    ...header(
      "Script",
      "Housing",
      "Mobility",
      "Growth",
      "Gross moves per year",
      "Commuter years per century",
    ),
  );
  for (const { name, rows } of [...sampleByStrategy, { name: "All", rows: base }]) {
    text.push(
      row(
        name,
        both(rows, rating("Housing")),
        both(rows, rating("Mobility")),
        both(rows, rating("Growth")),
        both(rows, (r) => moves(r) / 100),
        both(rows, commuter),
      ),
    );
  }
  text.push(
    "",
    "## Regional activity",
    "",
    "Baseline totals. Orders count submissions including unmatched offers. Commuting cities count starts with at least one outbound commuter.",
    "",
    ...header(
      "Script",
      "Rail proposals",
      "Care proposals",
      "Power buy orders",
      "Power offers",
      "Export bids",
      "Commuting cities",
      "Commuter years",
    ),
  );
  for (const { name, rows } of [...sampleByStrategy, { name: "All", rows: base }]) {
    const ids = ["rail_pact", "care_pact", "power_order", "power_offer", "export_bid"];
    if (
      !rows.some(({ before, after }) =>
        [before, after].some((r) => r.commuterYears || ids.some((id) => r.actions?.[id])),
      )
    )
      continue;
    text.push(
      row(
        name,
        ...ids.map((id) => both(rows, (r) => r.actions?.[id] ?? 0, 0, "total")),
        both(rows, (r) => Number(r.commuterYears > 0), 0, "total"),
        both(rows, commuter, 0, "total"),
      ),
    );
  }
  text.push(
    "",
    "## Paired policy controls",
    "",
    "Score changes compare each altered strategy with its own baseline in the same revision, seed and seat. Faceoff changes both strategies together.",
    "",
    ...header(
      "Scenario",
      "Script",
      "Seats",
      "Starts",
      "Wins",
      "Mean score change",
      "Mean shortfall years",
    ),
  );
  for (const [variant, name] of [
    ["no-transport", "transit"],
    ["no-flats", "transit"],
    ["cautious", "balanced"],
    ["faceoff", "transit"],
    ["faceoff", "balanced"],
  ] as const) {
    for (const n of variant === "faceoff" ? [8] : [2, 8]) {
      const rows = all.filter(
        ({ before: r }) => r.variant === variant && r.strategy === name && r.n === n,
      );
      text.push(
        row(
          variant,
          name,
          n,
          rows.length,
          wins(rows),
          both(rows, (r) => r.delta),
          both(rows, short),
        ),
      );
    }
  }
  text.push(
    "",
    "## Eight-player operating reserves",
    "",
    "The same Balanced seats play each field twice per revision. Cautious holds a larger cash buffer and limits the upkeep of new projects. Both rows keep all seven rival strategies unchanged.",
    "",
    ...header(
      "Policy",
      "Starts",
      "Wins",
      "Mean residents",
      "Below 500",
      "Above 2,500",
      "Mean credits",
      "Mean shortfall years",
    ),
  );
  for (const [variant, label] of [
    ["baseline", "Balanced"],
    ["cautious", "Cautious"],
  ] as const) {
    const rows = all.filter(
      ({ before: r }) => r.n === 8 && r.strategy === "balanced" && r.variant === variant,
    );
    text.push(
      row(
        label,
        rows.length,
        wins(rows),
        both(rows, final, 0),
        below(rows),
        above(rows),
        both(rows, credits),
        both(rows, short),
      ),
    );
  }
  text.push(
    "",
    "## All-caretaker controls",
    "",
    ...header(
      "Seats",
      "Matches",
      "Mean score",
      "Mean winner to last gap",
      "Mean direct moves per city per century",
    ),
  );
  for (const n of [2, 4, 8]) {
    const rows = all.filter(({ before: r }) => r.variant === "mirror" && r.n === n);
    text.push(
      row(
        n,
        rows.length / n,
        both(rows, score),
        both(rows, (r) => r.gap),
        both(rows, moves, 0),
      ),
    );
  }
  return `${text.join("\n")}\n`;
}

export function read(directory: string, prefix = ""): Game[] {
  return readdirSync(directory)
    .filter((p) => p.startsWith(prefix) && p.endsWith(".jsonl"))
    .flatMap((p) =>
      readFileSync(join(directory, p), "utf8")
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line) as Game),
    );
}
if (import.meta.main) {
  const [before, after, ...labels] = Bun.argv.slice(2);
  if (!before || !after || (labels.length !== 0 && labels.length !== 2))
    throw Error(
      "Usage: bun games/city-limits/sim/compare.ts <before> <after> [old-revision new-revision]",
    );
  const revisions = labels.length
    ? ([required(labels[0]), required(labels[1])] as const)
    : undefined;
  process.stdout.write(compare(read(before), read(after), 4, revisions));
}
