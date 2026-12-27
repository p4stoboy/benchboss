import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { asset } from "../src/infrastructure";
import { resident } from "../src/migration";
import { type City, required } from "../src/model";
import { quote } from "../src/plans";
import { createWorld, resolve } from "../src/resolve";
import { routes } from "../src/transport";
import { accounts, demand, work } from "../src/work";

const region = () => createWorld([mkSeatId(0), mkSeatId(1)], "trade");
function newMarket() {
  const world = region();
  world.year = 1;
  const a = required(world.cities[0]);
  const b = required(world.cities[1]);
  const h = required(a.households[0]);
  h.ward = 0;
  h.members = [];
  a.households = [h];
  b.households = [];
  a.assets = [];
  b.assets = [];
  function add(c: City, kind: string, ward: number, to = -1) {
    const site = asset(`site-${c.assets.length}`, kind, ward, to);
    site.potential = site.slots = site.capacity;
    c.assets.push(site);
    return site;
  }
  return { world, a, b, h, add };
}

describe("Regional employment and contracts", () => {
  it("compares after-fare pay across the whole connected market after ward hiring", () => {
    for (const scenario of ["better", "same", "local", "broken", "expired"]) {
      const { world, a, b, h, add } = newMarket();
      const worker = resident(world, 34, 1);
      h.members.push(worker);
      const local = add(a, "office", scenario === "local" ? 0 : 1);
      const foreign = add(b, "office", 1);
      // A previous fully staffed post keeps its wage offer.
      if (scenario !== "same") {
        local.wage = 1275;
        local.posts = local.filled = 1;
        foreign.wage = 1550;
        foreign.posts = foreign.filled = 1;
      }
      const origin = add(a, "bus", 0, 1);
      const destination = add(b, "bus", 0, 1);
      for (const c of [a, b]) {
        const ward = c === a ? 1 : 0;
        const station = add(c, "station", ward);
        const rail = add(c, "rail_pact", ward);
        rail.partner = 1 - c.id;
        rail.station = station.id;
        if (scenario === "broken" && c === b) station.slots = 0;
        c.pacts.push({
          id: rail.id,
          kind: "rail_pact",
          partner: rail.partner,
          station: station.id,
          start: 1,
          end: scenario === "expired" ? 0 : 5,
          hold: 0,
        });
      }
      demand(world);
      work(world, routes(world));
      accounts(world);
      const across = scenario === "better";
      expect(worker.job).toBe(across ? b.id : a.id);
      expect(origin.used).toBe(Number(scenario !== "local"));
      expect(destination.used).toBe(Number(across));
      expect(local.filled + foreign.filled).toBe(1);
      expect(a.ledger.commuters).toBe(Number(across));
      if (across) {
        expect(worker.mobile).toBeFalse();
        expect(worker.wage - worker.tax - worker.commuteFare).toBeGreaterThan(0);
      }
    }
  });

  it("matches opening quotes with actual setup, maintenance and assessed payroll at each pay rate", () => {
    for (const pay of [90, 100, 110]) {
      const world = region();
      for (const c of world.cities) {
        c.assets.push(asset("platform", "station", 0));
        c.pay = pay;
      }
      const quotes = world.cities.map((c) => {
        const q = quote(world, c, {
          kind: "plan",
          budgets: "auto",
          message: "",
          orders: [{ id: "rail_pact", partner: required(world.cities[1 - c.id]).seat }],
        });
        if (!q.ok) throw Error(q.reason);
        return q;
      });
      const rows = resolve(
        world,
        quotes.map((q) => ({
          kind: "plan",
          budgets: "auto",
          message: "",
          orders: q.orders,
        })),
      );
      for (const city of world.cities) {
        const q = required(quotes[city.id]);
        const initial = required(rows[city.id]);
        expect(initial.ledger.capital).toBe(q.pacts);
        expect(initial.ledger.upkeep).toBe(q.upkeep);
        const next = quote(world, city, { kind: "caretaker" });
        if (!next.ok) throw Error(next.reason);
        expect(next.upkeep).toBeGreaterThan(q.upkeep);
        for (const r of rows.filter((r) => r.city === city.id && r.year > 1)) {
          expect(r.ledger.upkeep).toBe(next.upkeep);
          expect(r.ledger.capital).toBe(0);
          expect(Number.isSafeInteger(r.cash)).toBeTrue();
        }
      }
    }
  });

  it("pays only for staffed freight that fits through an accessible yard", () => {
    const ship = (workers: number, capacity: number, distance: number) => {
      const { world, a, h, add } = newMarket();
      h.members = Array.from({ length: workers }, () => resident(world, 33));
      const factory = add(a, "factory", 0);
      const yard = add(a, "freight_yard", distance);
      yard.slots = capacity;
      a.active = [{ id: "export_bid" }];
      demand(world);
      work(world, routes(world));
      expect(yard.used).toBeLessThanOrEqual(Math.min(factory.filled, yard.slots));
      expect(a.ledger.levies).toBe(factory.filled * a.levy);
      expect(a.ledger.awards > 0).toBe(yard.used > 0);
      return a.ledger.awards;
    };
    const small = ship(8, 24, 0);
    expect(small).toBeGreaterThan(0);
    expect(ship(24, 8, 1)).toBe(small);
    expect(ship(24, 24, 1)).toBeGreaterThan(small);
    expect(ship(24, 24, 2)).toBe(0);
    expect(ship(0, 24, 0)).toBe(0);
  });
});
