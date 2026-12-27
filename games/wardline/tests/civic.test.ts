import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { checkpoint, restore } from "../src/checkpoint";
import { type CivicStats, civic, emptyCivic } from "../src/civic";
import { fund } from "../src/finance";
import { asset } from "../src/infrastructure";
import { type City, type World, required } from "../src/model";
import { quote } from "../src/plans";
import { createWorld, resolve } from "../src/resolve";
import { serve } from "../src/services";
import { routes } from "../src/transport";

const start = () => createWorld([mkSeatId(0), mkSeatId(1)], "civic");
const outreach = { id: "community_outreach", ward: "Centre" };

function scenario() {
  const w = start();
  w.year = 1;
  const city = required(w.cities[0]);
  city.assets = [];
  const add = (kind: string, ward: number, slots: number, to = -1) => {
    const a = asset(`a${city.assets.length}`, kind, ward, to);
    a.slots = slots;
    city.assets.push(a);
    return a;
  };
  return { w, city, add };
}

function safe(city: City) {
  return city.households.reduce((n, h) => n + h.members.filter((p) => p.safe).length, 0);
}

function settle(w: World, city: City) {
  serve(w, routes(w));
  const before = safe(city);
  const available = city.spending;
  const cash = city.cash;
  civic(w);
  const stats = city.ledger.civic;
  expect(safe(city)).toBe(before - stats.unsafe);
  expect(city.spending).toBe(available - stats.losses);
  expect(city.spending).toBeGreaterThanOrEqual(0);
  expect(city.cash).toBe(cash);
  for (const key of Object.keys(stats) as (keyof CivicStats)[])
    expect(stats[key]).toBe(city.wards.reduce((n, ward) => n + ward.civic[key], 0));
  return stats;
}

function investigate(backlog: number, slots: number) {
  const { w, city, add } = scenario();
  // Remove fire exposure so only case resolution can change safety.
  for (const h of city.households) h.home = "none";
  required(city.wards[0]).civic.unsolved = backlog;
  for (const ward of city.wards) {
    add("police_station", ward.id, slots);
    add("fire_station", ward.id, slots);
  }
  settle(w, city);
  return city.wards.map((ward) => ward.civic);
}

