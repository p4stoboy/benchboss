import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { closeAccounts, distribute, ledger } from "../src/finance";
import { asset } from "../src/infrastructure";
import { CREDIT, type Order, type Plan, type World, draw, required } from "../src/model";
import { quote } from "../src/plans";
import { createWorld, resolve } from "../src/resolve";
import { LOCAL_FARE, book, copyRoutes, journey, routes } from "../src/transport";

const start = () => createWorld([mkSeatId(0), mkSeatId(1)], "accounts");
function settle(w: World, left: Order[], right: Order[] = []) {
  const plans = w.cities.map((city, i): Plan => {
    const p = {
      kind: "plan",
      budgets: "auto",
      orders: i === 0 ? left : right,
      message: "",
    } as const;
    const checked = quote(w, city, p);
    if (!checked.ok) throw Error(checked.reason);
    return { ...p, orders: checked.orders };
  });
  return resolve(w, plans).filter((r) => r.city === 0);
}
describe("Annual municipal accounts", () => {
  it("waives both selected fares for the whole term at the cost of lost receipts", () => {
    const world = start();
    const city = required(world.cities[0]);
    const lines = city.assets.filter((a) => a.kind === "bus");
    const selected = lines.slice(0, 2);
    const receipts = settle(
      world,
      selected.map((a) => ({ id: "fare_relief", asset: a.id })),
    );
    for (const { ledger } of receipts) {
      expect(ledger.programs).toBe(0);
      expect(ledger.held).toBe(0);
    }
    const paths = routes(world);
    for (const a of selected) {
      expect(a.used).toBeGreaterThan(0);
      expect(required(journey(paths, 0, a.ward, 0, a.to)).fare).toBe(0);
    }
    const paid = required(lines[2]);
    expect(required(journey(paths, 0, paid.ward, 0, paid.to)).fare).toBeGreaterThan(0);
    const billed = lines.slice(2).reduce((n, a) => n + Math.min(a.used * LOCAL_FARE, a.spent), 0);
    expect(billed).toBeGreaterThan(0);
    expect(city.ledger.localFares).toBe(billed);
    settle(world, []);
    expect(required(journey(routes(world), 0, 0, 0, 1)).fare).toBeGreaterThan(0);
  });
  it("recovers fares per public line up to spend, excluding relieved and private trips", () => {
    const run = (free: boolean, privateBus: boolean, spend: number) => {
      const world = start();
      const city = required(world.cities[0]);
      const bus = asset("bus", "bus", 0, 1);
      const metro = asset("metro", "metro", 1, 2);
      city.assets = [bus, metro];
      for (const a of city.assets) {
        a.slots = a.reverseSlots = a.capacity;
        a.spent = spend;
      }
      if (free) city.active = [{ id: "fare_relief", asset: bus.id }];
      if (privateBus) bus.privateUntil = 1;
      const network = routes(world);
      const through = required(journey(network, 0, 0, 0, 2));
      const reverse = required(journey(network, 0, 1, 0, 0));
      const projected = required(journey(copyRoutes(network), 0, 0, 0, 2));
      expect(book(projected)).toBeTrue();
      expect(book(through)).toBeTrue();
      expect(book(reverse)).toBeTrue();
      closeAccounts(city, 1);
      const { localFares, railFares, recurring } = city.ledger;
      expect(railFares).toBe(0);
      expect(ledger(city.cash, 2).localFares).toBe(0);
      return {
        localFares,
        recurring,
        bus: reverse.fare,
        metro: through.fare - reverse.fare,
        operator: bus.balance,
      };
    };
    const paid = run(false, false, CREDIT);
    expect(paid.localFares).toBe(paid.bus * 2 + paid.metro);
    expect(paid.localFares).toBeGreaterThan(0);
    const free = run(true, false, CREDIT);
    expect(free.localFares).toBe(paid.metro);
    expect(paid.recurring - free.recurring).toBe(2 * paid.bus);
    const privateTrip = run(false, true, CREDIT);
    expect(privateTrip.operator).toBe(2 * privateTrip.bus);
    expect(privateTrip.localFares).toBe(paid.metro);
    const cap = paid.bus + Math.floor(paid.bus / 2);
    expect(run(false, false, cap).localFares).toBe(cap + paid.metro);
    expect(run(false, false, 0).localFares).toBe(0);
  });

  it("spends every assignable cent without violating caps or zero shares", () => {
    for (let i = 0; i < 1000; i++) {
      const funds = draw(7, i, 1, 0) % 4000000;
      const bills = Array.from({ length: 8 }, (_, j) => draw(7, i, 2, j) % 500000);
      const weights = bills.map((_, j) => draw(11, i, 3, j) % 5);
      const awards = distribute(funds, weights, bills);
      expect(
        awards.every((v, j) => v >= 0 && v <= required(bills[j]) && (v === 0 || weights[j])),
      ).toBeTrue();
      const eligible = bills.reduce((s, v, j) => s + (weights[j] ? v : 0), 0);
      expect(awards.reduce((a, b) => a + b, 0)).toBe(Math.min(funds, eligible));
    }
  });
  it("applies construction and debt once, preserves receipts and returns idle emergency escrow", () => {
    const w = start();
    const rows = settle(w, [
      { id: "bond" },
      { id: "school", ward: "Heights" },
      { id: "water_delivery", ward: "Centre" },
    ]);
    expect(rows.filter((r) => r.ledger.capital > 0)).toHaveLength(1);
    expect(rows.filter((r) => r.ledger.loan > 0)).toHaveLength(1);
    expect(rows[1]?.ledger.upkeep).toBeGreaterThan(required(rows[0]).ledger.upkeep);
    expect(rows.flatMap((r) => r.fired)).toEqual([]);
    for (const r of rows) {
      const l = r.ledger;
      const refund = r.year === 5 ? required(rows[0]).escrow : 0;
      expect(r.cash).toBe(
        l.open +
          l.loan +
          l.recurring +
          l.awards -
          l.debtPaid -
          l.capital -
          r.escrow -
          l.operating -
          l.programs -
          l.imports +
          refund,
      );
    }
    const next = settle(w, []);
    expect(required(next[0]).ledger.due).toBeGreaterThan(0);
    expect(required(next[1]).ledger.due).toBe(0);
  });
  it("matches bilateral fees once, stops on expiry and leaves an unmatched bid unspent", () => {
    const left = { id: "care_pact", service: "clinic", partner: "seat:1" } as const;
    const right = { ...left, partner: "seat:0" };
    const w = start();
    const rejected = settle(w, [left]);
    expect(rejected[0]?.ledger.capital).toBe(0);
    expect(w.cities[0]?.pacts).toHaveLength(0);
    const rows = settle(w, [left], [right]);
    expect(required(rows[0]).ledger.capital).toBeGreaterThan(0);
    expect(rows.slice(1).every((r) => r.ledger.capital === 0)).toBeTrue();
    expect(w.cities.every((c) => c.pacts.length === 1)).toBeTrue();
    settle(w, []);
    expect(w.cities.every((c) => !c.pacts.length)).toBeTrue();
  });
  it("does not create a vacant lot when converting and retiring a legacy office", () => {
    const w = start();
    const c = required(w.cities[0]);
    const original = c.wards.map((v) => v.sites);
    const office = required(c.assets.find((a) => a.kind === "office"));
    c.topics.push("Planning");
    settle(w, [{ id: "convert", asset: office.id }]);
    const flats = required(c.assets.find((a) => a.kind === "flats" && !a.id.startsWith("legacy-")));
    settle(w, [{ id: "retire", asset: flats.id }]);
    expect(c.wards.map((v) => v.sites)).toEqual(original);
  });
  it("charges for the post-century instalment without debiting it early", () => {
    const w = start();
    w.year = 95;
    const rows = settle(w, [{ id: "bond" }]);
    const paid = rows.reduce((n, r) => n + r.ledger.debtPaid, 0);
    const assessed = rows.reduce((n, r) => n + r.ledger.obligations - r.ledger.upkeep, 0);
    expect(assessed).toBeGreaterThan(paid);
    expect(assessed - paid).toBe(required(w.cities[0]).debt[101] ?? 0);
    expect(rows[0]?.ledger.due).toBe(0);
    expect(paid / CREDIT).toBeGreaterThan(0);
  });
});
