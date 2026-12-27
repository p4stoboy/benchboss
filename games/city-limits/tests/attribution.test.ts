import { describe, expect, it } from "bun:test";
import { attribution, removalStudy, sensitivity } from "../sim/attribution";
import { fixtures, type simulate } from "../sim/run";
import { required } from "../src/model";
import { outcomes } from "../src/population";

type Game = ReturnType<typeof simulate>;

// All rivals score 50. Growth can finish behind, tied or ahead.
function study(growth: number, eight = growth): Game[] {
  return fixtures(4)
    .filter((f) => f.lineup.includes("growth"))
    .map(({ seed, lineup }) => {
      const target = lineup.length === 8 ? eight : growth;
      return lineup.map((strategy, city) => {
        const score = strategy === "growth" ? target : 50;
        return {
          seed,
          variant: "baseline",
          city,
          strategy,
          n: lineup.length,
          score,
          rank: score === 50 ? (target > 50 ? 2 : 1) : score > 50 ? 1 : lineup.length,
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

describe("Growth attribution", () => {
  it("splits the interaction across both paths and awards half credit for ties", () => {
    const result = attribution(study(45), study(50), study(51), study(55));
    expect(result).toContain("| B · old / managed | 320 | 50.00% | 1.00 | 2500.00 | 0.00 | 0.00 |");
    expect(result).toContain("| Script under old rules (B − A) | 50.00 | 5.00 |");
    expect(result).toContain("| Rules with classic Growth (C − A) | 100.00 | 6.00 |");
    expect(result).toContain("| Interaction (D − C − B + A) | -50.00 | -1.00 |");
    expect(result).toContain("| Script contribution | 25.00 | 4.50 |");
    expect(result).toContain("| Rules contribution | 75.00 | 5.50 |");
    expect(result).toContain("| Combined (D − A) | 100.00 | 10.00 |");
  });
  it("weights starts equally, isolates eight seats and ignores other variants and file order", () => {
    const games = study(40, 60);
    const control = required(games[0]).map((r) => ({ ...r, variant: "mirror" as const }));
    const shuffled = [control, ...games].reverse();
    const result = attribution(shuffled, games, games, games);
    expect(result).toBe(attribution(games, games, games, games));
    expect(result).toContain("| A · old / classic | 64 | 20.00% |");
    expect(result).toContain(
      "| A · old / classic | 64 | 100.00% | 1.00 | 2500.00 | 0.00 | 10.00 |",
    );
  });
  it("rejects missing, duplicated and reordered lineups even when every cell agrees", () => {
    const games = study(50);
    const compare = () => attribution(games, games, games, games);
    const last = required(games.pop());
    expect(compare).toThrow("Expected");
    games.push(required(games[0]));
    expect(compare).toThrow("Duplicate");
    games.pop();
    games.push(last);
    const a = required(last[0]);
    const b = required(last[1]);
    [a.strategy, b.strategy] = [b.strategy, a.strategy];
    expect(compare).toThrow("Missing");
  });
  it("detects a supposedly omitted order and distinguishes tied winners by script", () => {
    const base = study(45);
    const eight = study(50).filter((g) => g.length === 8);
    expect(removalStudy(base, () => eight)).toContain("| growth | welcome | 0 → 64 | 5.00 |");
    const row = required(required(eight[0]).find((r) => r.strategy === "green"));
    required(row.actions).retrofit = 1;
    expect(() => removalStudy(base, () => eight)).toThrow("Order still present in no-retrofit");
    expect(attribution(base, base, base, study(55))).toContain("| green | 64 | 64 | 64 | 0 |");
  });
  it("uses the same eight-seat starts across rule reversions and counts tied winners", () => {
    const base = study(55);
    const eight = study(45).filter((g) => g.length === 8);
    const report = sensitivity(base, () => eight);
    expect(report).toContain("| None (1.3.0) | 0 | 0 | 64 | 0 | 0 | 1.00 |");
    expect(report).toContain("| All-or-nothing environment | 64 | 64 | 0 | 64 | 256 | 8.00 |");
    expect(() => sensitivity(base, () => eight.slice(1))).toThrow("Expected");
  });
  it("rejects invalid ranks, unfinished cities and missing council data", () => {
    const games = study(50);
    const compare = () => attribution(games, games, games, games);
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
