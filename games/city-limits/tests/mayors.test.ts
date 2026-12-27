import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { respond, speak } from "../sim/mayors";
import { simulate } from "../sim/run";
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
