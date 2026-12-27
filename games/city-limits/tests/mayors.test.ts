import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { respond, speak } from "../sim/mayors";
import { simulate } from "../sim/run";
import { strategies, strategy } from "../sim/strategies";
import { deliverCouncil, silence } from "../src/council";
import { asset } from "../src/infrastructure";
import { CREDIT, required } from "../src/model";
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
      expect(strategy(world, c, policy, false, "managed")).toEqual(
        strategy(world, c, policy, false, "classic"),
      );
    }
    const plan = (managed: boolean) => {
      const p = strategy(world, c, "growth", false, managed ? "managed" : "classic");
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
  it("changes only the selected specialist, targeting recent school shortages before welfare", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "specialists");
    const c = required(world.cities[0]);
    for (const p of strategies) {
      const prior = strategy(world, c, p, false, "managed");
      const current = strategy(world, c, p, false, "revised");
      expect(strategy(world, c, p, false, "services-only")).toEqual(
        p === "services" ? current : prior,
      );
      expect(strategy(world, c, p, false, "transit-only")).toEqual(
        p === "transit" ? current : prior,
      );
      if (p !== "services" && p !== "transit") expect(current).toEqual(prior);
    }
    const orders = () => {
      const plan = strategy(world, c, "services");
      if (plan.kind !== "plan") throw Error("Expected service orders");
      return plan.orders;
    };
    for (const ward of c.wards) ward.history.push([100, 100, 100, ward.id === 0 ? 5 : 90]);
    expect(orders()).toContainEqual({ id: "school", ward: "Centre" });
    expect(orders().some((o) => o.id === "welfare")).toBeFalse();
    world.year = 5;
    c.cash = 100 * CREDIT;
    expect(orders().some((o) => o.id === "welfare")).toBeFalse();
    c.ledger.recurring = 10 * CREDIT;
    expect(orders()).toContainEqual({ id: "welfare" });
  });
  it("uses busy local lines for relief and waits for a rail partner before building one station", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "network");
    const c = required(world.cities[0]);
    const partner = required(world.cities[1]);
    world.year = 5;
    c.topics = ["Planning", "Transit"];
    c.cash = 100 * CREDIT;
    c.ledger.recurring = 10 * CREDIT;
    const orders = () => {
      const plan = strategy(world, c, "transit");
      if (plan.kind !== "plan") throw Error("Expected transit orders");
      return plan.orders;
    };
    const builds = () => orders().some((o) => o.id === "station");
    expect(builds()).toBeFalse();
    expect(orders().some((o) => o.id === "fare_relief")).toBeFalse();
    const line = required(c.assets.find((a) => a.kind === "bus"));
    line.used = line.capacity;
    expect(orders()).toContainEqual({ id: "fare_relief", asset: line.id });
    partner.assets.push(asset("foreign", "station", 0));
    expect(builds()).toBeTrue();
    c.assets.push(asset("local", "station", 0));
    expect(builds()).toBeFalse();
    expect(orders()).toContainEqual({ id: "rail_pact", partner: partner.seat });
  });
  it("isolates each mayor in single-policy experiments at every turn", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "isolate");
    const c = required(world.cities[0]);
    c.cash = 100 * CREDIT;
    c.ledger.recurring = 10 * CREDIT;
    for (let year = 0; year < 100; year += 5) {
      world.year = year;
      for (const policy of strategies) {
        const before = strategy(world, c, policy, false, "revised");
        const after = strategy(world, c, policy);
        for (const changed of ["growth", "industry", "transit"] as const) {
          expect(strategy(world, c, policy, false, `${changed}-alone`)).toEqual(
            policy === changed ? after : before,
          );
        }
        if (!["growth", "industry", "transit"].includes(policy)) expect(after).toEqual(before);
      }
    }
  });
  it("adds a parallel bus only on a busy starter corridor", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "busy");
    const c = required(world.cities[0]);
    world.year = 5;
    c.ledger.recurring = 10 * CREDIT;
    c.cash = 100 * CREDIT;
    const route = () => {
      const p = strategy(world, c, "transit");
      if (p.kind !== "plan") throw Error("expected orders");
      return p.orders.find((o) => o.id === "bus");
    };
    expect(route()).toBeUndefined();
    const line = required(c.assets.find((a) => a.kind === "bus" && a.ward === 1));
    line.used = line.capacity;
    expect(route()).toMatchObject({ from: "Works", to: "Heights" });
  });
  it("connects one high-rent ward before expanding and waits when housing is unserviced", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "development");
    const c = required(world.cities[0]);
    c.cash = 100 * CREDIT;
    c.ledger.recurring = 10 * CREDIT;
    c.topics = ["Energy", "Planning"];
    const orders = () => {
      const p = strategy(world, c, "growth");
      if (p.kind !== "plan") throw Error("expected growth orders");
      return p.orders;
    };
    world.year = 10;
    const ward = required(c.wards[1]);
    ward.rent = 500;
    const utilities = orders().filter((o) => ["waterworks", "sewers", "substation"].includes(o.id));
    expect(utilities.map((o) => o.id).sort()).toEqual(["sewers", "substation", "waterworks"]);
    expect(utilities.every((o) => o.ward === "Works")).toBeTrue();
    world.year = 15;
    const housing = () => orders().find((o) => o.id === "public_homes");
    for (const o of utilities) {
      expect(housing()).toBeUndefined();
      c.assets.push(asset(o.id, o.id, ward.id));
    }
    expect(housing()?.ward).toBe("Works");
    ward.servicedMarket = 0;
    expect(housing()).toBeUndefined();
  });
  it("places freight in a production ward and avoids redundant new yards and factories", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1)], "freight");
    const c = required(world.cities[0]);
    c.cash = 100 * CREDIT;
    c.ledger.recurring = 10 * CREDIT;
    c.topics = ["Logistics"];
    const orders = () => {
      const p = strategy(world, c, "industry");
      if (p.kind !== "plan") throw Error("expected industry orders");
      return p.orders;
    };
    expect(orders().some((o) => o.id === "factory")).toBeTrue();
    c.assets.push(asset("built", "factory", 1));
    expect(orders().some((o) => o.id === "factory")).toBeFalse();
    world.year = 5;
    const yard = () => orders().find((o) => o.id === "freight_yard");
    expect(yard()?.ward).toBe("Works");
    c.assets.push(asset("yard", "freight_yard", 1));
    expect(yard()).toBeUndefined();
    expect(orders().some((o) => o.id === "export_bid")).toBeTrue();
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
