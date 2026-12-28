import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { fund as allocate, ledger } from "../src/finance";
import { asset, bill, dispatch, exposure, staff } from "../src/infrastructure";
import { CREDIT, type World, required } from "../src/model";
import { quote } from "../src/plans";
import { createWorld, resolve } from "../src/resolve";
import { book, copyRoutes, corridor, journey, reach, routes } from "../src/transport";

function opening() {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "works");
  world.year = 1;
  return { world, a: required(world.cities[0]), b: required(world.cities[1]) };
}

function fund(world: World) {
  for (const c of world.cities) for (const a of c.assets) a.allocated = bill(a, c.pay);
}

describe("Infrastructure operation", () => {
  it("supplies the initial peak while charging shared crews and every wage exactly once", () => {
    const { world, a } = opening();
    fund(world);
    staff(world);
    for (const site of a.assets) site.orders = site.potential;
    dispatch(world);
    const employees = a.households.flatMap((h) => h.members).filter((p) => p.job >= 0);
    const paid = a.assets.reduce((sum, s) => sum + s.spent, 0);
    expect(employees.length).toBe(a.assets.reduce((sum, s) => sum + s.hires, 0));
    expect(paid).toBe(a.assets.reduce((sum, s) => sum + s.allocated, 0));
    expect(paid).toBeGreaterThan(employees.reduce((sum, p) => sum + p.wage, 0));
    expect(a.households.every((h) => h.serviced && h.water)).toBe(true);
    expect(a.ledger.power).toBe(a.ledger.demand);
    expect(a.assets.filter((s) => s.kind === "gas_plant").reduce((n, s) => n + s.used, 0)).toBe(
      a.ledger.power,
    );
    for (const w of a.wards)
      expect(w.servicedMarket + w.servicedPublic).toEqual(w.market + w.supported);
  });

  it("requires funding and labour for parks, cycleways and solar generation", () => {
    for (const kind of ["park", "cycleway", "solar"]) {
      const { world, a } = opening();
      const item = asset("extension", kind, 0, kind === "cycleway" ? 1 : -1);
      a.assets = [item];
      staff(world);
      expect(item.potential).toBe(0);
      exposure(world);
      expect(item.condition).toBeLessThan(100);
      fund(world);
      staff(world);
      expect(item.spent).toBeGreaterThan(0);
      expect(item.hires).toBeGreaterThan(0);
      expect(item.potential).toBeGreaterThan(0);
      expect(item.potential).toBeLessThan(item.capacity);
    }
  });

  it("funds part-year work, carries physical damage and cannot reopen a closed facility with payroll", () => {
    const { world, a } = opening();
    const clinic = asset("health", "clinic", 0);
    a.assets = [clinic, asset("solar", "solar", 0)];
    fund(world);
    clinic.allocated = Math.floor(bill(clinic, a.pay) * 0.604);
    staff(world);
    dispatch(world);
    const before = clinic.slots;
    expect(before).toBeGreaterThan(0);
    expect(before).toBeLessThan(clinic.capacity);
    expect(clinic.spent).toBe(clinic.allocated);
    const wages = a.households
      .flatMap((h) => h.members)
      .filter((p) => p.job === a.id)
      .map((p) => p.wage);
    expect(Math.min(...wages)).toBeLessThan(Math.max(...wages));
    exposure(world);
    expect(clinic.condition).toBeLessThan(100);
    fund(world);
    staff(world);
    dispatch(world);
    expect(clinic.slots).toBeGreaterThan(before);
    expect(clinic.slots).toBeLessThan(clinic.capacity);
    clinic.condition = 0;
    staff(world);
    dispatch(world);
    expect([clinic.slots, clinic.spent, clinic.hires]).toEqual([0, 0, 0]);
  });

  it("keeps tenants in unpowered housing but retains the longest leases after demolition", () => {
    const { world, a } = opening();
    const households = a.households.filter((h) => h.ward === 0 && h.home === "market");
    const longest = required(households.at(-1));
    longest.tenure = 20;
    const homes = asset("remaining", "flats", 0);
    homes.capacity = 1;
    a.assets = [homes];
    staff(world);
    dispatch(world);
    expect(households.filter((h) => h.home !== "none")).toEqual([longest]);
    expect(longest.serviced).toBe(false);
    expect(a.households.filter((h) => h.home === "none").length).toBe(a.households.length - 1);
  });

  it("can reconnect empty wards with contracted providers without inventing people or jobs", () => {
    const { world, a } = opening();
    a.households = [];
    const pool = world.pool;
    fund(world);
    staff(world);
    dispatch(world);
    expect(a.wards.every((w) => w.servicedMarket > 0)).toBe(true);
    expect(a.assets.some((s) => s.kind === "clinic" && s.slots > 0 && s.spent > 0)).toBe(true);
    expect(a.assets.every((s) => s.hires === 0)).toBe(true);
    expect(world.pool).toBe(pool);
    expect(a.households).toHaveLength(0);
  });

  it("trades only deliverable energy, records the same transfer on both sides and limits homes by all services", () => {
    const { world, a, b } = opening();
    const power = asset("gas", "gas_plant", 0);
    a.assets = [asset("line", "substation", 0), power];
    b.assets = ["substation", "flats", "waterworks", "sewers"].map((kind) => asset(kind, kind, 0));
    a.active = [{ id: "power_offer" }];
    b.active = [{ id: "power_order" }];
    fund(world);
    staff(world);
    dispatch(world);
    expect(a.ledger.exports).toBeGreaterThan(0);
    expect(a.ledger.exports).toBe(b.ledger.imports);
    expect(b.ledger.imports % CREDIT).toBe(0);
    expect(a.ledger.power + b.ledger.power).toBe(power.used);
    const households = b.households.filter((h) => h.home === "market");
    const served = households.filter((h) => h.serviced).length;
    expect(served).toBeGreaterThan(0);
    expect(served).toBeLessThan(households.length);
    expect(households.every((h) => h.water)).toBe(true);
    expect(required(b.wards[0]).servicedMarket).toBe(served);
  });

  it("never reports negative generation when an imported unit is stranded at a tower", () => {
    const { world, a, b } = opening();
    a.assets = [asset("grid", "substation", 0), asset("solar", "solar", 0)];
    a.active = [{ id: "power_offer" }];
    b.active = [{ id: "power_order" }];
    const clinic = asset("clinic", "clinic", 0);
    clinic.capacity = 10;
    const gas = asset("broken", "gas_plant", 0);
    gas.condition = 0;
    b.assets = [asset("grid", "substation", 0), gas, clinic, asset("homes", "tower", 0)];
    fund(world);
    staff(world);
    dispatch(world);
    expect(b.ledger.imports).toBeGreaterThan(0);
    expect(b.ledger.power).toBeLessThan(required(a.assets[1]).used);
    expect(gas.used).toBe(0);
  });

  it("does not split the last unit between two-power apartments", () => {
    const { world, a } = opening();
    const generation = asset("small", "solar", 0);
    generation.capacity = 1;
    a.assets = [generation, asset("tower", "tower", 0), asset("grid", "substation", 0)];
    fund(world);
    staff(world);
    dispatch(world);
    expect(a.ledger.demand).toBeGreaterThan(0);
    expect(a.ledger.power).toBe(0);
    expect(generation.used).toBe(0);
  });

  it("rations the shared basin once and leaves deliveries outside regional production", () => {
    const { world, a, b } = opening();
    for (const c of world.cities) {
      c.assets = c.wards.flatMap((w) =>
        ["solar", "substation", "flats", "waterworks", "sewers"].map((kind) => {
          const site = asset(`${kind}-${w.id}`, kind, w.id);
          site.capacity = kind === "solar" ? 600 : 400;
          return site;
        }),
      );
    }
    fund(world);
    staff(world);
    dispatch(world);
    const regional = a.ledger.water + b.ledger.water;
    expect(a.ledger.water).toBe(b.ledger.water);
    expect(regional).toBeLessThan(
      world.cities.flatMap((c) => c.wards).reduce((n, w) => n + w.market, 0),
    );
    a.emergency = [{ id: "water_delivery", ward: "Works" }];
    dispatch(world);
    expect(a.ledger.water + b.ledger.water).toBeGreaterThan(regional);
    // A delivery replaces drinking water drawn locally. Both cities can
    // now reserve part of that released basin supply for new arrivals.
    expect(b.ledger.water).toBeGreaterThan(regional / 2);
    expect(a.ledger.water).toBe(b.ledger.water);
  });

  it("charges pollution for production, gives neighbours exposure and reduces emissions after retrofit", () => {
    const { world, a, b } = opening();
    const factory = asset("works", "factory", 0);
    factory.filled = factory.capacity;
    a.assets = [factory];
    b.assets = [];
    exposure(world);
    const air = a.wards.map((w) => w.air);
    expect(required(air[1])).toBeGreaterThan(required(air[2]));
    expect(required(b.wards[0]).air).toBeGreaterThan(0);
    factory.retrofit = true;
    exposure(world);
    expect(required(a.wards[0]).air).toBeLessThan(required(air[0]));
    factory.filled = 0;
    exposure(world);
    expect(a.wards.every((w) => w.air === 0)).toBe(true);
  });
});

