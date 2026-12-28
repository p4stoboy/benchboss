import { describe, expect, it } from "bun:test";
import { compare } from "../sim/compare";
import { controls, fixtures, type simulate } from "../sim/run";
import { required } from "../src/model";
import { outcomes } from "../src/population";
import { sampleResult } from "./result-fixture";

type Game = ReturnType<typeof simulate>;

// A miniature study in which everyone ties, with no growth, crises or moves.
function study(): Game[] {
  const base = fixtures(1);
  return [
    ...base,
    ...controls(1),
    ...base
      .filter((f) => f.lineup.length === 8)
      .map((f) => ({ ...f, variant: "faceoff" as const })),
  ].map(({ seed, variant = "baseline", lineup }) =>
    lineup.map((strategy, city) => ({
      seed,
      variant,
      city,
      strategy,
      n: lineup.length,
      rank: 1,
      ...sampleResult(50),
      ratings: outcomes.map(() => 50),
      orders: 0,
      actions: {},
      births: 0,
      deaths: 0,
      directMoves: 0,
      directNet: 0,
      shortfallYears: 0,
      outsideArrivals: 0,
      outsideNet: 0,
      commuterYears: 0,
      snapshots: [[100, 2500, 0, 3000 * lineup.length, 50, 0]],
    })),
  );
}

function lowerScore(g: Game, seat: number) {
  const r = required(g[seat]);
  Object.assign(r, sampleResult(40));
  r.ratings.fill(40);
  required(r.snapshots[0])[4] = 40;
  r.rank = g.length;
}

describe("Agent Mayor paired balance report", () => {
  it("pairs reverse lineups separately even when the middle seat and strategy match", () => {
    const games = study();
    const three = required(games.find((g) => g.length === 3));
    const middle = required(three[1]).strategy;
    lowerScore(three, 1);
    const shuffled = games.slice().reverse();
    const same = compare(games, shuffled, 1);
    expect(same).toBe(compare(games, games, 1));
    const changed = study();
    const reversed = required(
      changed.find((g) => g[0]?.seed === three[0]?.seed && g[0]?.strategy !== three[0]?.strategy),
    );
    lowerScore(reversed, 1);
    const ranks = compare(games, changed, 1)
      .split("\n")
      .find((line) => line.startsWith(`| ${middle} |`));
    expect(ranks).toMatch(/\| 1 \/ \d+ \/ 1 \|/);
  });
  it("gives tied opponents half credit and measures the altered script against its own baseline", () => {
    const games = study();
    const edited = study();
    for (const g of edited) {
      if (g[0]?.variant === "no-flats")
        lowerScore(
          g,
          g.findIndex((r) => r.strategy === "transit"),
        );
    }
    const text = compare(games, edited, 1);
    expect(text).toContain("50.00 → 50.00");
    expect(text).toMatch(/\| no-flats \| transit \| 8 \| \d+ \| \d+ → 0 \| 0.00 → -10.00 \|/);
  });
  it("rejects missing or duplicate matches even when both studies have the same omission", () => {
    const games = study().slice(1);
    expect(() => compare(games, games, 1)).toThrow(/Expected/);
    games.push(required(games[0]));
    expect(() => compare(games, games, 1)).toThrow(/Duplicate/);
  });
  it("rejects an opponent change even if the first mayor stays the same", () => {
    const games = study();
    const duel = required(games[0]);
    required(duel[1]).strategy = required(duel[0]).strategy;
    expect(() => compare(study(), games, 1)).toThrow(/lineup/);
  });
  it("checks results against the scorecard before comparing them", () => {
    const games = study();
    required(required(games[0])[0]).score += 0.01;
    expect(() => compare(games, study(), 1)).toThrow(/Score/);
  });
  it("rejects negative points, impossible happiness or stale closing snapshot", () => {
    const baseline = study();
    const changed = study();
    const row = required(required(changed[0])[0]);
    const original = structuredClone(row);
    row.happinessPoints.Room = -1;
    expect(() => compare(baseline, changed, 1)).toThrow(/happiness/);
    row.happinessPoints = original.happinessPoints;
    row.averageHappiness++;
    expect(() => compare(baseline, changed, 1)).toThrow(/Score/);
    row.averageHappiness = original.averageHappiness;
    required(row.snapshots[0])[4] = 0;
    expect(() => compare(baseline, changed, 1)).toThrow(/Score/);
  });
  it("counts strict population thresholds, closing economic outcomes and every shortfall year", () => {
    const changed = study();
    const group = changed.flat().filter((r) => r.variant === "baseline" && r.strategy === "growth");
    for (const [i, r] of group.entries()) {
      const people = [499, 500, 2501][i] ?? 2500;
      r.deaths = Math.max(0, 2500 - people);
      r.births = Math.max(0, people - 2500);
      r.shortfallYears = i < 2 ? 3 : 0;
      Object.assign(r, sampleResult(r.score, people));
      r.snapshots = [
        [5, 2, 10, 0, 25, 10],
        [100, people, 200, 3000 * r.n, 50, 1.25],
      ];
    }
    const text = compare(study(), changed.reverse(), 1);
    expect(text).toContain("| growth | 0 → 1 | 0 → 1 | 0 → 200 | 0.00 → 1.25 | 0 → 6 |");
    expect(text).toContain("| All | 0 → 1 | 0 → 1 | 0 → 25 |");
  });
  it("isolates eight-seat reserve decisions from duels and simultaneous changes", () => {
    const changed = study();
    for (const r of changed.flat()) {
      if (r.strategy !== "balanced") continue;
      if (r.variant === "cautious" && r.n === 8) r.shortfallYears = 1;
      else if (r.variant === "baseline" && r.n === 8) r.shortfallYears = 4;
      else r.shortfallYears = 90;
    }
    const text = compare(study(), changed.reverse(), 1);
    expect(text).toMatch(/\| Balanced \| .* \| 0.00 → 4.00 \|/);
    expect(text).toMatch(/\| Cautious \| .* \| 0.00 → 1.00 \|/);
  });
  it("accepts explicit historical revision labels and refuses malformed labels", () => {
    const games = study();
    expect(compare(games, games, 1, ["1.0.0", "1.1.0"])).toContain("1.0.0 → 1.1.0 across");
    expect(() => compare(games, games, 1, ["unknown", "1.2.0"])).toThrow(/revision/);
  });
  it("rejects partially instrumented studies and case counts that fail to reconcile", () => {
    const games = study();
    const row = required(required(games[0])[0]);
    row.activity = {
      letters: 0,
      offers: 1,
      contracts: 1,
      agreements: 0,
      entries: 1,
      outreachYears: 0,
      crimes: 3,
      fires: 2,
      solved: 1,
      unsolved: 2,
      contained: 1,
      privateNet: -500,
    };
    expect(() => compare(games, games, 1)).toThrow(/civic/);
    for (const r of games.flat()) r.activity = { ...required(row.activity) };
    expect(() => compare(games, games, 1)).not.toThrow();
    required(row.activity).solved++;
    expect(() => compare(games, games, 1)).toThrow(/civic/);
    required(row.activity).solved--;
    required(row.activity).contracts++;
    expect(() => compare(games, games, 1)).toThrow(/civic/);
  });
  it("rejects impossible shortfall counts and negative closing balances", () => {
    const games = study();
    const r = required(required(games[0])[0]);
    r.shortfallYears = 101;
    expect(() => compare(study(), games, 1)).toThrow(/economic/);
    r.shortfallYears = 0;
    required(r.snapshots[0])[5] = -1;
    expect(() => compare(study(), games, 1)).toThrow(/economic/);
  });
});
