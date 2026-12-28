import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { gameConfig } from "../../tests/config";
import { CATALOG, TOPICS } from "../src/catalog";
import { checkpoint, restore } from "../src/checkpoint";
import { silence } from "../src/council";
import { closeAccounts, ledger } from "../src/finance";
import { asset, dispatch } from "../src/infrastructure";
import { type Offer, applyContract, offersFor, settleContract } from "../src/interests";
import { type Plan, required } from "../src/model";
import { quote } from "../src/plans";
import { plugin } from "../src/plugin";
import { createWorld, resolve } from "../src/resolve";
import { sponsors } from "../src/sponsors";
import { demand } from "../src/work";

const mayor = mkSeatId(0);
const rival = mkSeatId(1);
const seats = [mayor, rival];
const plan = (offer: Offer): Plan => ({
  kind: "plan",
  message: "",
  budgets: "auto",
  orders: [],
  acceptOffer: offer.id,
});

// Sample the public draw, without constructing any company terms in a plan.
const draws = Array.from({ length: 256 }, (_, seed) =>
  Array.from({ length: 20 }, (_, turn) => ({
    seed,
    year: turn * 5,
    offers: offersFor({ year: turn * 5, seed }),
  })),
);

function fixture(kind: string) {
  const world = createWorld(seats, "sponsors");
  const city = required(world.cities[0]);
  const draw = required(draws.flat().find((row) => row.offers[0]?.kind === kind));
  const proposal = required(draw.offers[0]);
  world.seed = draw.seed;
  world.year = draw.year;
  if (proposal.requires) city.topics.push(proposal.requires);
  return { world, city, proposal };
}

describe("Public company board", () => {
  it("reaches every company in its era, leaves quiet terms, and offers all research paths", () => {
    const seen = draws.flatMap((game) => game.flatMap((row) => row.offers));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.length).toBeLessThan(draws.flat().length);
    expect(draws.flat().every((row) => row.offers.length <= 1)).toBeTrue();
    const keys = sponsors.map((s) => s.kind);
    expect(keys.filter((kind, i) => keys.indexOf(kind) !== i)).toEqual([]);
    for (const { kind, first, last, requires } of sponsors) {
      const listings = seen.filter((o) => o.kind === kind);
      expect(listings.length).toBeGreaterThan(0);
      expect(
        listings.every((o) => o.start >= first && o.start <= last && o.end === o.start + 4),
      ).toBeTrue();
      if (requires) expect(TOPICS[requires]).toBeDefined();
    }
    for (const topic of Object.keys(TOPICS))
      expect(seen.some((o) => o.requires === topic)).toBeTrue();
    for (const year of [1, 4, 99, 100]) expect(offersFor({ year, seed: 0 })).toEqual([]);
  });

  it("accepts only the exact live ID and preserves the draw across checkpoints", () => {
    const { world, city, proposal } = fixture("market");
    const input = plan(proposal);
    const snapshot = checkpoint(world);
    expect(offersFor(snapshot.world)).toEqual([proposal]);
    expect(offersFor(restore(snapshot))).toEqual([proposal]);
    expect(quote(world, city, input)).toEqual(quote(world, city, { kind: "caretaker" }));
    for (const forged of [
      { ...input, cost: 0 },
      { ...input, acceptOffer: proposal },
      { ...input, acceptOffer: "unknown" },
      { kind: "caretaker", acceptOffer: proposal.id },
    ])
      expect(quote(world, city, forged).ok).toBeFalse();
    world.year = proposal.end;
    expect(quote(world, city, input).ok).toBeFalse();
    const quiet = required(draws.flat().find((row) => !row.offers.length));
    world.seed = quiet.seed;
    world.year = quiet.year;
    expect(quote(world, city, input).ok).toBeFalse();
  });

  it("lets both mayors sign the same public offer, charges each and expires it after five years", () => {
    const game = plugin.makeGame();
    const initial = game.newMatch(gameConfig(plugin.manifest, "interests", seats), "offers");
    const proposal = required(game.observe(initial, mayor).publicState.offers[0]);
    expect(proposal.cost).toBeGreaterThan(0);
    const state = game.step(
      seats.reduce((s, seat) => game.submit(s, seat, silence(), "match.council").state, initial),
    );
    const signed = seats.reduce((s, seat) => {
      const result = game.submit(s, seat, plan(proposal), "match.plan");
      expect(result.accepted).toBeTrue();
      return result.state;
    }, state);
    const after = game.step(signed);
    expect(after.world.cities.map((c) => c.contract)).toEqual([proposal, proposal]);
    expect(after.receipts).toHaveLength(5 * seats.length);
    expect(after.receipts.every((r) => r.ledger.privateCost === proposal.cost)).toBeTrue();
    const second = resolve(restore(after), [{ kind: "caretaker" }, { kind: "caretaker" }]);
    expect(
      second.every((r) => r.ledger.privateCost === 0 && r.ledger.privateRevenue === 0),
    ).toBeTrue();
  });

  it("shows the same locked deal to everyone but only honours research completed before opening", () => {
    const world = createWorld(seats, "offers");
    const study = { id: "study", topic: "Logistics" };
    resolve(world, [
      { kind: "plan", message: "", orders: [study], budgets: "auto" },
      { kind: "caretaker" },
    ]);
    const [ready, other] = world.cities;
    const deal = required(offersFor(world)[0]);
    expect(deal.requires).toBe(study.topic);
    expect(quote(world, required(ready), plan(deal)).ok).toBeTrue();
    expect(quote(world, required(other), plan(deal)).ok).toBeFalse();
    expect(quote(world, required(other), { ...plan(deal), orders: [study] }).ok).toBeFalse();
    expect(() => resolve(world, [{ kind: "caretaker" }, plan(deal)])).toThrow("research");
  });
});