describe("Annual crime and fire response", () => {
  it("books each local service before lending crews and spends one dispatch slot per crossing", () => {
    const { w, city, add } = scenario();
    const homes = [0, 1].map((id) => required(city.households.find((h) => h.ward === id)));
    for (const h of homes) h.members = h.members.slice(0, 1);
    city.households = homes;
    const patrol = add("police_station", 1, 1);
    add("fire_station", 1, 2);
    const bus = add("bus", 1, 1, 0);
    const dispatch = add("dispatch", 0, 1);
    serve(w, routes(w));
    expect(patrol.used).toBe(1);
    expect(dispatch.used).toBe(1);
    expect(bus.used).toBe(0);
    const [visitor, local] = city.wards;
    expect(visitor?.civic.fireCovered).toBe(1);
    expect(visitor?.civic.patrolCovered).toBe(0);
    expect(local?.civic.patrolCovered).toBe(1);
    expect(safe(city)).toBe(1);
  });

  it("can close old cases with patrols alone while fire calls remain unanswered", () => {
    const { w, city, add } = scenario();
    for (const h of city.households) h.serviced = false;
    for (const ward of city.wards) {
      ward.civic.unsolved = 100;
      add("police_station", ward.id, 1000);
    }
    const stats = settle(w, city);
    expect(stats.solved).toBeGreaterThan(stats.crimes);
    expect(stats.unsolved).toBe(400 + stats.crimes - stats.solved);
    expect(stats.fires).toBeGreaterThan(0);
    expect(stats.contained).toBe(0);
    expect(safe(city)).toBe(0);
  });

  it("contains fires without assigning investigations to fire crews", () => {
    const { w, city, add } = scenario();
    for (const h of city.households) h.serviced = false;
    for (const ward of city.wards) add("fire_station", ward.id, 1000);
    const stats = settle(w, city);
    expect(stats.contained).toBeGreaterThan(0);
    expect(stats.contained).toBeLessThanOrEqual(stats.fires);
    expect(stats.crimes).toBeGreaterThan(0);
    expect(stats.solved).toBe(0);
    expect(stats.unsolved).toBe(stats.crimes);
    expect(stats.unsafe).toBe(0);
  });

  it("limits incident harm to protected residents and available local spending", () => {
    const { w, city, add } = scenario();
    for (const ward of city.wards) {
      add("fire_station", ward.id, 80);
      add("police_station", ward.id, 80);
    }
    city.spending = 73;
    const stats = settle(w, city);
    expect(stats.losses).toBe(73);
    expect(stats.unsafe).toBeGreaterThan(0);
    expect(safe(city)).toBeGreaterThan(0);
  });

  it("counts new misses twice and outstanding cases once without repeating retail losses", () => {
    const fresh = required(investigate(0, 80)[0]);
    const carried = required(investigate(7, 80)[0]);
    expect(fresh.unsolved).toBeGreaterThan(0);
    expect(fresh.unsafe).toBe(2 * fresh.unsolved);
    expect(carried).toEqual({
      ...fresh,
      unsolved: fresh.unsolved + 7,
      unsafe: fresh.unsafe + 7,
    });
  });

  it("caps a large backlog at the ward's protected residents without spilling into neighbours", () => {
    const control = investigate(0, 80);
    const overwhelmed = investigate(1000, 80);
    expect(required(overwhelmed[0]).unsafe).toBe(80);
    expect(overwhelmed.slice(1)).toEqual(control.slice(1));
  });

  it("restores safety immediately when spare investigators clear the backlog", () => {
    const control = required(investigate(0, 1000)[0]);
    const cleared = required(investigate(1, 1000)[0]);
    expect(cleared.unsolved).toBe(0);
    expect(cleared.unsafe).toBe(0);
    expect(cleared).toEqual({ ...control, solved: control.solved + 1 });
  });

  it("prevents incidents only in the funded ward under the same draws", () => {
    function run(funds: number, requested: boolean) {
      const { w, city } = scenario();
      city.cash = funds;
      city.orders = requested ? [outreach] : [];
      fund(city, w.year, 0);
      for (const h of city.households) h.serviced = false;
      return Array.from({ length: 20 }, (_, i) => {
        w.year = i + 1;
        city.spending = 1000000;
        civic(w);
        return city.wards.map((ward) => ward.civic);
      });
    }
    const control = run(0, false);
    expect(run(0, true)).toEqual(control);
    const funded = run(1000000, true);
    let avertedCrimes = 0;
    let avertedFires = 0;
    for (const [i, wards] of funded.entries()) {
      const baseline = required(control[i]);
      expect(wards.slice(1)).toEqual(baseline.slice(1));
      for (const key of ["crimes", "fires"] as const)
        expect(required(wards[0])[key]).toBeLessThanOrEqual(required(baseline[0])[key]);
      avertedCrimes += required(baseline[0]).crimes - required(wards[0]).crimes;
      avertedFires += required(baseline[0]).fires - required(wards[0]).fires;
    }
    expect(avertedCrimes).toBeGreaterThan(0);
    expect(avertedFires).toBeGreaterThan(0);
  });

  it("preserves open cases across checkpoint and clears only annual flows after depopulation", () => {
    const { w, city } = scenario();
    const first = settle(w, city);
    expect(first.unsolved).toBeGreaterThan(0);
    const next = restore(checkpoint(w));
    const empty = required(next.cities[0]);
    empty.households = [];
    next.year++;
    expect(settle(next, empty)).toEqual({ ...emptyCivic(), unsolved: first.unsolved });
  });

  it("quotes outreach and reconciles each year's case balance under real plan settlement", () => {
    const w = start();
    const plan = { kind: "plan", orders: [outreach], message: "", budgets: "auto" } as const;
    const checked = quote(w, required(w.cities[0]), plan);
    if (!checked.ok) throw Error(checked.reason);
    const plans = [{ ...plan, orders: checked.orders }, { kind: "caretaker" } as const];
    const replay = structuredClone(w);
    const receipts = resolve(w, plans);
    expect(resolve(replay, plans)).toEqual(receipts);
    const rows = receipts.filter((r) => !r.city);
    expect(rows.some((r) => r.funded.includes(outreach.id))).toBe(true);
    let open = 0;
    for (const { ledger } of rows) {
      const { crimes, unsolved, solved } = ledger.civic;
      open += crimes - solved;
      expect(unsolved).toBe(open);
      expect(crimes).toBeGreaterThan(0);
      expect(open).toBeGreaterThanOrEqual(0);
    }
  });
});
