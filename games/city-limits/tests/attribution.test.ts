import { describe, expect, it } from "bun:test";
import { attribution } from "../sim/attribution";
import { emptyMetrics, fixtures, type simulate } from "../sim/run";
import { type Strategy, strategies } from "../sim/strategies";
import { required } from "../src/model";
import { outcomes, weights } from "../src/population";

type Game = ReturnType<typeof simulate>;

// Only the selected strategy can score differently. Its rivals all score 50.
function study(name: Strategy, target: number, schedule = fixtures(4)): Game[] {
  return schedule.map(({ seed, lineup }) => {
    const scores = lineup.map((p) => (p === name ? target : 50));
    return lineup.map((strategy, city) => {
      const score = required(scores[city]);
      return {
        seed,
        variant: "baseline",
        city,
        strategy,
        n: lineup.length,
        score,
        rank: 1 + scores.filter((s) => s > score).length,
        ratings: outcomes.map(() => score),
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
        snapshots: [[100, 2500, 0, 3000 * lineup.length, score, 0]],
        activity: {
          letters: 0,
          offers: 0,
          contracts: 0,
          agreements: 0,
          entries: 0,
          outreachYears: 0,
          crimes: 0,
          fires: 0,
          solved: 0,
          unsolved: 0,
          contained: 0,
          privateNet: 0,
        },
      };
    });
  });
}

const reruns = (games: Game[]) =>
  games.filter((g) => g.some((r) => ["transit", "growth", "industry"].includes(r.strategy)));

const eight = fixtures(4).filter((f) => f.lineup.length === 8);
const withoutTransport = (score: number): Game[] =>
  study("transit", score, eight).map((game) =>
    game.map((row) => ({ ...row, variant: "no-transport" })),
  );

