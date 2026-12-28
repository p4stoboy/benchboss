import { join } from "node:path";
import { needNames } from "../src/happiness";
import { CREDIT, required } from "../src/model";
import { outcomes } from "../src/population";
import { read } from "./compare";
import { verify } from "./report";
import {
  affected,
  changed,
  emptyMetrics,
  fixtures,
  omissions,
  type simulate,
  transportOrders,
} from "./run";
import { type Strategy, strategies } from "./strategies";

// A and D provide full council schedules. B and C replay every field
// involving a changed script. For unaffected fields the policies are
// identical, so B can reuse A and C can reuse D at the same referee.
// The holdout repeats the design on separate eight-seat fixture blocks.
type Game = ReturnType<typeof simulate>;
type Schedule = ReturnType<typeof fixtures>;
type Arms = [a: Game[], b: Game[], c: Game[], d: Game[]];
const key = (seed: string, lineup: Strategy[]) => JSON.stringify([seed, lineup]);
const focus: Strategy[] = ["transit", ...changed];

function align(
  arm: string,
  games: Game[],
  schedule: Schedule,
  { reuse, variant = "baseline" }: { reuse?: Game[]; variant?: "baseline" | "no-transport" } = {},
) {
  const index: Record<string, Game> = {};
  for (const game of games) {
    const first = required(game[0]);
    if (first.variant !== variant) continue;
    verify(game);
    if (game.some((r) => !r.activity)) throw Error(`${arm} requires council data`);
    const id = key(
      first.seed,
      game.map((r) => r.strategy),
    );
    if (index[id]) throw Error(`Duplicate ${arm} ${variant} ${id}`);
    index[id] = game;
  }
  const expected = reuse ? schedule.filter(affected).length : schedule.length;
  if (Object.keys(index).length !== expected)
    throw Error(`Expected ${expected} ${variant} matches in ${arm}`);
  return schedule.map((f, i) => {
    if (reuse && !affected(f)) return required(reuse[i]);
    const id = key(f.seed, f.lineup);
    const game = index[id];
    if (!game) throw Error(`Missing ${arm} ${variant} ${id}`);
    return game;
  });
}

function matched([a, b, c, d]: Arms, schedule: Schedule): Arms {
  const old = align("A", a, schedule);
  const current = align("D", d, schedule);
  return [
    old,
    align("B", b, schedule, { reuse: old }),
    align("C", c, schedule, { reuse: current }),
    current,
  ];
}

const mobility = outcomes.indexOf("Mobility");
const finances = outcomes.indexOf("Finances");

function summary(games: Game[], name: Strategy) {
  let starts = 0;
  let wins = 0;
  let share = 0;
  let margin = 0;
  let score = 0;
  let mobilityRating = 0;
  let financeRating = 0;
  for (const game of games) {
    const city = game.find((r) => r.strategy === name);
    if (!city) continue;
    starts++;
    score += city.score;
    mobilityRating += required(city.ratings[mobility]);
    financeRating += required(city.ratings[finances]);
    if (city.rank === 1) wins++;
    const rivals = game.filter((r) => r !== city);
    const beaten = rivals.filter((r) => r.score < city.score).length;
    const tied = rivals.filter((r) => r.score === city.score).length;
    share += (beaten + tied / 2) / rivals.length;
    margin += city.score - rivals.reduce((sum, r) => sum + r.score, 0) / rivals.length;
  }
  return {
    starts,
    wins,
    share: (100 * share) / starts,
    margin: margin / starts,
    score: score / starts,
    mobility: mobilityRating / starts,
    finances: financeRating / starts,
  };
}

const order = [...focus, ...strategies.filter((p) => !focus.includes(p))];
const fixed = (x: number) => x.toFixed(2).replace(/^-0\.00$/, "0.00");

function effects(a: number, b: number, c: number, d: number) {
  const scripts = (b - a + (d - c)) / 2;
  const rules = (c - a + (d - b)) / 2;
  return [a, b, c, d, scripts, rules, d - c - b + a, d - a];
}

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
      const values = effects(row.a[field], row.b[field], row.c[field], row.d[field]);
      lines.push(
        `| ${row.name} | ${values.map((v) => (field === "wins" ? String(v) : fixed(v))).join(" | ")} |`,
      );
    }
  }
  return lines.join("\n");
}

