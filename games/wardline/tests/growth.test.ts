import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { required } from "../src/model";
import { demography, growthRating, outcomes } from "../src/population";
import { createWorld } from "../src/resolve";
import { routes } from "../src/transport";

describe("Growth in a liveable city", () => {
  it("rewards each supported increase, including recovery below the starting population", () => {
    const populations = [0, 1000, 2200, 2500, 2800, 3100, 3500];
    let previous = -1;
    for (const people of populations) {
      const covered = growthRating(people, people * 2, people * 2, 500, 500);
      expect(covered).toBeGreaterThan(previous);
      expect(covered).toBeLessThanOrEqual(10000);
      expect(Number.isSafeInteger(covered)).toBeTrue();
      previous = covered;
    }
    expect(growthRating(0, 5000, 5000, 100, 0)).toBe(0);
    expect(growthRating(10000, 20000, 20000, 500, 500)).toBe(previous);
  });

  it("cannot replace essential services with surplus cash or fund deficits with population alone", () => {
    const stable = growthRating(2500, 5000, 5000, 500, 500);
    const expanded = growthRating(3000, 6000, 6000, 500, 500);
    expect(expanded - stable).toBeGreaterThan(stable);
    expect(growthRating(3000, 1500, 6000, 10000, 500)).toBeLessThan(stable);
    expect(growthRating(3000, 6000, 6000, 100, 500)).toBeLessThan(stable);
    expect(growthRating(3000, 6000, 6000, 0, 0)).toBe(expanded);
    expect(growthRating(3000, 0, 6000, 500, 500)).toBe(0);
  });

  it("uses this year's occupied homes and delivered services before migration", () => {
    const score = (deprived?: "homes" | "water" | "school" | "safety" | "health" | "budget") => {
      const w = createWorld([mkSeatId(0), mkSeatId(1)], "growth");
      w.year = 1;
      const c = required(w.cities[0]);
      c.ledger.recurring = deprived === "budget" ? 50 : 100;
      c.ledger.obligations = 100;
      for (const h of c.households) {
        if (deprived === "homes") h.home = "none";
        h.serviced = deprived !== "water";
        for (const p of h.members) {
          p.safe = deprived !== "safety";
          p.treated = deprived !== "health";
          p.educated = deprived !== "school" && p.age >= 6 && p.age < 18;
        }
      }
      demography(w, routes(w));
      return required(c.ratings[outcomes.indexOf("Growth")]);
    };
    const full = score();
    expect(full).toBeGreaterThan(0);
    expect(score("homes")).toBe(0);
    expect(score("water")).toBe(0);
    for (const area of ["school", "safety", "health", "budget"] as const)
      expect(score(area)).toBeLessThan(full);
  });
});
