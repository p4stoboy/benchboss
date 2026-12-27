import { describe, expect, it } from "bun:test";
import { attribution } from "../sim/attribution";
import { fixtures, type simulate } from "../sim/run";
import { type Strategy, strategies } from "../sim/strategies";
import { required } from "../src/model";
import { outcomes } from "../src/population";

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
  games.filter((g) => g.some((r) => r.strategy === "transit" || r.strategy === "services"));

describe("Council attribution", () => {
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
  it("reuses the proper same-referee outcomes where both revised mayors are absent", () => {
    const ahead = study("balanced", 55);
    const behind = study("balanced", 45);
    const result = attribution(ahead, reruns(behind), reruns(ahead), behind);
    // Balanced starts in 78 fields without either changed strategy, none at eight seats.
    expect(result).toContain("| balanced | 320 | 78 | 242 | 0 | -242 | -78 | 0 | -320 |");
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
  it("checks the omitted orders and demands the complete eight-seat control schedule", () => {
    const base = study("services", 45);
    const affected = reruns(base);
    const cases = study("services", 55).filter((g) => g.length === 8);
    const report = () => attribution(base, affected, affected, base, undefined, () => cases);
    expect(report()).toContain("| services | childcare | 0 → 64 | 0.00% → 100.00% |");
    const actions = required(
      required(required(cases[0]).find((r) => r.strategy === "services")).actions,
    );
    actions.childcare = 1;
    expect(report).toThrow("Unexpected order in probe-no-childcare");
    cases.pop();
    expect(report).toThrow("Expected 64");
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