// Pooling scores over every start would compare different fields. For each
// rival, compare both scorecards inside each match they actually shared.
function transitMargins(a: Game[], d: Game[]) {
  const columns = changed.flatMap((name) =>
    [a, d].map((games) => {
      const pairs = games.flatMap((game) => {
        const transit = game.find((r) => r.strategy === "transit");
        const rival = game.find((r) => r.strategy === name);
        return transit && rival ? [{ transit, rival }] : [];
      });
      const mean = (value: (r: Game[number]) => number) =>
        fixed(
          pairs.reduce((sum, { transit, rival }) => sum + (value(transit) - value(rival)), 0) /
            pairs.length,
        );
      return [
        String(pairs.length),
        String(pairs.filter(({ transit, rival }) => transit.score > rival.score).length),
        String(pairs.filter(({ transit, rival }) => transit.score === rival.score).length),
        mean((r) => r.score),
        ...needNames.map((name) => mean((r) => r.happinessPoints[name] / 100)),
      ];
    }),
  );
  return [
    "## Transit against Balanced and Services",
    "",
    "Only matches containing both mayors count, across all field sizes. Each row shows the year-100 score difference for one resident need. Positive values favour Transit. The ten contributions sum to the margin before rounding.",
    "",
    "| Transit minus rival | Balanced A | Balanced D | Services A | Services D |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...["Shared starts", "Transit ahead", "Ties", "Mean margin", ...needNames].map(
      (label, i) => `| ${label} | ${columns.map((column) => required(column[i])).join(" | ")} |`,
    ),
  ].join("\n");
}

type Load = (name: string) => Game[];

function checkOmission(name: string, games: Game[], policy: Strategy, ids: readonly string[]) {
  for (const g of games) {
    const actions = required(required(g.find((r) => r.strategy === policy)).actions);
    if (ids.some((id) => actions[id])) throw Error(`Unexpected order in ${name}`);
  }
}

type Summary = ReturnType<typeof summary>;
const deltas = (before: Summary, after: Summary) =>
  [after.score - before.score, after.mobility - before.mobility, after.finances - before.finances]
    .map(fixed)
    .join(" | ");

function controls(arms: Arms, original: Game[], current: Game[], load: Load) {
  const [a, , c, d] = arms;
  const schedule = fixtures(4).filter((f) => f.lineup.length === 8);
  function extra(name: string) {
    const games = load(name);
    const aligned = align(name, games, schedule);
    if (aligned.length !== games.length) throw Error(`Unexpected variant in ${name}`);
    return aligned;
  }
  function record(games: Game[], name: Strategy) {
    const { wins, share } = summary(games, name);
    return `${wins} · ${fixed(share)}%`;
  }
  const rules = [a, extra("college"), extra("safety"), c];
  const lines = [
    "## Rule and policy controls at eight seats",
    "",
    "Each control uses the same 64 starts.",
    "",
    "### Changing one rule with the original scripts",
    "",
    "Cells show wins and the share of opponents beaten. College combines both applicant groups in one queue. Safety counts open cases from previous years.",
    "",
    "| Strategy | A · original rules | College only | Safety only | C · both changes |",
    "| --- | ---: | ---: | ---: | ---: |",
    ...order.map(
      (name) => `| ${name} | ${rules.map((games) => record(games, name)).join(" | ")} |`,
    ),
    "",
    "### Removing specific orders from A",
    "",
    "Omissions remove orders after planning, leaving the slot unused for that turn. All mayors can adapt later. Positive changes favour omitting those orders. Mobility and finances show changes in service and budget ratings in percentage points.",
    "",
    "| Policy | Orders removed | Wins | Opponents beaten | Δ score | Δ mobility (pp) | Δ finances (pp) |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const [name, { policy, ids }] of Object.entries(omissions)) {
    if (!name.startsWith("omit-")) continue;
    const games = extra(`probes/${name}`);
    checkOmission(name, games, policy, ids);
    const before = summary(a, policy);
    const after = summary(games, policy);
    lines.push(
      `| ${policy} | ${ids.join(", ")} | ${before.wins} → ${after.wins} | ${fixed(before.share)}% → ${fixed(after.share)}% | ${deltas(before, after)} |`,
    );
  }
  lines.push(
    "",
    "### Changing one script under the updated rules",
    "",
    "Each cell shows wins and the share of opponents beaten. C keeps the original scripts. The next two rows each update one script. D updates both.",
    "",
    "| Configuration | Transit | Balanced | Services |",
    "| --- | ---: | ---: | ---: |",
  );
  function row(label: string, games: Game[]) {
    const cells = focus.map((name) => record(games, name));
    lines.push(`| ${label} | ${cells.join(" | ")} |`);
  }
  row("C · original scripts", c);
  row("Balanced only", extra("balanced-alone"));
  row("Services only", extra("services-alone"));
  row("D · updated scripts", d);

  lines.push("", transportChecks(arms, original, current, schedule, load));
  return lines.join("\n");
}