describe("Transport schedules", () => {
  it("grows with return trips up to full capacity and sheds idle shifts the following year", () => {
    for (const kind of ["bus", "metro"]) {
      const { world, a } = opening();
      const line = asset("line", kind, 0, 1);
      a.assets = [line, asset("solar", "solar", 0)];
      a.pay = 110;
      const full = line.capacity;
      const year = () => {
        a.ledger = ledger(a.cash, world.cities.length);
        allocate(a, ++world.year, 0);
        staff(world);
        dispatch(world);
        expect(line.used).toBe(0);
        expect(line.spent).toBe(line.allocated);
        expect(line.slots).toBe(line.reverseSlots);
        expect(line.capacity).toBe(full);
        expect(line.wear).toBe(0);
        return { cost: line.spent, crew: line.hires, seats: line.slots, power: line.power };
      };
      const openingRun = year();
      expect(openingRun.crew).toBe(1);
      expect(openingRun.seats).toBeGreaterThan(0);
      expect(openingRun.seats).toBeLessThan(full);
      let run = openingRun;
      for (let i = 0; i < line.crew; i++) {
        const inbound = required(journey(routes(world), 0, 1, 0, 0));
        for (let n = 0; n < run.seats; n++) book(inbound);
        expect(line.used).toBe(run.seats);
        expect(book(inbound)).toBeFalse();
        const next = year();
        if (run.seats === full) {
          expect(next).toEqual(run);
          break;
        }
        expect(next.seats).toBeGreaterThan(run.seats);
        expect(next.seats).toBeLessThanOrEqual(full);
        expect(next.cost).toBeGreaterThan(run.cost);
        expect(next.crew).toBeGreaterThan(run.crew);
        expect(next.power).toBeGreaterThan(run.power);
        run = next;
      }
      expect(run.seats).toBe(full);
      expect(run.crew).toBe(line.crew);
      // A quiet line still pays for the whole structure's maintenance.
      expect(openingRun.cost * run.crew).toBeGreaterThan(run.cost);
      const forecast = required(journey(copyRoutes(routes(world)), 0, 0, 0, 1));
      for (let n = 0; n < full; n++) book(forecast);
      expect(line.used).toBe(0);
      expect(year()).toEqual(openingRun);
    }
  });

  it("keeps starter and private lines at full frequency and quotes the smaller public handback", () => {
    const { world, a } = opening();
    const starter = required(a.assets.find((item) => item.kind === "bus"));
    const line = asset("line", "bus", 0, 1);
    line.privateUntil = world.year;
    line.balance = 2 * CREDIT;
    a.assets.push(line);
    fund(world);
    staff(world);
    expect(starter.potential).toBe(starter.capacity);
    expect(line.potential).toBe(line.capacity);
    expect(line.hires).toBe(line.crew);
    expect(line.spent).toBe(0);

    world.year = 5;
    line.privateUntil = world.year;
    const caretaker = { kind: "caretaker" } as const;
    const estimate = () => {
      const q = quote(world, a, caretaker);
      if (!q.ok) throw Error(q.reason);
      return q.upkeep;
    };
    line.used = line.capacity;
    const busy = estimate();
    line.used = 0;
    const quiet = estimate();
    expect(quiet).toBeLessThan(busy);
    const first = required(resolve(world, [caretaker, caretaker])[0]);
    expect(first.ledger.upkeep).toBe(quiet);
    expect(first.ledger.operating).toBe(quiet);
  });
});