describe("Company delivery", () => {
  for (const { kind, terms } of sponsors) {
    if (terms.type === "compute") continue;
    it(`settles ${kind} against usable ${terms.site} sites only`, () => {
      const { world, city, proposal } = fixture(kind);
      expect(CATALOG[terms.site]).toBeDefined();
      expect(quote(world, city, plan(proposal)).ok).toBeTrue();
      world.year = proposal.start;
      const target = asset("target", terms.site, 0);
      city.assets = [target];
      const limit = 5000;
      target.slots = target.potential = limit;
      demand(world);
      const normal = target.orders;
      city.contract = proposal;
      applyContract(city, world.year);
      if (terms.type === "demand") {
        demand(world);
        expect(target.orders).toBeGreaterThan(normal);
        expect(target.filled).toBe(0);
      } else if (terms.type === "delivery") {
        settleContract(city, world.year);
        expect(city.ledger.privateRevenue).toBe(0);
        target.used = limit;
      } else {
        if (terms.type === "lease") expect(target.potential).toBeLessThan(limit);
        else expect(target.potential).toBeGreaterThan(limit);
        expect(target.slots).toBe(target.potential);
      }
      settleContract(city, world.year);
      expect(city.ledger.privateRevenue).toBe(proposal.maxRevenue);
      expect(city.ledger.privateCost).toBe(proposal.cost);
      city.ledger = ledger(city.cash, seats.length);
      target.slots = target.potential = limit;
      applyContract(city, proposal.end + 1);
      settleContract(city, proposal.end + 1);
      expect(target.potential).toBe(limit);
      expect(city.ledger.privateCost + city.ledger.privateRevenue).toBe(0);
    });
  }

  it("meters the data centre after schools but before transit and never pays for undelivered power", () => {
    const { world, city, proposal } = fixture("compute");
    world.year = proposal.start;
    city.contract = proposal;
    const school = asset("class", "school", 0);
    const bus = asset("line", "bus", 0, 1);
    const gas = asset("plant", "gas_plant", 0);
    school.potential = bus.potential = 10;
    city.assets = [school, bus, gas];
    city.households = [];
    const supply = (n: number) => {
      gas.potential = n;
      city.ledger = ledger(city.cash, seats.length);
      dispatch(world);
      settleContract(city, world.year);
      return city.ledger.privateRevenue;
    };
    expect(supply(1)).toBe(0);
    expect(school.slots).toBeGreaterThan(0);
    expect(supply(2)).toBeGreaterThan(0);
    expect(city.ledger.privateRevenue).toBeLessThan(proposal.maxRevenue);
    expect(bus.slots).toBe(0);
    expect(gas.used).toBe(2);
    expect(supply(1000)).toBe(proposal.maxRevenue);
    expect(bus.slots).toBeGreaterThan(0);
  });

  it("sends orders through real shop capacity without manufacturing revenue or employment", () => {
    const { world, city, proposal } = fixture("market");
    city.contract = proposal;
    world.year = proposal.start;
    city.spending = 0;
    const shop = required(city.assets.find((a) => a.kind === "shops"));
    shop.potential = 2;
    const cash = city.cash;
    applyContract(city, proposal.start);
    demand(world);
    expect(shop.orders).toBe(shop.potential);
    expect(shop.filled).toBe(0);
    settleContract(city, proposal.start);
    expect(city.ledger.privateCost).toBeGreaterThan(0);
    expect(city.ledger.privateRevenue).toBe(0);
    expect(city.cash).toBe(cash);
  });
  it("withholds freight dues even on idle sites and pays only for actual hires at closing", () => {
    const { city, proposal } = fixture("freight");
    const control = structuredClone(city);
    city.contract = proposal;
    city.factories = 0;
    settleContract(city, proposal.start);
    expect(city.ledger.privateRevenue).toBe(0);
    expect(city.ledger.privateCost).toBeGreaterThan(0);
    closeAccounts(city, proposal.start);
    closeAccounts(control, proposal.start);
    expect(control.cash - city.cash).toBe(proposal.cost);
    city.ledger = ledger(city.cash, 2);
    control.ledger = ledger(control.cash, 2);
    required(city.assets.find((a) => a.kind === "factory")).used = 10000;
    settleContract(city, proposal.end);
    expect(city.ledger.privateRevenue).toBe(proposal.maxRevenue);
    closeAccounts(city, proposal.end);
    closeAccounts(control, proposal.end);
    expect(city.ledger.recurring - control.ledger.recurring).toBe(
      proposal.maxRevenue - proposal.cost,
    );
  });
  for (const [kind, site] of [
    ["clinic", "clinic"],
    ["grid", "gas_plant"],
    ["solar", "solar"],
  ] as const) {
    it(`applies ${kind} only to operable capacity during the five-year term`, () => {
      const { city, proposal } = fixture(kind);
      city.contract = proposal;
      if (kind === "solar") city.assets.push(asset("panel", "solar", 1));
      const target = required(city.assets.find((a) => a.kind === site));
      const capacity = target.capacity;
      applyContract(city, proposal.start);
      expect(city.ledger.privateRevenue).toBe(0);
      expect(target.potential).toBe(0);
      target.potential = capacity;
      target.slots = capacity;
      for (const year of [proposal.start - 1, proposal.end + 1]) {
        applyContract(city, year);
        settleContract(city, year);
        expect(target.potential).toBe(capacity);
        expect(city.ledger.privateCost + city.ledger.privateRevenue).toBe(0);
      }
      applyContract(city, proposal.end);
      settleContract(city, proposal.end);
      if (kind === "solar") {
        expect(target.potential).toBeGreaterThan(capacity);
        expect(city.ledger.privateCost).toBeGreaterThan(0);
      } else {
        expect(target.potential).toBeLessThan(capacity);
        expect(target.potential).toBeGreaterThan(0);
        expect(city.ledger.privateRevenue).toBeGreaterThan(0);
        expect(city.ledger.privateRevenue).toBeLessThanOrEqual(proposal.maxRevenue);
      }
      expect(target.slots).toBe(target.potential);
      expect(target.capacity).toBe(capacity);
    });
  }
});
