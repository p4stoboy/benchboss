import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { closeAccounts } from "../src/finance";
import { resident } from "../src/migration";
import { required } from "../src/model";
import { createWorld } from "../src/resolve";
import { accounts, demand } from "../src/work";

function homeEconomy() {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "local-market");
  const city = required(world.cities[0]);
  const h = required(city.households[0]);
  h.ward = 0;
  h.home = "market";
  h.serviced = true;
  city.households = [h];
  const rent = required(city.wards[0]).rent;
  return { world, city, h, rent };
}

describe("population and the local economy", () => {
  it("converts paid necessities into orders without erasing hardship or spending unpaid bills", () => {
    const purchases = (takeHome: number) => {
      const { world, city, h, rent } = homeEconomy();
      const worker = resident(world, 30);
      worker.wage = rent + takeHome;
      h.members = [worker];
      accounts(world);
      return { local: city.ledger.localEssentials, orders: city.spending, gap: h.gap };
    };
    const empty = purchases(-100);
    const partial = purchases(200);
    const paid = purchases(400);
    const surplus = purchases(500);
    expect(empty.orders).toBe(0);
    expect(partial.local).toBeGreaterThan(0);
    expect(partial.orders).toBeLessThan(paid.orders);
    expect(partial.gap).toBeGreaterThan(paid.gap);
    expect(paid.gap).toBe(0);
    expect(paid.orders).toBe(paid.local);
    expect(surplus.local).toBe(paid.local);
    expect(surplus.orders - paid.orders).toBe(100);
  });
  it("spending after fares creates real retail orders only up to usable shop capacity", () => {
    const orders = (fare: number, slots: number) => {
      const { world, city, h, rent } = homeEconomy();
      const shop = required(city.assets.find((a) => a.kind === "shops"));
      city.assets = [shop];
      shop.potential = slots;
      h.members = Array.from({ length: 100 }, () => ({ ...resident(world, 30), wage: 400, fare }));
      required(h.members[0]).wage += rent;
      accounts(world);
      demand(world);
      return shop.orders;
    };
    expect(orders(400, 100)).toBe(0);
    expect(orders(0, 100)).toBeGreaterThan(orders(100, 100));
    expect(orders(0, 1)).toBe(1);
  });
  it("pays expansion funding only at close and only for occupied, serviced homes", () => {
    const result = (extra: number, home: "market" | "none", serviced: boolean) => {
      const { world, city, h } = homeEconomy();
      const cohort = (size: number) => Array.from({ length: size }, () => resident(world, 10));
      h.members = cohort(2500);
      city.households.push({ ...h, id: world.nextId++, home, serviced, members: cohort(extra) });
      const opening = city.cash;
      accounts(world);
      expect(city.cash).toBe(opening);
      closeAccounts(city, 1);
      return { cash: city.cash, grant: city.ledger.growthGrant };
    };
    const base = result(0, "market", true);
    expect(base.grant).toBe(0);
    expect(result(100, "market", false)).toEqual(base);
    expect(result(100, "none", true)).toEqual(base);
    const expanded = result(100, "market", true);
    expect(expanded.grant).toBeGreaterThan(0);
    expect(expanded.cash - base.cash).toBe(expanded.grant);
    expect(result(200, "market", true).grant).toBeGreaterThan(expanded.grant);
  });
});