describe("Transport bookings", () => {
  it("refuses a stale itinerary without consuming its first leg and keeps forecast trips independent", () => {
    const { world, a } = opening();
    const first = asset("feed", "bus", 0, 1);
    const last = asset("end", "metro", 1, 2);
    first.slots = 1;
    first.reverseSlots = 1;
    last.slots = 1;
    a.assets = [first, last];
    const graph = routes(world);
    const copy = copyRoutes(graph);
    const through = required(journey(graph, 0, 0, 0, 2));
    expect(book(required(journey(copy, 0, 0, 0, 2)))).toBe(true);
    expect(journey(copy, 0, 0, 0, 1)).toBeUndefined();
    expect(first.used).toBe(0);
    expect(book(required(journey(graph, 0, 1, 0, 2)))).toBe(true);
    expect(book(through)).toBe(false);
    expect(book(required(journey(graph, 0, 0, 0, 1)))).toBe(true);
    expect(journey(graph, 0, 0, 0, 1)).toBeUndefined();
    expect(journey(graph, 0, 1, 0, 0)).toBeDefined();
    expect(corridor(graph, 0, 0, 1)).toBe(true);
    expect(reach(graph, 0, 0, 0, 2)).toBe(true);
  });

  it("shares departure capacity between simultaneous rail pacts and requires powered endpoints", () => {
    const world = createWorld([mkSeatId(0), mkSeatId(1), mkSeatId(2)], "rail");
    for (const c of world.cities) {
      const station = asset("terminal", "station", 0);
      station.slots = 1;
      c.assets = [station];
      for (const partner of c.id === 0 ? [1, 2] : [0]) {
        const line = asset(`to-${partner}`, "rail_pact", 0);
        line.station = station.id;
        line.partner = partner;
        line.slots = 100;
        c.assets.push(line);
      }
    }
    const graph = routes(world);
    expect(journey(graph, 1, 0, 2, 0)).toBeUndefined();
    const terminals = () => world.cities.map((c) => required(c.assets[0]).used);
    const stale = required(journey(graph, 0, 0, 1, 0));
    expect(book(required(journey(graph, 0, 0, 2, 0)))).toBe(true);
    expect(journey(graph, 0, 0, 1, 0)).toBeUndefined();
    expect(book(stale)).toBeFalse();
    expect(terminals()).toEqual([1, 0, 1]);
    expect(book(required(journey(graph, 1, 0, 0, 0)))).toBeTrue();
    expect(terminals()).toEqual([2, 1, 1]);
    required(world.cities[0]?.assets[0]).slots = 0;
    expect(journey(routes(world), 1, 0, 0, 0)).toBeUndefined();
  });

  it("pays private fares to the operator and schedules handback on underfunding", () => {
    const { world, a } = opening();
    const route = asset("bus", "bus", 0, 1);
    route.privateUntil = world.year + 4;
    route.balance = route.upkeep;
    a.assets = [route, asset("electric", "solar", 0)];
    fund(world);
    staff(world);
    dispatch(world);
    expect(route.privateUntil).toBe(world.year);
    expect(route.spent).toBe(0);
    expect(a.ledger.levies).toBeGreaterThan(0);
    expect(route.balance).toBeGreaterThanOrEqual(0);
    const cash = route.balance;
    const trip = required(journey(routes(world), 0, 0, 0, 1));
    expect(book(trip)).toBe(true);
    expect(route.balance).toBe(cash + trip.fare);
  });
});
