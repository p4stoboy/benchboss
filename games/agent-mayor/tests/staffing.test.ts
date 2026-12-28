import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { checkpoint, restore } from "../src/checkpoint";
import { closeAccounts, fund, ledger } from "../src/finance";
import { asset, bill, dispatch, staff } from "../src/infrastructure";
import { migrate } from "../src/migration";
import { type City, type World, required } from "../src/model";
import { createWorld } from "../src/resolve";
import { routes } from "../src/transport";
import { demand, work } from "../src/work";

function opening() {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "staffing");
  const city = required(world.cities[0]);
  city.pay = 110;
  return { world, city };
}

function site(city: City, kind: string, ward = 1) {
  return required(city.assets.find((a) => a.kind === kind && a.ward === ward && !a.site));
}

function workers(city: City, ward = 1) {
  return city.households
    .filter((h) => h.ward === ward)
    .flatMap((h) => h.members)
    .filter((p) => p.age >= 18 && p.age < 65);
}

function noSkills(city: City, ward = 1) {
  for (const p of workers(city, ward)) p.skill = 0;
}

function run(world: World) {
  world.year++;
  for (const c of world.cities) {
    c.ledger = ledger(c.cash, world.cities.length);
    fund(c, world.year, 0);
  }
  staff(world);
}

