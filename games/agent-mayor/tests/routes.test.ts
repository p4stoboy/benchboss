import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { asset } from "../src/infrastructure";
import { resident } from "../src/migration";
import { type City, required } from "../src/model";
import { createWorld } from "../src/resolve";
import { serve } from "../src/services";
import { book, copyRoutes, journey, qualifies, routes, wouldQualify } from "../src/transport";

function network() {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "routes");
  const city = required(world.cities[0]);
  const partner = required(world.cities[1]);
  const household = required(city.households[0]);
  household.ward = 0;
  household.members = [];
  city.households = [household];
  partner.households = [];
  city.assets = [];
  partner.assets = [];
  function add(kind: string, ward: number, to = -1, owner: City = city) {
    const site = asset(`site-${owner.assets.length}`, kind, ward, to);
    site.slots = site.reverseSlots = site.capacity;
    owner.assets.push(site);
    return site;
  }
  return { world, city, partner, household, add };
}

describe("Routing before booking", () => {
  it("uses the timely metro before a free transfer, then falls back when the metro is full", () => {
    const { world, add } = network();
    const first = add("cycleway", 0, 1);
    const last = add("cycleway", 1, 2);
    const metro = add("metro", 0, 2);
    metro.slots = 1;
    const g = routes(world);
    const direct = required(journey(g, 0, 0, 0, 2));
    expect(book(direct)).toBeTrue();
    expect(qualifies(direct)).toBeTrue();
    expect(metro.used).toBe(1);
    expect(first.used + last.used).toBe(0);
    const fallback = required(journey(g, 0, 0, 0, 2));
    expect(fallback.fare).toBe(0);
    expect(book(fallback)).toBeTrue();
    expect(qualifies(fallback)).toBeFalse();
    expect(first.used).toBe(1);
    expect(last.used).toBe(1);
  });

  it("switches before crossing a reserve and uses all remaining seats in stable order", () => {
    const { world, city, add } = network();
    const a = add("bus", 0, 1);
    const b = add("bus", 0, 1);
    a.slots = b.slots = 20;
    city.assets.reverse();
    const g = routes(world);
    const choices: string[] = [];
    const reliability: boolean[] = [];
    for (let i = 0; i < a.slots + b.slots; i++) {
      const trip = required(journey(g, 0, 0, 0, 1));
      choices.push(required(trip.legs[0]).id);
      const prediction = wouldQualify(trip);
      expect(book(trip)).toBeTrue();
      expect(qualifies(trip)).toBe(prediction);
      reliability.push(prediction);
    }
    expect(choices[0]).toBe(a.id);
    expect(choices.indexOf(b.id)).toBeLessThan(a.slots);
    const firstCrowded = reliability.indexOf(false);
    expect(firstCrowded).toBeGreaterThan(choices.indexOf(b.id));
    expect(choices[firstCrowded]).toBe(a.id);
    expect(reliability.slice(firstCrowded).some(Boolean)).toBeFalse();
    expect(journey(g, 0, 0, 0, 1)).toBeUndefined();
  });

  it("chooses a reliable school across providers, preserving cheap trips when both qualify", () => {
    for (const worn of [true, false]) {
      const { world, household, add } = network();
      const pupil = resident(world, 10);
      household.members.push(pupil);
      const near = add("school", 1);
      const other = add("school", 2);
      const bike = add("cycleway", 0, 1);
      if (worn) bike.condition = 30;
      const metro = add("metro", 0, 2);
      serve(world, routes(world));
      expect(pupil.educated && pupil.mobile).toBeTrue();
      expect(pupil.fare > 0).toBe(worn);
      expect(near.used).toBe(Number(!worn));
      expect(other.used).toBe(Number(worn));
      expect(metro.used).toBe(other.used);
    }
  });
});

describe("Vehicle traffic", () => {
  it("shares vehicles across journeys on the same link but starts each direction and link separately", () => {
    const { world, city, add } = network();
    const bus = add("bus", 0, 1);
    const metro = add("metro", 1, 2);
    add("bus", 0, 3);
    const g = routes(world);
    const traffic = () => city.wards.map((w) => w.traffic);
    const ride = (from: number, to: number) => book(required(journey(g, 0, from, 0, to)));
    expect(ride(0, 2)).toBeTrue();
    expect(ride(0, 1)).toBeTrue();
    expect(traffic()).toEqual([1, 1, 0, 0]);
    expect(ride(1, 0)).toBeTrue();
    expect(ride(0, 3)).toBeTrue();
    expect(traffic()).toEqual([2, 2, 0, 0]);
    for (let i = 0; i < 80; i++) expect(ride(0, 2)).toBeTrue();
    expect(bus.used).toBe(83);
    expect(metro.used).toBe(81);
    expect(required(city.wards[0]).traffic).toBeGreaterThan(required(city.wards[1]).traffic);
    expect(required(city.wards[1]).traffic).toBeGreaterThan(2);
  });

  it("charges each private passenger and leaves forecasts and rejected trips off the road", () => {
    const { world, city, add } = network();
    const bus = add("bus", 0, 1);
    bus.slots = 3;
    bus.privateUntil = 5;
    const origin = required(city.wards[0]);
    const g = routes(world);
    const live = required(journey(g, 0, 0, 0, 1));
    const scratch = required(journey(copyRoutes(g), 0, 0, 0, 1));
    for (let i = 0; i < bus.slots; i++) expect(book(scratch)).toBeTrue();
    expect(origin.traffic + bus.balance + bus.used).toBe(0);
    for (let i = 0; i < bus.slots; i++) expect(book(live)).toBeTrue();
    expect(book(live)).toBeFalse();
    expect(bus.balance).toBe(bus.slots * live.fare);
    expect(bus.used).toBe(bus.slots);
    expect(origin.traffic).toBe(1);
  });

  it("counts rail departures only at the origin, without charging cycleways for traffic", () => {
    const { world, city, partner, add } = network();
    for (const owner of [city, partner]) {
      const terminal = add("station", 1, -1, owner);
      const line = add("rail_pact", 1, -1, owner);
      line.station = terminal.id;
      line.partner = owner === city ? partner.id : city.id;
    }
    const bike = add("cycleway", 0, 1);
    const g = routes(world);
    const trip = required(journey(g, city.id, 0, partner.id, 1));
    for (let i = 0; i < 3; i++) expect(book(trip)).toBeTrue();
    expect(bike.used).toBe(3);
    expect(city.wards.map((w) => w.traffic)).toEqual([0, 1, 0, 0]);
    expect(partner.wards.every((w) => w.traffic === 0)).toBeTrue();
  });
});
