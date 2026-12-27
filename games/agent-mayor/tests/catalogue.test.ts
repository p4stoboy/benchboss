import { beforeAll, describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { CATALOG, TOPICS, type Target } from "../src/catalog";
import { checkpoint, restore } from "../src/checkpoint";
import { type Budgets, type Order, type World, required } from "../src/model";
import { quote, targets } from "../src/plans";
import { createWorld, resolve } from "../src/resolve";

const start = () => createWorld([mkSeatId(0), mkSeatId(1)], "catalogue");

function play(world: World, left: Order[], right: Order[] = [], budgets: Budgets = "auto") {
  const plans = world.cities.map((city) => {
    const orders = city.id === 0 ? left : right;
    const plan = { kind: "plan", message: "", orders, budgets } as const;
    const q = quote(world, city, plan);
    if (!q.ok) throw Error(q.reason);
    return { ...plan, orders: q.orders };
  });
  return resolve(world, plans).filter((r) => r.city === 0);
}

// Use actual, independently reachable research paths. Every order under
// test gets a fresh copy so no earlier purchase can mask a missing effect.
function study(topics: string[]) {
  const world = start();
  for (const topic of topics) {
    const orders: Order[] = [{ id: "study", topic }];
    if (topic === "Transit")
      orders.push(
        { id: "bus", from: "Centre", to: "Works" },
        { id: "substation", ward: "Heights" },
      );
    if (topic === "Coordination") orders.push({ id: "station", ward: "Centre" });
    play(world, orders, orders);
  }
  return checkpoint(world);
}

function fixtureOrder(world: World, id: string, target: Target): Order {
  const choice = required(targets(world, required(world.cities[0]))[id]);
  const first = choice === true ? undefined : choice[0];
  switch (target) {
    case "city":
      return { id };
    case "site":
    case "ward":
      return { id, ward: "Works" };
    case "route":
      return { id, from: "Works", to: "Heights" };
    case "partner":
      return { id, partner: mkSeatId(1) };
    case "care":
      return { id, partner: mkSeatId(1), service: "clinic" };
    case "zone":
      return { id, ward: "Centre", use: "residential" };
    case "asset":
      if (typeof first === "string") return { id, asset: first };
      break;
    case "income":
    case "pay":
      if (typeof first === "number") return { id, pct: first };
      break;
    case "levy":
    case "property":
      if (typeof first === "number") return { id, cents: first };
      break;
  }
  throw Error(`No usable target for ${id}`);
}

describe("Agent Mayor order activation", () => {
  const developed: ReturnType<typeof checkpoint>[] = [];
  let damaged: ReturnType<typeof checkpoint>;
  let closed: ReturnType<typeof checkpoint>;

  beforeAll(() => {
    developed.push(
      study(["Planning", "Logistics", "Energy", "Transit", "Coordination", "Events"]),
      study(["Skills", "Energy", "Planning", "Medicine", "Applied science", "High rise"]),
      study(["Logistics", "Energy", "Skills", "Efficiency", "Apprenticeships"]),
    );
    // Trigger emergency conditions through missed maintenance.
    const zero = {
      housing: 0,
      health: 0,
      education: 0,
      transport: 0,
      utilities: 0,
      economy: 0,
      safety: 0,
      culture: 0,
    };
    const world = start();
    play(world, [], [], zero);
    damaged = checkpoint(world);
    const later = restore(damaged);
    play(later, [], [], zero);
    closed = checkpoint(later);
  }, 10000);

  it("completes every research topic through accepted study orders", () => {
    for (const topic of Object.keys(TOPICS))
      expect(
        developed.some(({ world }) => world.cities.every((c) => c.topics.includes(topic))),
      ).toBeTrue();
  });

  for (const [id, { target, requires, bucket, annual }] of Object.entries(CATALOG)) {
    if (id === "study") continue;
    it(`activates ${id} after a legal plan settles`, () => {
      const saved =
        id === "emergency_repair"
          ? closed
          : bucket === "emergency" || id === "renew"
            ? damaged
            : required(
                developed.find(
                  ({ world }) => !requires || world.cities[0]?.topics.includes(requires),
                ),
              );
      const world = restore(saved);
      const city = required(world.cities[0]);
      const order = fixtureOrder(world, id, target);
      const before = required(saved.world.cities[0]);
      const item = before.assets.find((a) => a.id === order.asset);
      const partner = order.partner ? [{ ...order, partner: mkSeatId(0) }] : [];
      const receipts = play(world, [order], partner);
      const additions = city.assets.filter((a) => !before.assets.some((b) => b.id === a.id));
      const after = city.assets.find((a) => a.id === order.asset);

      if (target === "site" || target === "route") {
        expect(additions.map((a) => a.kind)).toEqual([id]);
      } else if (annual) {
        expect(receipts.some((r) => r.funded.includes(id))).toBeTrue();
      } else if (bucket === "emergency") {
        expect(receipts.flatMap((r) => r.fired)).toEqual([id]);
      } else if (order.partner) {
        expect(
          world.cities.every((c) => c.pacts.some((p) => p.kind === id && p.partner !== c.id)),
        ).toBeTrue();
      } else if (id === "infill") {
        expect(required(after).capacity).toBeGreaterThan(required(item).capacity);
      } else if (id === "renew") {
        expect(required(after).condition).toBeGreaterThan(required(item).condition);
      } else if (id === "convert" || id === "retire") {
        expect(after).toBeUndefined();
        expect(additions.map((a) => a.kind)).toEqual(id === "convert" ? ["flats"] : []);
      } else if (id === "privatise") {
        const control = play(restore(saved), []);
        expect(required(receipts[0]).ledger.upkeep).toBeLessThan(
          required(control[0]).ledger.upkeep,
        );
      } else if (id === "bond") {
        expect(required(receipts[0]).ledger.loan).toBeGreaterThan(0);
        expect(receipts.slice(1).every((r) => r.ledger.debtPaid > 0)).toBeTrue();
      } else if (id === "retrofit") expect(after?.retrofit).toBeTrue();
      else if (id === "zone") expect(city.wards[0]?.zone).toBe(order.use);
      else if (id === "income_tax") expect(city.incomeTax).toBe(required(order.pct));
      else if (id === "public_pay") expect(city.pay).toBe(required(order.pct));
      else if (id === "property_tax") expect(city.propertyTax).toBe(required(order.cents));
      else if (id === "employer_levy") expect(city.levy).toBe(required(order.cents));
      else throw Error(`Missing activation check for ${id}`);
    });
  }
});