// Control rows retain their actual variant so a baseline accidentally
// supplied as a no-transport experiment cannot produce a zero effect.
function transportChecks(
  [a, b, c, d]: Arms,
  original: Game[],
  current: Game[],
  schedule: Schedule,
  load: Load,
) {
  const lines = [
    "### Removing all new transport orders",
    "",
    "Only Transit omits the transport orders. Its starter network stays in place. Each row compares the full plan with the omission under the same rules and scripts.",
    "",
    "| Arm | Wins | Mean score | Δ score | Δ mobility (pp) | Δ finances (pp) |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
  ];
  function omission(label: string, baseline: Game[], controls: Game[]) {
    const games = align(label, controls, schedule, { variant: "no-transport" });
    checkOmission(label, games, "transit", transportOrders);
    const before = summary(baseline, "transit");
    const after = summary(games, "transit");
    lines.push(
      `| ${label} | ${before.wins} → ${after.wins} | ${fixed(before.score)} → ${fixed(after.score)} | ${deltas(before, after)} |`,
    );
    return { wins: after.wins - before.wins, score: after.score - before.score };
  }
  const eight = (game: Game) => game.length === 8;
  const A = omission("A", a, original.filter(eight));
  const B = omission("B", b, load("B-no-transport"));
  const C = omission("C", c, load("C-no-transport"));
  const D = omission("D", d, current.filter(eight));
  lines.push(
    "",
    "The same attribution formula applies to the advantage of skipping transport. Negative contributions narrow that advantage.",
    "",
    "| Omission effect | A | B | C | D | Scripts | Rules | Interaction | Total change |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    `| Wins | ${effects(A.wins, B.wins, C.wins, D.wins).join(" | ")} |`,
    `| Mean score | ${effects(A.score, B.score, C.score, D.score).map(fixed).join(" | ")} |`,
  );
  return lines.join("\n");
}

