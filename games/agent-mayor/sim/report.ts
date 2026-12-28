import { readFileSync } from "node:fs";
import { needNames } from "../src/happiness";
import { CREDIT, required } from "../src/model";
import { controls, fixtures, type simulate } from "./run";
import { strategies } from "./strategies";

type Game = ReturnType<typeof simulate>;
type Row = Game[number];
const key = (r: Row) => [r.variant, r.seed, r.city, r.strategy].join("/");
const mean = (a: Row[], f: (r: Row) => number) => a.reduce((n, r) => n + f(r), 0) / a.length;
const wins = (a: Row[]) => a.filter((r) => r.rank === 1).length;
const population = (r: Row) => required(required(r.snapshots.at(-1))[1]);
const fixed = (x: number) => x.toFixed(2);
export function verify(game: Game) {
  const first = required(game[0]);
  if (
    first.n !== game.length ||
    game.some(
      (r, i) =>
        r.n !== game.length || r.city !== i || r.variant !== first.variant || r.seed !== first.seed,
    )
  )
    throw Error("Incomplete game");
  let balance = 0;
  let outside = 0;
  for (const r of game) {
    if (
      r.snapshots.at(-1)?.[0] !== 100 ||
      population(r) !== 2500 + r.births - r.deaths + r.directNet + r.outsideNet
    )
      throw Error("City count mismatch");
    balance += r.directNet;
    outside += r.outsideNet;
    const people = population(r);
    const needs = needNames.map((name) => r.happinessPoints?.[name]);
    if (needs.some((n) => !Number.isSafeInteger(n) || n < 0 || n > 10 * people))
      throw Error("Invalid happiness points");
    const total = needs.reduce((sum, n) => sum + n, 0);
    if (
      r.score !== total / 100 ||
      r.averageHappiness !== (people ? total / people : 0) ||
      r.snapshots.at(-1)?.[4] !== r.score ||
      r.rank !== 1 + game.filter((x) => x.score > r.score).length
    )
      throw Error("Score or rank mismatch");
  }
  if (
    balance !== 0 ||
    outside + required(required(first.snapshots.at(-1))[3]) !== 3000 * game.length
  )
    throw Error("Regional count mismatch");
}
export function report(matches: Game[], rounds: number) {
  const games: Record<string, Game> = {};
  const base = fixtures(rounds);
  const expected = [
    ...base,
    ...controls(rounds),
    ...base.filter((f) => f.lineup.length === 8).map((f) => ({ ...f, variant: "faceoff" })),
  ];
  if (matches.length !== expected.length) throw Error(`Expected ${expected.length} matches`);
  for (const g of matches) {
    verify(g);
    const id = key(required(g[0]));
    if (games[id]) throw Error("Duplicate match");
    games[id] = g;
  }
  const checked = expected.map((f) => {
    const id = [f.variant ?? "baseline", f.seed, 0, f.lineup[0]].join("/");
    const g = required(games[id]);
    if (g.map((r) => r.strategy).join() !== f.lineup.join()) throw Error("Wrong lineup");
    return g;
  });
  const all = checked.flat();
  const rows = all.filter((r) => r.variant === "baseline");
  const interactive = all.some((r) => r.activity !== undefined);
  if (interactive) {
    const fields = [
      "letters",
      "entries",
      "agreements",
      "offers",
      "contracts",
      "outreachYears",
      "crimes",
      "solved",
      "unsolved",
      "fires",
      "contained",
      "privateNet",
    ] as const;
    for (const r of all) {
      const a = r.activity;
      if (
        !a ||
        fields.some((k) => !Number.isSafeInteger(a[k]) || (k !== "privateNet" && a[k] < 0)) ||
        a.solved + a.unsolved !== a.crimes ||
        a.fires < a.contained ||
        a.contracts > a.offers ||
        a.offers > 20 ||
        a.entries > 20 ||
        a.outreachYears > 100
      )
        throw Error("Inconsistent civic or mayor activity");
    }
  }
  const text = [
    "# Agent Mayor simulation results",
    "",
    `${matches.length} matches · ${all.length} city histories · 100 years each. All populations, year-100 happiness scores and placements reconciled.`,
    "",
    "See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.",
    "",
    "## Baseline",
    "",
    `${base.length} matches over ${base.length / 2} seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.`,
    "",
    "| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  const share = (r: Row, game: Game) =>
    (game.filter((x) => x.score < r.score).length +
      0.5 * (game.filter((x) => x.score === r.score).length - 1)) /
    (r.n - 1);
  const order = strategies
    .slice()
    .sort(
      (a, b) =>
        wins(rows.filter((r) => r.strategy === b)) - wins(rows.filter((r) => r.strategy === a)),
    );
  const scoreRows = checked
    .filter((g) => g[0]?.variant === "baseline")
    .flatMap((g) => g.map((r) => ({ r, fraction: share(r, g) })));
  for (const name of order) {
    const sample = scoreRows.filter((x) => x.r.strategy === name);
    const a = sample.map((x) => x.r);
    const fraction = sample.reduce((n, r) => n + r.fraction, 0) / sample.length;
    text.push(
      `| ${name} | ${a.length} | ${wins(a)} | ${fixed(mean(a, (r) => r.score))} | ${fixed(100 * fraction)}% | ${Math.round(mean(a, population))} | ${fixed(mean(a, (r) => r.shortfallYears))} |`,
    );
  }
  text.push(
    "",
    "## Wins by player count",
    "",
    "| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  );
  const sizes = [2, 3, 4, 5, 6, 7, 8];
  for (const name of order)
    text.push(
      `| ${name} | ${sizes.map((n) => wins(rows.filter((r) => r.n === n && r.strategy === name))).join(" | ")} |`,
    );
  text.push(
    `| Starts per script | ${sizes.map((n) => rows.filter((r) => r.n === n).length / strategies.length).join(" | ")} |`,
  );
  text.push(
    "",
    "## Same-seed controls",
    "",
    "| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  );
  for (const variant of ["no-transport", "no-flats", "cautious"]) {
    for (const n of [2, 8]) {
      const after = all.filter(
        (r) =>
          r.variant === variant &&
          r.n === n &&
          r.strategy === (variant === "cautious" ? "balanced" : "transit"),
      );
      const before = after.map((r) =>
        required(
          rows.find((x) => x.seed === r.seed && x.city === r.city && x.strategy === r.strategy),
        ),
      );
      text.push(
        `| ${variant} | ${n} | ${after.length} | ${wins(before)} | ${wins(after)} | ${fixed(mean(after, (r) => r.score) - mean(before, (r) => r.score))} | ${after.filter((r, i) => r.score > required(before[i]).score).length} |`,
      );
    }
  }
  const face = all.filter((r) => r.variant === "faceoff");
  text.push(
    "",
    `In ${face.length / 8} eight-player matches combining no-transport with cautious, the transit script without transport won ${wins(face.filter((r) => r.strategy === "transit"))}. The cautious balanced script won ${wins(face.filter((r) => r.strategy === "balanced"))}.`,
  );
  text.push(
    "",
    "## All-caretaker controls",
    "",
    "| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |",
    "| --- | ---: | ---: | ---: | ---: |",
  );
  for (const n of [2, 4, 8]) {
    const games = checked.filter((g) => g.length === n && g[0]?.variant === "mirror");
    const a = games.flat();
    const gap =
      games.reduce(
        (s, g) => s + Math.max(...g.map((r) => r.score)) - Math.min(...g.map((r) => r.score)),
        0,
      ) / games.length;
    text.push(
      `| ${n} | ${games.length} | ${fixed(mean(a, (r) => r.score))} | ${Math.round(mean(a, (r) => r.directMoves))} | ${fixed(gap)} |`,
    );
  }
  if (interactive) {
    text.push(
      "",
      "## Council and civic activity",
      "",
      "Totals over baseline starts only. Offers count public listings per mayor, including locked proposals. Agreements count signatories. Open cases are measured at year 100. Outreach counts funded city-years. Net payments are sponsor receipts less dues, in credits.",
      "",
      "| Script | Letters | Diary entries | Agreements | Offers | Signed | Net payments | Outreach | Crimes | Solved | Open | Fires | Contained |",
      "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    );
    for (const name of [...strategies, "All"]) {
      const actions = rows
        .filter((r) => name === "All" || r.strategy === name)
        .map((r) => required(r.activity));
      const total = (field: keyof (typeof actions)[number]) =>
        actions.reduce((sum, a) => sum + a[field], 0);
      text.push(
        `| ${name} | ${total("letters")} | ${total("entries")} | ${total("agreements")} | ${total("offers")} | ${total("contracts")} | ${fixed(total("privateNet") / CREDIT)} | ${total("outreachYears")} | ${total("crimes")} | ${total("solved")} | ${total("unsolved")} | ${total("fires")} | ${total("contained")} |`,
      );
    }
  }
  return `${text.join("\n")}\n`;
}
if (import.meta.main) {
  const games = Bun.argv.slice(3).flatMap((p) =>
    readFileSync(p, "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Game),
  );
  process.stdout.write(report(games, Number(Bun.argv[2])));
}
