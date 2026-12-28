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
  games.filter((g) => g.some((r) => r.strategy === "balanced" || r.strategy === "services"));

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
    data.unstaffedSpend = 100;
    expect(report).toThrow("operating sample");
    data.unstaffedSites = 1;
    expect(report).toThrow("operating sample");
    data.fundedSites = 1;
    expect(report()).toContain("Operating measurements");
  });
  it("reports every strategy and splits an interaction evenly across the two changes", () => {
    const result = attribution(
      study("balanced", 45),
      reruns(study("balanced", 50)),
      reruns(study("balanced", 51)),
      study("balanced", 55),
    );
    for (const name of strategies) expect(result).toContain(`| ${name} |`);
    // Tying all rivals counts as a shared win but beats only half the field.
    expect(result).toContain("| balanced | 0 | 320 | 320 | 320 | 160 | 160 | -320 | 320 |");
    expect(result).toContain(
      "| balanced | 0.00 | 50.00 | 100.00 | 100.00 | 25.00 | 75.00 | -50.00 | 100.00 |",
    );
    expect(result).toContain(
      "| balanced | -5.00 | 0.00 | 1.00 | 5.00 | 4.50 | 5.50 | -1.00 | 10.00 |",
    );
  });
  it("reuses same-referee outcomes when neither Balanced nor Services plays, even with Transit", () => {
    const ahead = study("transit", 55);
    const behind = study("transit", 45);
    const result = attribution(ahead, reruns(behind), reruns(ahead), behind);
    // Transit starts in 50 fields without a changed strategy, none at eight seats.
    expect(result).toContain("| transit | 320 | 50 | 270 | 0 | -270 | -50 | 0 | -320 |");
    expect(result).toContain("| transit | 64 | 0 | 64 | 0 | -64 | 0 | 0 | -64 |");
  });
  it("compares Transit with each rival only in shared games and weights each outcome in points", () => {
    // Neither rival's high scores in Transit-free fields should enter the margin.
    const withTransit = fixtures(4).filter((f) => f.lineup.includes("transit"));
    const without = fixtures(4).filter((f) => !f.lineup.includes("transit"));
    const a = study("balanced", 45, withTransit).concat(study("balanced", 90, without));
    const d = study("services", 55, withTransit).concat(study("services", 90, without));
    const move = outcomes.indexOf("Mobility");
    const money = outcomes.indexOf("Finances");
    // An offsetting change should leave total score and ties unchanged.
    for (const game of a) {
      const services = game.find((r) => r.strategy === "services");
      if (!services) continue;
      services.ratings[move] = 50 - required(weights[money]);
      services.ratings[money] = 50 + required(weights[move]);
    }
    const report = attribution(a, reruns(a), reruns(d), d);
    expect(report).toContain("| Shared starts | 208 | 208 | 216 | 216 |");
    expect(report).toContain("| Transit ahead | 208 | 0 | 0 | 0 |");
    expect(report).toContain("| Ties | 0 | 208 | 216 | 0 |");
    expect(report).toContain("| Mean margin | 5.00 | 0.00 | 0.00 | -5.00 |");
    const points = (label: string) => {
      const row = required(report.split("\n").find((line) => line.startsWith(`| ${label} |`)));
      return row.split("|").slice(2, 6).map(Number);
    };
    const mobility = points("Mobility");
    expect(required(mobility[2])).toBeGreaterThan(0);
    expect(points("Finances")[2]).toBe(-required(mobility[2]));
    const components = outcomes.map(points);
    for (const [i, total] of points("Mean margin").entries()) {
      expect(components.reduce((sum, row) => sum + required(row[i]), 0)).toBeCloseTo(total);
    }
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
  it("pairs holdout transport controls with their own seeds and checks the actual orders", () => {
    const base = study("transit", 50);
    const selected = reruns(base);
    const games = base.concat(withoutTransport(50));
    const held = study(
      "transit",
      55,
      fixtures(2, 4).filter((f) => f.lineup.length === 8),
    );
    const control: Game[] = held.map((g) => g.map((r) => ({ ...r, variant: "no-transport" })));
    const report = () =>
      attribution(games, selected, selected, games, [held, held, held, held], (name) => {
        if (name.startsWith("holdout-omitted/")) return control;
        if (name.endsWith("-no-transport")) return withoutTransport(50);
        return base.filter((g) => g.length === 8);
      });
    expect(report()).toContain("| D | 32 → 32 | 55.00 → 55.00 | 0.00 |");
    const actions = required(
      required(required(control[0]).find((r) => r.strategy === "transit")).actions,
    );
    actions.bus = 1;
    expect(report).toThrow("Unexpected order");
    actions.bus = 0;
    for (const row of required(control[0])) row.seed = required(required(base[0])[0]).seed;
    expect(report).toThrow("Missing holdout-omitted");
  });
  it("compares each isolated rule with A and C and rejects foreign or mixed probe rows", () => {
    const a = study("transit", 45);
    const c = study("transit", 50);
    const d = study("transit", 55);
    const omitted = withoutTransport(55);
    const cases = study("transit", 55, eight);
    const college = study("industry", 55, eight).reverse();
    const report = () =>
      attribution(a.concat(omitted), reruns(a), reruns(c), d.concat(omitted), undefined, (name) => {
        if (name === "college") return college;
        if (name.endsWith("-no-transport")) return omitted;
        return cases;
      });
    expect(report()).toContain("| transit | 0 · 0.00% | 0 · 42.86% | 64 · 100.00% | 64 · 50.00% |");
    college.push(required(omitted[0]));
    expect(report).toThrow("Unexpected variant in college");
    college.pop();
    for (const r of required(cases[0])) r.seed = "other";
    expect(report).toThrow("Missing safety");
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
    expect(report()).toContain("| transit | park | 0 → 64 | 0.00% → 100.00% | 10.00 |");
    for (const [mayor, order, probe] of [
      ["transit", "park", "omit-transit-parks"],
      ["balanced", "station", "omit-balanced-rail"],
      ["services", "community_outreach", "omit-services-outreach"],
    ] as const) {
      const actions = required(
        required(required(cases[0]).find((r) => r.strategy === mayor)).actions,
      );
      actions[order] = 1;
      expect(report).toThrow(`Unexpected order in ${probe}`);
      delete actions[order];
    }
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
        if (name === "balanced-alone") return study("balanced", 55, eight);
        if (name === "services-alone") return study("services", 55, eight);
        return study("transit", 55, eight);
      },
    );
    expect(result).toContain("| Balanced only | 0 · 42.86% | 64 · 100.00% | 0 · 42.86% |");
    expect(result).toContain("| Services only | 0 · 42.86% | 0 · 42.86% | 64 · 100.00% |");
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
