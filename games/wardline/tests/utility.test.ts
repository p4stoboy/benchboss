import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { asset, dispatch } from "../src/infrastructure";
import { type City, required } from "../src/model";
import { createWorld } from "../src/resolve";

// Dispatch starts after staffing. Give each site its operating capacity directly
// so changes to crew requirements cannot mask a water or electricity failure.
function setup() {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "utilities");
  world.year = 1;
  const local = required(world.cities[0]);
  const neighbour = required(world.cities[1]);
  const residents = local.households;
  for (const c of world.cities) {
    c.households = [];
    c.assets = [];
    for (const w of c.wards) {
      w.market = 0;
      w.supported = 0;
    }
  }
  function add(c: City, kind: string, capacity: number, ward = 0) {
    const a = asset(`a${c.assets.length}`, kind, ward);
    a.potential = capacity;
    c.assets.push(a);
    return a;
  }
  function connect(c: City, units: number, ward = 0, kind = "flats") {
    const w = required(c.wards[ward]);
    w.market = units;
    add(c, kind, units, ward);
    add(c, "substation", units, ward);
    add(c, "waterworks", units, ward);
    add(c, "sewers", units, ward);
    return w;
  }
  return { world, local, neighbour, residents, add, connect };
}

describe("Utility priority at the point of admission", () => {
  it("keeps drinking water for residents without electricity or sewerage ahead of serviced vacancies elsewhere", () => {
    const { world, local, neighbour, residents, add, connect } = setup();
    for (const h of residents) {
      h.home = "market";
      h.ward = 0;
    }
    local.households = residents;
    required(local.wards[0]).market = residents.length;
    add(local, "waterworks", residents.length);
    add(local, "gas_plant", residents.length);
    const vacant = connect(neighbour, 5000);
    add(neighbour, "gas_plant", 10000);
    dispatch(world);
    expect(residents.every((h) => h.water && !h.serviced)).toBeTrue();
    expect(local.ledger.water).toBe(residents.length);
    expect(vacant.servicedMarket).toBeGreaterThan(0);
    expect(vacant.servicedMarket).toBeLessThan(vacant.market);
    expect(neighbour.ledger.water).toBe(vacant.servicedMarket);
    const initial = neighbour.ledger.water;
    local.emergency = [{ id: "water_delivery", ward: "Centre" }];
    dispatch(world);
    expect(local.ledger.water).toBe(residents.length);
    expect(neighbour.ledger.water).toBeGreaterThan(initial);
  });

  it("shares a drinking-water shortage among occupied households regardless of speculative construction", () => {
    const { world, local, neighbour, connect, add, residents } = setup();
    for (const city of world.cities) {
      const population = city === local ? 1500 : 3000;
      city.households = Array.from({ length: population }, (_, index) => ({
        ...required(residents[0]),
        id: world.nextId++,
        ward: 0,
        home: "market",
      }));
      connect(city, city === local ? 6000 : population);
      add(city, "gas_plant", 10000);
    }
    dispatch(world);
    expect(local.ledger.water).toBeGreaterThan(0);
    expect(local.ledger.water).toBeLessThan(local.households.length);
    expect(Math.abs(2 * local.ledger.water - neighbour.ledger.water)).toBeLessThanOrEqual(1);
    for (const c of world.cities) {
      expect(c.ledger.water).toBe(c.households.filter((h) => h.water).length);
      expect(c.ledger.water).toBe(required(c.wards[0]).servicedMarket);
    }
  });

  it("cannot claim water for vacant units without usable power or sanitation", () => {
    for (const missing of ["substation", "sewers", "gas_plant"]) {
      const { world, local, neighbour, connect, add } = setup();
      const usable = connect(local, 1800);
      add(local, "gas_plant", 5000);
      const unavailable = connect(neighbour, 4000);
      add(neighbour, "gas_plant", 8000);
      neighbour.assets = neighbour.assets.filter((a) => a.kind !== missing);
      neighbour.emergency = [{ id: "water_delivery", ward: "Centre" }];
      dispatch(world);
      expect(unavailable.servicedMarket).toBe(0);
      expect(neighbour.ledger.water).toBe(0);
      expect(usable.servicedMarket).toBe(usable.market);
    }
  });

  it("does not run a plant or trade a block to serve empty homes", () => {
    const { world, local, neighbour, connect, add, residents } = setup();
    const w = connect(local, 200);
    const plant = add(local, "gas_plant", 70);
    const exporter = add(neighbour, "gas_plant", 400);
    add(neighbour, "substation", 200);
    local.active = [{ id: "power_order" }];
    neighbour.active = [{ id: "power_offer" }];
    dispatch(world);
    expect(local.ledger.imports).toBe(0);
    expect(exporter.used).toBe(0);
    expect(plant.used).toBe(local.ledger.power);
    expect(plant.used).toBe(local.ledger.demand);
    expect(w.servicedMarket).toBeGreaterThan(0);
    expect(w.servicedMarket).toBe(plant.potential - plant.used);
    const used = plant.used;
    const tenant = required(residents[0]);
    tenant.ward = 0;
    tenant.home = "market";
    local.households = [tenant];
    dispatch(world);
    expect(tenant.serviced).toBeTrue();
    expect(plant.used).toBe(used + 1);
    expect(w.servicedMarket).toBe(plant.potential - used);
  });

  it("reserves only whole tower connections and keeps spare backup power in its ward", () => {
    const { world, local, connect, add } = setup();
    const tower = connect(local, 100, 0, "tower");
    const other = connect(local, 100, 1, "tower");
    const plant = add(local, "gas_plant", 41);
    dispatch(world);
    expect(plant.potential - plant.used).toBe(1);
    expect(tower.servicedMarket + other.servicedMarket).toBe(0);
    local.emergency = [{ id: "backup_power", ward: "Centre" }];
    plant.potential = 20;
    dispatch(world);
    expect(tower.servicedMarket).toBeGreaterThan(0);
    expect(other.servicedMarket).toBe(0);
    expect(local.ledger.demand).toBe(40);
    expect(local.ledger.water).toBe(tower.servicedMarket);
  });

  it("cannot promise generation already sold to an occupied area", () => {
    const { world, local, neighbour, connect, add, residents } = setup();
    const w = connect(local, 100);
    const plant = add(local, "gas_plant", 80);
    connect(neighbour, 100);
    neighbour.households = residents.slice(0, 100);
    for (const h of neighbour.households) {
      h.home = "market";
      h.ward = 0;
    }
    dispatch(world);
    const before = w.servicedMarket;
    local.active = [{ id: "power_offer" }];
    neighbour.active = [{ id: "power_order" }];
    dispatch(world);
    expect(neighbour.ledger.imports).toBeGreaterThan(0);
    expect(w.servicedMarket).toBeLessThan(before);
    expect(w.servicedMarket + plant.used).toBe(plant.potential);
    expect(plant.used).toBe(local.ledger.power + neighbour.ledger.power);
  });
});