describe("Staffing continuity", () => {
  it("keeps emergency cover when the only skilled resident is on care duty", () => {
    const snapshot = (absent: boolean) => {
      const { world, city } = opening();
      noSkills(city);
      if (absent) Object.assign(required(workers(city)[0]), { skill: 1, absent: true });
      run(world);
      dispatch(world);
      const primary = site(city, "waterworks");
      expect(primary.hires).toBe(0);
      expect(city.ledger.staffing.find((r) => r.asset === primary.id)?.reason).toBe(
        absent ? "care" : "no_skills",
      );
      expect(primary.spent).toBe(primary.allocated);
      const connected = required(city.wards[1]).servicedMarket;
      expect(connected).toBeGreaterThan(0);
      const care = site(city, "clinic");
      expect(care.slots).toBeGreaterThan(0);
      expect(site(city, "childcare").slots).toBeGreaterThan(0);
      expect(site(city, "elder_care").slots).toBeGreaterThan(0);
      return [connected, care.slots, primary.spent];
    };
    expect(snapshot(true)).toEqual(snapshot(false));
  });

  it("distinguishes an uncompetitive offer from losing the last applicant to an earlier crew", () => {
    const { world, city } = opening();
    noSkills(city);
    const water = site(city, "waterworks");
    const clinic = site(city, "clinic");
    city.pay = 90;
    for (const applicant of workers(city)) {
      applicant.skill = 1;
      run(world);
      if (!water.hires) break;
      applicant.skill = 0;
    }
    expect(city.ledger.staffing.find((g) => g.asset === water.id)).toMatchObject({
      eligible: 0,
      hired: 0,
      missed: 1,
      reason: "pay",
    });
    expect(water.slots).toBe(water.capacity);
    city.pay = 110;
    run(world);
    expect(water.hires).toBe(1);
    expect(city.ledger.staffing.some((g) => g.asset === water.id)).toBeFalse();
    expect(city.ledger.staffing.find((g) => g.asset === clinic.id)).toMatchObject({
      hiringWard: "Works",
      eligible: 0,
      missed: 1,
      reason: "assigned",
    });
    expect(clinic.slots).toBe(clinic.capacity);
  });

  it("charges one shared bill for linked services and leaves commercial operators on local payroll", () => {
    const { world, city } = opening();
    for (const ward of city.wards) noSkills(city, ward.id);
    const road = asset("lane", "road", 1);
    const park = asset("garden", "park", 1);
    const school = asset("new-school", "school", 1);
    const library = asset("new-library", "library", 1);
    const bus = asset("private-line", "bus", 1, 2);
    bus.privateUntil = 5;
    bus.balance = bus.upkeep * 2;
    const commercial = [
      bus,
      ...["arts_hall", "arena", "research_park", "freight_yard"].map((kind) =>
        asset(kind, kind, 1),
      ),
    ];
    city.assets.push(road, park, school, library, ...commercial);
    run(world);
    const starters = city.assets.filter((a) => a.group === a.id);
    expect(
      starters.every((a) => a.allocated === bill(a, city.pay) && a.hires === 0 && a.slots > 0),
    ).toBeTrue();
    expect(road.slots).toBe(road.capacity);
    expect(park.slots).toBeLessThan(park.capacity);
    expect(park.slots).toBeGreaterThan(0);
    for (const a of [school, library, site(city, "fire_station"), site(city, "police_station")]) {
      expect(a.potential).toBeGreaterThan(0);
      expect(a.potential).toBeLessThan(a.capacity);
    }
    const fire = site(city, "fire_station");
    const police = site(city, "police_station");
    const shared = city.ledger.staffing.filter((r) => r.asset === fire.id || r.asset === police.id);
    expect(shared).toHaveLength(1);
    expect(shared[0]?.lost).toEqual({
      fire_station: fire.capacity - fire.slots,
      police_station: police.capacity - police.slots,
    });
    expect(police.spent).toBe(0);
    expect(library.secondary).toBeGreaterThan(0);
    for (const a of commercial) {
      expect(a.allocated).toBeGreaterThan(0);
      expect(a.slots).toBe(0);
      expect(city.ledger.staffing.find((r) => r.asset === a.id)?.contractorCost).toBe(0);
    }
  });

  it("replaces contractor hours with real wages for every returning local worker", () => {
    const { world, city } = opening();
    const school = asset("expansion", "school", 1);
    city.assets = [school];
    noSkills(city);
    const pool = workers(city);
    run(world);
    const payroll = city.ledger.contractorCost;
    expect(payroll).toBeGreaterThan(0);
    for (let i = 0; i < school.crew; i++) {
      const prior = school.potential;
      const fee = city.ledger.contractorCost;
      required(pool[i]).skill = 1;
      run(world);
      expect(school.hires).toBe(i + 1);
      expect(school.potential).toBeGreaterThan(prior);
      expect(city.ledger.contractorCost).toBeLessThan(fee);
      expect(city.ledger.contractorCost + pool.reduce((n, p) => n + p.wage, 0)).toBe(payroll);
      expect(school.spent).toBe(school.allocated);
    }
    expect(school.potential).toBe(school.capacity);
    expect(city.ledger.contractorCost).toBe(0);
    expect(city.ledger.staffing).toBeEmpty();
  });

  it("cannot spend unfunded wages, bypass cuts or reset coverage by reopening", () => {
    const { world, city } = opening();
    noSkills(city);
    const grid = site(city, "business_grid");
    const factory = site(city, "factory");
    const homes = site(city, "public_homes");
    city.cash = 0;
    run(world);
    expect([grid.spent, factory.slots, homes.slots, city.ledger.contractorCost]).toEqual([
      0, 0, 0, 0,
    ]);
    expect(city.ledger.staffing.find((x) => x.asset === grid.id)).toMatchObject({
      reason: "funding",
      missed: 0,
    });
    city.cash = Math.floor(city.ledger.upkeep / 4);
    run(world);
    expect(grid.spent).toBe(grid.allocated);
    expect(factory.slots).toBeGreaterThan(0);
    expect(factory.slots).toBeLessThan(factory.capacity / 2);
    expect(homes.slots).toBeLessThan(homes.capacity / 2);
    expect(city.assets.every((a) => a.spent <= a.allocated)).toBeTrue();
    city.cash = city.ledger.upkeep;
    grid.condition = 0;
    for (let i = 0; i < 5; i++) run(world);
    expect(factory.slots).toBe(0);
    expect(city.ledger.staffing.find((x) => x.asset === grid.id)).toMatchObject({
      reason: "closed",
      missed: 0,
      contractorCost: 0,
    });
    grid.condition = 100;
    for (const p of workers(city)) p.skill = 1;
    city.cash += bill(grid, city.pay);
    run(world);
    expect(grid.hires).toBeGreaterThan(0);
    expect(factory.slots).toBeGreaterThan(0);
    expect(factory.slots).toBeLessThan(factory.capacity);
  });

  it("eases a missed shift into fewer jobs, carries it over a checkpoint and recovers gradually", () => {
    const { world, city } = opening();
    const grid = site(city, "business_grid");
    const factory = site(city, "factory");
    const extra = asset("private-expansion", "factory", 1);
    city.assets.push(extra);
    noSkills(city);
    const values: number[] = [];
    for (let year = 0; year < 12; year++) {
      run(world);
      expect(grid.hires).toBe(0);
      expect(factory.potential).toBeGreaterThan(0);
      expect(extra.potential).toBe(extra.capacity);
      const row = required(city.ledger.staffing.find((x) => x.asset === grid.id));
      expect(row.reason).toBe("no_skills");
      expect(row.lost.factory).toBe(factory.capacity - factory.potential);
      values.push(factory.potential);
    }
    expect(required(values[0])).toBeLessThan(factory.capacity);
    expect(required(values[0])).toBeGreaterThan(required(values[1]));
    expect(required(values[1])).toBeGreaterThan(required(values[2]));
    expect(values.at(-1)).toBe(values.at(-2));
    const replay = restore(checkpoint(world));
    const recovered = required(replay.cities[0]);
    for (const p of workers(recovered)) p.skill = 1;
    run(replay);
    const next = site(recovered, "factory");
    expect(next.potential).toBeGreaterThan(required(values.at(-1)));
    expect(next.potential).toBeLessThan(next.capacity);
    expect(recovered.ledger.staffing.find((x) => x.asset === grid.id)?.reason).toBe("recovery");
    for (let i = 0; i < 5; i++) run(replay);
    expect(next.potential).toBe(next.capacity);
    expect(recovered.ledger.staffing.some((x) => x.asset === grid.id)).toBeFalse();
  });

  it("keeps occupied leases but withholds vacant units and respects physical loss", () => {
    const { world, city } = opening();
    noSkills(city);
    const tenants = city.households.filter((h) => h.ward === 1 && h.home === "public");
    const homes = site(city, "public_homes");
    for (const [i, h] of tenants.entries()) h.tenure = i + 1;
    for (let i = 0; i < 8; i++) run(world);
    expect(tenants.every((h) => h.home === "public")).toBeTrue();
    expect(required(city.wards[1]).supported).toBe(tenants.length);
    expect(homes.slots).toBe(tenants.length);
    const leaving = required(tenants.pop());
    city.households = city.households.filter((h) => h !== leaving);
    run(world);
    expect(required(city.wards[1]).supported).toBe(tenants.length);
    homes.condition = 50;
    run(world);
    const remaining = tenants.filter((h) => h.home === "public");
    expect(remaining.length).toBeLessThan(tenants.length);
    expect(remaining).toEqual(tenants.slice(-remaining.length));
    homes.condition = 0;
    run(world);
    expect(required(city.wards[1]).supported).toBe(0);
    expect(homes.spent).toBe(0);
  });

  it("does not re-let a protected home vacated after the opening count", () => {
    for (const home of ["public", "market"] as const) {
      const { world, city } = opening();
      noSkills(city);
      const ward = required(city.wards[1]);
      const occupants = city.households.filter((h) => h.ward === ward.id);
      const tower = asset("new-tower", "tower", ward.id);
      city.assets.push(tower);
      site(city, "flats").capacity = 0;
      tower.capacity = occupants.filter((h) => h.home === "market").length;
      for (let i = 0; i < 6; i++) run(world);
      dispatch(world);
      const waiting = required(occupants.find((h) => h.home === home));
      // Release one unit after staffing and put the household in the local queue.
      waiting.home = "none";
      waiting.tenure = 100;
      world.pool = 0;
      const qualities = world.cities.map((c) =>
        c.wards.map(() => Array(12).fill(c === city ? 100 : 0)),
      );
      migrate(world, qualities, routes(world));
      expect(waiting.home).toBe("none");
      expect(ward.protectedPublic).toBeGreaterThan(0);
      expect(ward.protectedMarket).toBeGreaterThan(0);
      expect(checkpoint(world).census[city.id]?.wards[ward.id]).toMatchObject({
        publicVacant: 0,
        marketVacant: 0,
      });
    }
  });

  it("does not give relief hires a resident wage, tax, fare or second municipal bill", () => {
    const { world, city } = opening();
    for (const ward of city.wards) noSkills(city, ward.id);
    run(world);
    const l = city.ledger;
    expect(city.assets.every((a) => a.hires === 0)).toBeTrue();
    expect(
      city.households.every((h) => h.members.every((p) => p.job < 0 && p.wage === 0)),
    ).toBeTrue();
    expect(l.contractorCost).toBeGreaterThan(0);
    expect(l.contractorCost).toBe(l.staffing.reduce((n, r) => n + r.contractorCost, 0));
    expect(l.staffing.every((r) => r.hired === 0 && r.eligible === 0)).toBeTrue();
    const openingCash = city.cash;
    closeAccounts(city, world.year);
    expect(l.operating).toBe(city.assets.reduce((n, a) => n + a.spent, 0));
    expect(l.operating).toBeLessThanOrEqual(l.upkeep);
    expect(l.contractorCost).toBeLessThan(l.operating);
    expect([l.incomeTax, l.jobs, l.commuters, l.localFares, l.railFares]).toEqual([0, 0, 0, 0, 0]);
    expect(city.cash).toBe(openingCash + l.recurring - l.operating);
  });

  it("restores Harbour freight as soon as its operator returns, even during grid recovery", () => {
    const { world, city } = opening();
    noSkills(city, 3);
    const freight = site(city, "freight_yard", 3);
    const factory = site(city, "factory", 3);
    for (let i = 0; i < 6; i++) run(world);
    expect(freight.potential).toBe(0);
    for (const p of workers(city, 3)) p.skill = 1;
    run(world);
    expect(freight.potential).toBe(freight.capacity);
    expect(factory.potential).toBeLessThan(factory.capacity);
  });

  it("still needs power, and a covered business grid cannot staff freight", () => {
    const { world, city } = opening();
    noSkills(city, 3);
    for (const a of city.assets) if (a.kind === "gas_plant") a.capacity = 0;
    run(world);
    const factory = site(city, "factory", 3);
    expect(factory.potential).toBeGreaterThan(0);
    expect(site(city, "freight_yard", 3).potential).toBe(0);
    demand(world);
    dispatch(world);
    expect(city.ledger.power).toBe(0);
    work(world, routes(world));
    expect([factory.slots, factory.posts, factory.filled]).toEqual([0, 0, 0]);
  });
});
