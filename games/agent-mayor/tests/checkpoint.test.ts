import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { checkpoint, restore } from "../src/checkpoint";
import { type Plan, type World, required } from "../src/model";
import { quote } from "../src/plans";
import { createWorld, resolve } from "../src/resolve";

function roster(world: World) {
  return Object.fromEntries(
    world.cities.flatMap(({ id: city, households }) =>
      households.flatMap(({ members }) =>
        members.map(
          ({ id, age, skill, school, absent }) =>
            [id, { city, age, skill, school, absent }] as const,
        ),
      ),
    ),
  );
}

describe("Agent Mayor checkpoints", () => {
  it("preserves each private roster, annual receipt and score over a century", () => {
    const live = createWorld([mkSeatId(0), mkSeatId(1)], "state-audit");
    let resumed = restore(checkpoint(structuredClone(live)));
    const caretaker: Plan = { kind: "caretaker" };
    const fair: Plan = {
      kind: "plan",
      orders: [{ id: "job_fair", ward: "Centre" }],
      budgets: "auto",
      message: "",
    };
    expect(quote(live, required(live.cities[0]), fair).ok).toBeTrue();
    const scores = [0, 0];
    const seen = {
      promotion: false,
      schooling: false,
      retirement: false,
      migration: false,
      carer: false,
    };
    let prior = roster(live);
    for (let turn = 0; turn < 20; turn++) {
      const plans = [turn === 0 ? fair : caretaker, caretaker];
      const receipts = resolve(live, plans);
      expect(resolve(resumed, structuredClone(plans))).toEqual(receipts);
      expect(receipts).toHaveLength(5 * live.cities.length);
      for (const { city, people, averageHappiness, score, happinessPoints } of receipts) {
        expect(score).toBeCloseTo((people * averageHappiness) / 100, 9);
        expect(averageHappiness).toBeGreaterThanOrEqual(0);
        expect(averageHappiness).toBeLessThanOrEqual(100);
        const points = Object.values(happinessPoints);
        expect(
          points.every((n) => Number.isSafeInteger(n) && n >= 0 && n <= people * 10),
        ).toBeTrue();
        expect(points.reduce((sum, n) => sum + n, 0)).toBe(Math.round(score * 100));
        scores[city] = score;
      }
      const saved = checkpoint(resumed);
      expect(saved).toEqual(checkpoint(structuredClone(live)));
      resumed = restore(saved);
      const current = roster(resumed);
      expect(current).toEqual(roster(live));
      for (const [id, person] of Object.entries(current)) {
        const old = prior[id];
        if (!old) continue;
        expect(person.age).toBe(old.age + 5);
        seen.promotion ||= person.skill > old.skill;
        seen.schooling ||= person.school > old.school;
        seen.retirement ||= old.age < 65 && person.age >= 65;
        seen.migration ||= old.city !== person.city;
        seen.carer ||= person.absent;
      }
      prior = current;
    }
    expect(live.year).toBe(100);
    expect(live.cities.map((city) => city.score)).toEqual(scores);
    expect(seen).toEqual({
      promotion: true,
      schooling: true,
      retirement: true,
      migration: true,
      carer: true,
    });
  }, 15000);
});
