import { describe, expect, it } from "bun:test";
import { compare } from "../sim/compare";
import { controls, fixtures, type simulate } from "../sim/run";
import { required } from "../src/model";
import { outcomes } from "../src/population";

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
      score: 50,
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
  r.score = 40;
  r.ratings.fill(40);
  required(r.snapshots[0])[4] = 40;
  r.rank = g.length;
}

describe("City Limits paired balance report", () => {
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
});
