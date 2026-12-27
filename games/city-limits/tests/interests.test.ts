import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { gameConfig } from "../../tests/config";
import { checkpoint, restore } from "../src/checkpoint";
import { silence } from "../src/council";
import { closeAccounts, ledger } from "../src/finance";
import { asset } from "../src/infrastructure";
import { type Offer, applyContract, offerFor, settleContract } from "../src/interests";
import { type Plan, required } from "../src/model";
import { quote } from "../src/plans";
import { plugin } from "../src/plugin";
import { createWorld, resolve } from "../src/resolve";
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

function fixture(kind: Offer["kind"]) {
  const world = createWorld(seats, "private sponsors");
  const city = required(world.cities[0]);
  if (kind === "solar") city.assets.push(asset("panels", "solar", 1));
  world.year = kind === "market" || kind === "freight" ? 0 : 55;
  for (let seed = 0; seed < 128; seed++) {
    world.seed = seed;
    const proposal = offerFor(world, city);
    if (proposal?.kind === kind) return { world, city, proposal };
  }
  throw Error(`missing proposal for ${kind}`);
}

describe("private approaches", () => {
  it("limits proposals to decision years, local assets and the sponsor's era", () => {
    const { world, city } = fixture("solar");
    function available(year: number) {
      world.year = year;
      const kinds: (Offer["kind"] | null)[] = [];
      for (let seed = 0; seed < 128; seed++) {
        world.seed = seed;
        const kind = offerFor(world, city)?.kind ?? null;
        if (!kinds.includes(kind)) kinds.push(kind);
      }
      return kinds;
    }
    expect(available(0).sort()).toEqual(["freight", "market", null]);
    expect(available(1)).toEqual([null]);
    expect(available(95).sort()).toEqual(["clinic", "grid", null, "solar"]);
    required(city.assets.find((a) => a.kind === "solar")).condition = 0;
    expect(available(95)).not.toContain("solar");
    city.assets = [];
    expect(available(95)).toEqual([null]);
    expect(available(100)).toEqual([null]);
  });
  it("keeps offers stable through checkpointing and accepts only an exact live offer", () => {
    const { world, city, proposal } = fixture("market");
    const input = plan(proposal);
    const snapshot = checkpoint(world);
    expect(offerFor(snapshot.world, city)).toEqual(proposal);
    const copy = restore(snapshot);
    expect(offerFor(copy, required(copy.cities[0]))).toEqual(proposal);
    const baseline = quote(world, city, { kind: "caretaker" });
    expect(baseline.ok).toBeTrue();
    expect(quote(world, city, input)).toEqual(baseline);
    expect(quote(world, required(world.cities[1]), input).ok).toBeFalse();
    expect(quote(world, city, { ...input, cost: 0 }).ok).toBeFalse();
    expect(quote(world, city, { ...input, acceptOffer: proposal }).ok).toBeFalse();
    expect(quote(world, city, { kind: "caretaker", acceptOffer: proposal.id }).ok).toBeFalse();
    world.year = proposal.end;
    expect(quote(world, city, input).ok).toBeFalse();
  });
  it("shows terms only to the recipient and keeps acceptance sealed until settlement", () => {
    const game = plugin.makeGame();
    const initial = game.newMatch(gameConfig(plugin.manifest, "interests", seats), "offers");
    const proposal = required(
      offerFor(initial.world, required(initial.world.cities[0])) ?? undefined,
    );
    const observed = game.observe(initial, mayor).privateState;
    expect("offer" in observed && observed.offer).toEqual(proposal);
    const state = game.step(
      seats.reduce((s, seat) => game.submit(s, seat, silence(), "match.council").state, initial),
    );
    const afterCouncil = game.observe(state, mayor).privateState;
    expect("offer" in afterCouncil && afterCouncil.offer).toEqual(proposal);
    const a = game.submit(state, mayor, plan(proposal), "match.plan");
    const b = game.submit(state, mayor, { kind: "caretaker" }, "match.plan");
    expect(a.accepted && b.accepted).toBeTrue();
    expect(game.observe(a.state, rival)).toEqual(game.observe(b.state, rival));
    expect(plugin.publicView(a.state)).toEqual(plugin.publicView(b.state));
    expect(JSON.stringify(game.observe(a.state, rival))).not.toContain(proposal.id);
    expect(JSON.stringify(plugin.publicView(a.state))).not.toContain(proposal.id);
    const after = game.step(game.submit(a.state, rival, { kind: "caretaker" }, "match.plan").state);
    const rows = after.receipts.filter((r) => r.city === 0);
    expect(rows).toHaveLength(5);
    expect(rows.every((r) => r.ledger.privateCost === proposal.cost)).toBeTrue();
    const second = resolve(restore(after), [{ kind: "caretaker" }, { kind: "caretaker" }]);
    expect(
      second.every((r) => r.ledger.privateCost === 0 && r.ledger.privateRevenue === 0),
    ).toBeTrue();
  });
});

describe("private contract delivery", () => {
  it("sends orders through real shop capacity without manufacturing revenue or employment", () => {
    const { world, city, proposal } = fixture("market");
    city.contract = proposal;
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
    city.factories = 10000;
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
