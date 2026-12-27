import { describe, expect, test } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { checkpoint, restore } from "../src/checkpoint";
import { migrate } from "../src/migration";
import { WARDS, required } from "../src/model";
import { connection } from "../src/region";
import { createWorld } from "../src/resolve";
import { routes } from "../src/transport";

function neighbourhood(count: number) {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "housing");
  world.year = 1;
  world.pool = 0;
  const city = required(world.cities[0]);
  const ward = required(city.wards[0]);
  city.households = city.households.slice(0, count);
  required(world.cities[1]).households = [];
  for (const h of city.households) {
    const p = required(h.members[0]);
    p.age = 40;
    p.job = city.id;
    h.members = [p];
    h.home = "market";
    h.tenure = world.year;
    h.income = 1000;
  }
  ward.accessible = true;
  return { world, city, ward };
}

function offers(a: number, b: number) {
  return [a, b].map((score) => WARDS.map(() => Array<number>(12).fill(score)));
}

describe("market rent", () => {
  test("adding disconnected flats cannot ease a shortage until utilities are connected", () => {
    const pressure = (built: number, connected: number) => {
      const { world, ward } = neighbourhood(100);
      ward.market = built;
      ward.servicedMarket = connected;
      const before = ward.rent;
      migrate(world, offers(80, 80), routes(world));
      return ward.rent - before;
    };
    const shortage = pressure(100, 100);
    expect(shortage).toBeGreaterThan(0);
    expect(pressure(180, 100)).toBe(shortage);
    expect(pressure(180, 110)).toBe(0);
    expect(pressure(180, 180)).toBeLessThan(0);
    expect(pressure(180, 0)).toBe(0);
  });

  test("a route to a working destination lets an isolated ward compete for tenants", () => {
    const { world, city, ward } = neighbourhood(100);
    const before = ward.rent;
    ward.accessible = false;
    required(city.wards[1]).accessible = true;
    const bus = required(city.assets.find((a) => a.kind === "bus" && a.ward === ward.id));
    migrate(world, offers(80, 80), routes(world));
    expect(ward.rent).toBe(before);
    bus.slots = 20;
    migrate(world, offers(80, 80), routes(world));
    expect(ward.rent).toBeLessThan(before);
    expect(bus.used).toBe(0);
  });
});

describe("relocation decisions", () => {
  test("an unemployed adult does not switch between identical cities just to seek work", () => {
    const { world, city } = neighbourhood(1);
    required(required(city.households[0]).members[0]).job = -1;
    migrate(world, offers(75, 75), routes(world));
    expect(city.households).toHaveLength(1);
  });

  test("a missed pay cheque and the resulting rent stress do not count as two independent shocks", () => {
    const { world, city } = neighbourhood(1);
    const h = required(city.households[0]);
    required(h.members[0]).job = -1;
    h.stress = true;
    migrate(world, offers(80, 80), routes(world));
    expect(city.households).toHaveLength(1);
    expect(city.ledger.outgoing).toBe(0);
  });
  test("a second earner can keep a household in place when one member loses work", () => {
    const { world, city } = neighbourhood(2);
    const h = required(city.households[0]);
    const second = required(city.households[1]);
    h.members.push(...second.members);
    city.households = [h];
    required(h.members[0]).job = -1;
    migrate(world, offers(70, 74), routes(world));
    expect(city.households).toHaveLength(1);
    required(h.members[1]).job = -1;
    migrate(world, offers(70, 74), routes(world));
    expect(city.ledger.outgoing).toBe(2);
  });

  test("a recent relocation discourages marginal gains while preserving urgent moves", () => {
    const { world, city } = neighbourhood(3);
    world.year = 2;
    required(city.households[0]).tenure = world.year;
    const recentId = required(city.households[1]).id;
    const restored = restore(checkpoint(world));
    const from = required(restored.cities[0]);
    // Annual dispatch and employment restore transient state after a checkpoint.
    for (const [index, h] of from.households.entries()) {
      h.serviced = index !== 2;
      required(h.members[0]).job = from.id;
    }
    // Hold the available improvement constant after paying for distance.
    const { movingCost } = connection(from.location, required(restored.cities[1]).location);
    migrate(restored, offers(60, 75 + movingCost), routes(restored));
    expect(from.households.map((h) => h.id)).toEqual([recentId]);
    expect(from.ledger.outgoing).toBe(2);
  });

  test("a compelling opportunity can move every household even after a recent move", () => {
    const { world, city } = neighbourhood(100);
    world.year = 2;
    migrate(world, offers(55, 95), routes(world));
    expect(city.households).toHaveLength(0);
    expect(required(world.cities[1]).ledger.incoming).toBe(100);
    expect(world.pool).toBe(0);
  });
});
