import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { respond, speak } from "../sim/mayors";
import { simulate } from "../sim/run";
import { strategies, strategy } from "../sim/strategies";
import { deliverCouncil, silence } from "../src/council";
import { required } from "../src/model";
import { createWorld } from "../src/resolve";

describe("Scripted mayor decisions", () => {
  it("uses only delivered mail and its own diary when adding orders", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "mayors");
    const sender = required(world.cities[0]);
    const city = required(world.cities[1]);
    const letters = deliverCouncil(world, [speak(world, sender, "services"), silence()]);
    const none = deliverCouncil(world, [silence(), silence()]);
    const orders = (record: typeof letters) => {
      const p = respond(
        world,
        city,
        "green",
        record,
        { kind: "plan", budgets: "auto", orders: [], message: "" },
        false,
      );
      if (p.kind !== "plan") throw Error("expected a plan");
      return p.orders;
    };
    expect(orders(none)).toEqual([]);
    expect(orders(letters)).toEqual([{ id: "care_pact", partner: sender.seat, service: "clinic" }]);
    city.ledger.civic.unsolved = 12;
    required(city.wards[2]).civic.unsolved = 12;
    expect(orders(none)).toEqual([]);
    city.diary.push({ year: 1, text: "Open cases 7." });
    expect(orders(none)).toEqual([{ id: "community_outreach", ward: "Heights" }]);
  });
  it("changes Growth alone and skips expansion in wards with idle or disconnected supply", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "scarcity");
    const c = required(world.cities[0]);
    for (const policy of strategies.filter((p) => p !== "growth")) {
      expect(strategy(world, c, policy, false, true)).toEqual(
        strategy(world, c, policy, false, false),
      );
    }
    const plan = (managed: boolean) => {
      const p = strategy(world, c, "growth", false, managed);
      if (p.kind !== "plan") throw Error("Expected an active mayor");
      return p.orders.map((o) => o.id);
    };
    const builds = (ids: string[]) =>
      ids.some((id) => ["flats", "public_homes", "tower", "infill"].includes(id));
    expect(builds(plan(true))).toBeTrue();
    expect(plan(true)).toContain("school");
    for (const w of c.wards) w.servicedMarket = 0;
    expect(builds(plan(false))).toBeTrue();
    expect(builds(plan(true))).toBeFalse();
    for (const w of c.wards) {
      w.servicedMarket = w.market;
      w.rent = 150;
      w.healthPct = 20;
    }
    expect(builds(plan(true))).toBeFalse();
    expect(plan(true)).not.toContain("welcome");
    expect(plan(false)).toContain("welcome");
  });
  it("removes only the targeted mayor's housing orders in the classic control", () => {
    const fixture = { seed: "no-housing", lineup: ["growth" as const, "transit" as const] };
    const classic = simulate(fixture, true, "classic");
    const removed = simulate(fixture, true, "no-housing");
    const construction = (r: (typeof classic)[number]) =>
      ["flats", "tower", "infill", "public_homes"].some((id) => required(r.actions)[id]);
    expect(construction(required(classic[0]))).toBeTrue();
    expect(construction(required(removed[0]))).toBeFalse();
    expect(construction(required(removed[1]))).toBeTrue();
    expect(required(required(removed[0]).actions).welcome).toBeGreaterThan(0);
  }, 20000);
  it("keeps silent caretaker results identical with both runners", () => {
    const fixture = { seed: "quiet", lineup: ["caretaker" as const, "caretaker" as const] };
    const active = simulate(fixture, true);
    expect(active.map(({ activity, ...r }) => r)).toEqual(simulate(fixture));
    for (const { activity } of active) {
      expect(activity).toMatchObject({ letters: 0, contracts: 0, entries: 0, outreachYears: 0 });
      const a = required(activity);
      expect(a.solved + a.unsolved).toBe(a.crimes);
      expect(a.fires).toBeGreaterThanOrEqual(a.contained);
    }
  }, 20000);
});