// Older runs lack the operating sample. Comparing one measured side
// against missing data would misrepresent every missing value as zero.
function operations(a: Game[], d: Game[]) {
  const rows = [...a, ...d].flat();
  if (!rows.some((r) => r.metrics)) return;
  for (const { metrics: m } of rows) {
    if (
      !m ||
      Object.keys(emptyMetrics()).some((key) => {
        const value = m[key as keyof typeof m];
        return !Number.isSafeInteger(value) || value < 0;
      }) ||
      m.filled > m.factory ||
      m.shipped > m.filled ||
      m.served > m.homes ||
      m.unstaffedSites > m.fundedSites ||
      m.unstaffedSpend < m.unstaffedSites ||
      (m.unstaffedSites === 0 && m.unstaffedSpend > 0) ||
      m.boardings > m.seats
    )
      throw Error("Incomplete or invalid operating sample");
  }
  type Metrics = ReturnType<typeof emptyMetrics>;
  function row(label: string, strategy: Strategy, value: (m: Metrics) => number) {
    const mean = (games: Game[]) =>
      games
        .flat()
        .filter((r) => r.strategy === strategy)
        .reduce((n, r) => n + value(required(r.metrics)), 0) /
      (games.length * 20);
    return `| ${strategy} | ${label} | ${fixed(mean(a))} | ${fixed(mean(d))} |`;
  }
  return [
    "## Operating measurements at eight seats",
    "",
    "Means at years 5, 10, …, 100 across 64 matches per side. Transport counts only new bus and metro lines. Seats include both directions. Factories include starter sites. Homes count dwellings, including vacancies. Funded sites are health, education or safety expansions with positive municipal spend. Unstaffed sites have zero hires.",
    "",
    "| Mayor | Per sampled year | A | D |",
    "| --- | --- | ---: | ---: |",
    ...focus.flatMap((name) => [
      row("Funded sites", name, (m) => m.fundedSites),
      row("Unstaffed sites", name, (m) => m.unstaffedSites),
      row("Credits spent on unstaffed sites", name, (m) => m.unstaffedSpend / CREDIT),
    ]),
    row("Bus and metro lines", "transit", (m) => m.lineYears),
    row("Powered seats", "transit", (m) => m.seats),
    row("Boardings", "transit", (m) => m.boardings),
    row("Power units", "transit", (m) => m.power),
    row("Staff", "transit", (m) => m.hires),
    row("Operating credits", "transit", (m) => m.spent / CREDIT),
    row("Available homes", "growth", (m) => m.homes),
    row("Serviced homes", "growth", (m) => m.served),
    row("Homes without full service", "growth", (m) => m.homes - m.served),
    row("Factory capacity", "industry", (m) => m.factory),
    row("Factory jobs filled", "industry", (m) => m.filled),
    row("Freight units shipped", "industry", (m) => m.shipped),
  ].join("\n");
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
    "# Agent Mayor council attribution",
    "| Arm | Referee | Balanced and Services scripts |\n| --- | --- | --- |\n| A | `d47facc` | `adaptive` |\n| B | `d47facc` | `responsive` |\n| C | Updated | `adaptive` |\n| D | Updated | `responsive` |",
    `Each arm uses the same seeds and seat orders. B and C rerun the ${reruns} matches containing Balanced or Services. The remaining ${schedule.length - reruns} use A and D respectively. Script contributions for unchanged strategies such as Transit measure their response to revised opponents.`,
    "Each start counts equally. Shared firsts count as wins. Opponents beaten gives half credit for ties. Score margin subtracts the mean rival score in the same match. Reversed seats share seeds.",
    "The script contribution averages B − A and D − C. The rule contribution averages C − A and D − B. These two contributions sum to the total change D − A before rounding. The interaction (D − C) − (B − A) measures how the script effect changes under the new rules. Each contribution already includes half the interaction.",
    section("All field sizes", cells),
    transitMargins(cells[0], cells[3]),
    section("Eight seats", fullField),
  ];
  const measured = operations(fullField[0], fullField[3]);
  if (measured) sections.push(measured);
  if (holdout) {
    const extra = fixtures(2, 4).filter((f) => f.lineup.length === 8);
    const held = matched(holdout, extra);
    sections.push(section("Holdout at eight seats", held));
    if (load) {
      const rows = (["A", "D"] as const).map((arm) => {
        const label = `holdout-omitted/${arm}`;
        const raw = load(label);
        const omitted = align(label, raw, extra, { variant: "no-transport" });
        if (omitted.length !== raw.length) throw Error(`Unexpected variant in ${label}`);
        checkOmission(label, omitted, "transit", transportOrders);
        const full = summary(held[arm === "A" ? 0 : 3], "transit");
        const control = summary(omitted, "transit");
        return `| ${arm} | ${full.wins} → ${control.wins} | ${fixed(full.score)} → ${fixed(control.score)} | ${fixed(control.score - full.score)} |`;
      });
      sections.push(
        [
          "### Transit on holdout seeds, full plan → omit new transport",
          "",
          "| Arm | Wins | Mean score | Δ score |",
          "| --- | ---: | ---: | ---: |",
          ...rows,
        ].join("\n"),
      );
    }
  }
  if (load) sections.push(controls(fullField, a, d, load));
  return `${sections.join("\n\n")}\n`;
}

if (import.meta.main) {
  const [a, b, c, d, holdout, controlRoot, ...rest] = Bun.argv.slice(2);
  if (!a || !b || !c || !d || rest.length)
    throw Error(
      "Usage: bun games/agent-mayor/sim/attribution.ts <A> <B> <C> <D> [holdout] [controls]",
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
