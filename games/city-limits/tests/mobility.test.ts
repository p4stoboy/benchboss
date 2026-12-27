import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { asset } from "../src/infrastructure";
import { resident } from "../src/migration";
import { type City, required } from "../src/model";
import { createWorld } from "../src/resolve";
import { forecast, serve } from "../src/services";
import { book, journey, qualifies, routes } from "../src/transport";
import { demand, work } from "../src/work";

function fixture() {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "mobility");
  world.year = 1;
  const city = required(world.cities[0]);
  const partner = required(world.cities[1]);
  const household = required(city.households[0]);
  city.assets = [];
  city.households = [household];
  household.ward = 0;
  household.members = [];
  partner.assets = [];
  partner.households = [];
  function person(age: number) {
    const p = resident(world, age);
    household.members.push(p);
    return p;
  }
  function add(kind: string, ward: number, to = -1, host: City = city) {
    const a = asset(`a${host.assets.length}`, kind, ward, to);
    a.slots = a.potential = a.capacity;
    host.assets.push(a);
    return a;
  }
  return { world, city, partner, person, add };
}

describe("Primary travel", () => {
  it("counts local childcare, school, carer healthcare and elder care without vehicle seats", () => {
    const { world, person, add } = fixture();
    const carer = person(38);
    carer.absent = true;
    const people = [person(5), person(6), person(17), carer, person(65), person(81)];
    add("childcare", 0);
    add("school", 0);
    add("clinic", 0);
    add("elder_care", 0);
    serve(world, routes(world));
    expect(people.every((p) => p.mobile)).toBeTrue();
  });

  it("records library education and recreation separately from projected demand", () => {
    const { world, city, person, add } = fixture();
    const child = person(10);
    const library = add("library", 0);
    const network = routes(world);
    serve(world, network);
    expect(child.educated && child.culture).toBeTrue();
    expect(library.used).toBe(2);
    forecast(city, network, [{ pupils: 1, seniors: 0, oldest: 0 }]);
    expect(library.used).toBe(2);
  });

  it("keeps unmet primary demand visible even after recreation, treatment and training", () => {
    const { world, city, person, add } = fixture();
    const adult = person(30);
    const people = [person(4), person(10), adult, person(67)];
    city.active = [{ id: "job_fair", ward: "Centre" }];
    add("park", 0);
    add("clinic", 0);
    serve(world, routes(world));
    expect(adult.trained).toBeTrue();
    expect(people.every((p) => p.culture && p.treated && !p.mobile)).toBeTrue();
  });

  it("rewards a direct link over two slow legs without denying wages to the slower commuter", () => {
    for (const route of ["local", "direct", "indirect", "disconnected"]) {
      const { world, person, add } = fixture();
      const employee = person(30);
      add("factory", route === "local" ? 0 : 2);
      add("clinic", 0);
      if (route === "direct") add("cycleway", 0, 2);
      if (route === "indirect") {
        add("bus", 0, 1);
        add("bus", 1, 2);
      }
      const network = routes(world);
      demand(world);
      work(world, network);
      serve(world, network);
      expect(employee.treated).toBeTrue();
      expect(employee.wage > 0).toBe(route !== "disconnected");
      expect(employee.mobile).toBe(route === "local" || route === "direct");
    }
  });

  it("counts fewer reliable school journeys on crowded routes and none on badly worn ones", () => {
    for (const mode of ["crowded", "worn", "spare"]) {
      const { world, person, add } = fixture();
      const pupils = Array.from({ length: 30 }, () => person(10));
      add("school", 1);
      const line = add("bus", 0, 1);
      if (mode === "worn") line.condition = 30;
      if (mode === "crowded") line.slots = pupils.length;
      serve(world, routes(world));
      expect(pupils.every((p) => p.educated)).toBeTrue();
      expect(line.used).toBe(pupils.length);
      const timely = pupils.filter((p) => p.mobile).length;
      if (mode === "crowded") {
        expect(timely).toBeGreaterThan(0);
        expect(timely).toBeLessThan(pupils.length);
      } else expect(timely).toBe(mode === "worn" ? 0 : pupils.length);
    }
  });

  it("admits both bus feeders for a rail trip but checks both terminals for reliable access", () => {
    const { world, city, partner, add } = fixture();
    for (const host of world.cities) {
      const station = add("station", 1, -1, host);
      const rail = add("rail_pact", 1, -1, host);
      rail.station = station.id;
      rail.partner = host === city ? partner.id : city.id;
      if (host === partner) station.condition = 30;
    }
    add("bus", 0, 1);
    add("bus", 1, 2, partner);
    const network = routes(world);
    expect(book(required(journey(network, city.id, 0, partner.id, 2)))).toBeTrue();
    for (const [from, to] of [
      [city, partner],
      [partner, city],
    ] as const) {
      const trip = required(journey(network, from.id, 1, to.id, 1));
      expect(book(trip)).toBeTrue();
      expect(qualifies(trip)).toBeFalse();
    }
  });
});