describe("Council attribution", () => {
  it("rejects one-sided measurements and shipments above actual output", () => {
    const before = study("industry", 55);
    const after = study("industry", 51);
    const record = (games: Game[]) => {
      for (const g of games) if (g.length === 8) for (const r of g) r.metrics = emptyMetrics();
    };
    const report = () => attribution(before, reruns(before), reruns(after), after);
    expect(report()).not.toContain("Operating measurements");
    record(after);
    expect(report).toThrow("operating sample");
    record(before);
    const data = required(
      after.flat().find((r) => r.metrics && r.strategy === "industry")?.metrics,
    );
    data.shipped = 1;
    expect(report).toThrow("operating sample");
    data.factory = data.filled = 1;
    expect(report()).toContain("Operating measurements");
  });
  it("reports every strategy and splits an interaction evenly across the two changes", () => {
    const result = attribution(
      study("transit", 45),
      reruns(study("transit", 50)),
      reruns(study("transit", 51)),
      study("transit", 55),
    );
    for (const name of strategies) expect(result).toContain(`| ${name} |`);
    // Tying all rivals counts as a shared win but beats only half the field.
    expect(result).toContain("| transit | 0 | 320 | 320 | 320 | 160 | 160 | -320 | 320 |");
    expect(result).toContain(
      "| transit | 0.00 | 50.00 | 100.00 | 100.00 | 25.00 | 75.00 | -50.00 | 100.00 |",
    );
    expect(result).toContain(
      "| transit | -5.00 | 0.00 | 1.00 | 5.00 | 4.50 | 5.50 | -1.00 | 10.00 |",
    );
  });
  it("reuses the proper same-referee outcomes where all three updated mayors are absent", () => {
    const ahead = study("balanced", 55);
    const behind = study("balanced", 45);
    const result = attribution(ahead, reruns(behind), reruns(ahead), behind);
    // Balanced starts in 42 fields without a changed strategy, none at eight seats.
    expect(result).toContain("| balanced | 320 | 42 | 278 | 0 | -278 | -42 | 0 | -320 |");
    expect(result).toContain("| balanced | 64 | 0 | 64 | 0 | -64 | 0 | 0 | -64 |");
  });
  it("weights starts equally, separates the eight-seat subset and ignores control rows and file order", () => {
    const games = study("services", 40)
      .filter((g) => g.length < 8)
      .concat(study("services", 60).filter((g) => g.length === 8));
    const selected = reruns(games);
    const control = required(games[0]).map((r) => ({ ...r, variant: "mirror" as const }));
    const result = attribution(
      [control, ...games].reverse(),
      selected.slice().reverse(),
      selected,
      games,
    );
    expect(result).toBe(attribution(games, selected, selected, games));
    expect(result).toContain("| services | 20.00 | 20.00 | 20.00 | 20.00 |");
    expect(result).toContain("| services | 100.00 | 100.00 | 100.00 | 100.00 |");
    expect(result).not.toContain("## Holdout");
  });
  it("requires disjoint matched eight-seat holdout seeds in all four arms", () => {
    const games = study("transit", 50);
    const selected = reruns(games);
    const extra = study(
      "services",
      51,
      fixtures(2, 4).filter((f) => f.lineup.length === 8),
    );
    const report = (last: Game[]) =>
      attribution(games, selected, selected, games, [extra, extra, extra, last]);
    expect(report(extra)).toContain("| services | 32 | 32 | 32 | 32 | 0 | 0 | 0 | 0 |");
    expect(() => report(games.filter((g) => g.length === 8).slice(0, 32))).toThrow("Missing D");
    expect(() => report(extra.slice(1))).toThrow("Expected");
  });
  it("checks omitted orders and requires the complete eight-seat probe schedule", () => {
    const base = study("transit", 45);
    const affected = reruns(base);
    const cases = study("transit", 55, eight);
    const complete = base.concat(withoutTransport(55));
    const report = () =>
      attribution(complete, affected, affected, complete, undefined, (name) =>
        name.endsWith("-no-transport") ? withoutTransport(55) : cases,
      );
    expect(report()).toContain("| transit | bus | 0 → 64 | 0.00% → 100.00% | 10.00 |");
    const actions = required(
      required(required(cases[0]).find((r) => r.strategy === "transit")).actions,
    );
    actions.bus = 1;
    expect(report).toThrow("Unexpected order in skip-bus");
    cases.pop();
    expect(report).toThrow("Expected 64");
  });
  it("splits the change in the no-transport advantage across scripts and rules", () => {
    const result = attribution(
      study("transit", 45).concat(withoutTransport(55)),
      reruns(study("transit", 51)),
      reruns(study("transit", 44)),
      study("transit", 52).concat(withoutTransport(49)),
      undefined,
      (name) => {
        if (name === "B-no-transport") return withoutTransport(55).reverse();
        if (name === "C-no-transport") return withoutTransport(46);
        if (name === "growth-alone") return study("growth", 55, eight);
        if (name === "industry-alone") return study("industry", 55, eight);
        return study("transit", 55, eight);
      },
    );
    expect(result).toContain("| Growth only | 0 · 42.86% | 64 · 100.00% | 0 · 42.86% |");
    expect(result).toContain("| Industry only | 0 · 42.86% | 0 · 42.86% | 64 · 100.00% |");
    expect(result).toContain("| A | 0 → 64 | 45.00 → 55.00 | 10.00 |");
    expect(result).toContain("| D | 64 → 0 | 52.00 → 49.00 | -3.00 |");
    expect(result).toContain("| Wins | 64 | 0 | 0 | -64 | -64 | -64 | 0 | -128 |");
    expect(result).toContain(
      "| Mean score | 10.00 | 4.00 | 2.00 | -3.00 | -5.50 | -7.50 | 1.00 | -13.00 |",
    );
  });
  it("keeps mobility losses and finance gains visible when the total score is unchanged", () => {
    const base = study("transit", 50);
    const affected = reruns(base);
    const noTransport = withoutTransport(50);
    const move = outcomes.indexOf("Mobility");
    const money = outcomes.indexOf("Finances");
    for (const game of noTransport) {
      const transit = required(game.find((r) => r.strategy === "transit"));
      // Offset the two ratings so the weighted score stays exactly 50.
      transit.ratings[move] = 50 - required(weights[money]);
      transit.ratings[money] = 50 + required(weights[move]);
    }
    const complete = base.concat(noTransport);
    const report = attribution(complete, affected, affected, complete, undefined, (name) =>
      name.endsWith("-no-transport") ? noTransport : base.filter((g) => g.length === 8),
    );
    const row = required(report.split("\n").find((line) => line.startsWith("| A | 64 → 64")));
    const values = row.split("|").slice(4, 7).map(Number);
    expect(values[0]).toBe(0);
    expect(required(values[1])).toBeLessThan(0);
    expect(values[2]).toBe(-required(values[1]));
  });
  it("rejects missing, contaminated or incorrectly labelled no-transport rows in any arm", () => {
    const base = study("transit", 45);
    const affected = reruns(base);
    const complete = base.concat(withoutTransport(55));
    const other = study("transit", 55, eight);
    const report = (a: Game[], b: Game[]) =>
      attribution(a, affected, affected, complete, undefined, (name) =>
        name === "B-no-transport" ? b : other,
      );
    expect(() => report(base, withoutTransport(55))).toThrow(
      "Expected 64 no-transport matches in A",
    );
    expect(() => report(complete, other)).toThrow("Expected 64 no-transport matches in B");
    const b = withoutTransport(55);
    const actions = required(
      required(required(b[0]).find((r) => r.strategy === "transit")).actions,
    );
    actions.fare_relief = 1;
    expect(() => report(complete, b)).toThrow("Unexpected order in B");
    b.push(required(b[0]));
    expect(() => report(complete, b)).toThrow("Duplicate B no-transport");
  });
  it("rejects missing, duplicated, unexpected or reordered baselines", () => {
    const games = study("transit", 50);
    const selected = reruns(games);
    const report = (b: Game[]) => attribution(games, b, selected, games);
    expect(() => report(selected.slice(1))).toThrow("Expected");
    expect(() => report(games)).toThrow("Expected");
    expect(() => report([...selected, required(selected[0])])).toThrow("Duplicate");
    expect(() => attribution(games.slice(1), selected, selected, games)).toThrow("Expected");
    const last = required(selected.at(-1));
    const a = required(last[0]);
    const b = required(last[1]);
    [a.strategy, b.strategy] = [b.strategy, a.strategy];
    expect(() => report(selected)).toThrow("Missing");
  });
  it("rejects invalid ranks, unfinished cities and missing council data", () => {
    const games = study("transit", 50);
    const selected = reruns(games);
    const compare = () => attribution(games, selected, selected, games);
    const rival = required(required(games[0])[1]);
    rival.rank = 2;
    expect(compare).toThrow("rank");
    rival.rank = 1;
    const snapshot = required(rival.snapshots[0]);
    snapshot[0] = 99;
    expect(compare).toThrow("City count");
    snapshot[0] = 100;
    rival.activity = undefined;
    expect(compare).toThrow("council");
  });
});
