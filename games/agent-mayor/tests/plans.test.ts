import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { validateSchema } from "@benchboss/protocol";
import { CATALOG, TOPICS } from "../src/catalog";
import { asset } from "../src/infrastructure";
import { CREDIT, DEPARTMENTS, type Order, type Plan, required } from "../src/model";
import { PLAN_SCHEMA, availableTopics, orderPrice, quote, targets } from "../src/plans";
import { createWorld } from "../src/resolve";

const caretaker: Plan = { kind: "caretaker" };
const plan = (orders: Order[] = []) => ({
  kind: "plan" as const,
  budgets: "auto" as const,
  orders,
  message: "",
});
function setup(players = 2) {
  const world = createWorld(
    Array.from({ length: players }, (_, i) => mkSeatId(i)),
    "quote",
  );
  const city = required(world.cities[0]);
  const price = (...orders: Order[]) => quote(world, city, plan(orders));
  return { world, city, price };
}

describe("sealed plan input", () => {
  it("accepts the wire shapes, counts Unicode code points and rejects injected effects", () => {
    const { city, world } = setup();
    const valid = { ...plan([{ id: "school", ward: "Centre" }]), message: "𝚊".repeat(160) };
    const budgets = Object.fromEntries(DEPARTMENTS.map((d) => [d, 0]));
    for (const input of [caretaker, valid, { ...plan(), budgets }]) {
      expect(validateSchema(PLAN_SCHEMA, input).ok).toBe(true);
      expect(quote(world, city, input).ok).toBe(true);
    }
    for (const input of [
      { kind: "caretaker", orders: [] },
      { ...valid, message: `${valid.message}a` },
      { ...plan(), budgets: { health: 10000 } },
      { ...plan(), budgets: { ...budgets, waste: 1 } },
      { ...plan(), budgets: { ...budgets, health: 1.5 } },
      { ...plan(), budgets: { ...budgets, education: -1 } },
      { ...plan(), orders: [{ id: "clinic", ward: "Centre", price: 0 }] },
      plan([{ id: "constructor" }]),
      plan([{ id: "__proto__" }]),
      plan([{ id: "study", topic: "constructor" }]),
      plan([{ id: "college" }]),
      plan([{ id: "fare_relief", ward: "Centre" }]),
      plan([{ id: "rail_pact", partner: "seat:1", service: "school" }]),
      plan([{ id: "care_pact", partner: "seat:1" }]),
      plan([{ id: "income_tax", pct: 11 }]),
      plan([{ id: "income_tax", pct: 10, cents: 100 }]),
      plan(Array.from({ length: 17 }, () => ({ id: "bond" }))),
    ]) {
      expect(validateSchema(PLAN_SCHEMA, input).ok).toBe(false);
      expect(quote(world, city, input).ok).toBe(false);
    }
    const excessive = { ...plan(), budgets: { ...budgets, health: 9000, education: 1001 } };
    expect(validateSchema(PLAN_SCHEMA, excessive).ok).toBe(true);
    expect(quote(world, city, excessive).ok).toBe(false);
  });

  it("can quote a full agenda but never lends a spare slot to a different category", () => {
    const { city, price } = setup(4);
    city.cash = 200 * CREDIT;
    const works = [
      { id: "flats", ward: "Works" },
      { id: "flats", ward: "Centre" },
      { id: "shops", ward: "Heights" },
      { id: "clinic", ward: "Works" },
      { id: "bus", from: "Centre", to: "Works" },
      { id: "park", ward: "Harbour" },
    ];
    const policy = [
      { id: "income_tax", pct: 12 },
      { id: "employer_levy", cents: 50 },
      { id: "property_tax", cents: 25 },
      { id: "public_pay", pct: 110 },
    ];
    const trade: Order[] = [
      { id: "care_pact", partner: "seat:1", service: "school" },
      { id: "care_pact", partner: "seat:2", service: "clinic" },
      { id: "export_bid" },
    ];
    const research = [{ id: "study", topic: "Planning" }];
    const emergency = [
      { id: "backup_power", ward: "Works" },
      { id: "field_clinic", ward: "Centre" },
    ];
    const all = [...works, ...policy, ...trade, ...research, ...emergency];
    const result = price(...all);
    expect(result.ok).toBe(true);
    expect(price(...all.toReversed())).toEqual(result);
    for (const over of [
      [...works, { id: "school", ward: "Harbour" }],
      [...policy, { id: "welfare" }],
      [...trade, { id: "care_pact", partner: "seat:3", service: "school" }],
      [...research, { id: "study", topic: "Skills" }],
      [...emergency, { id: "water_delivery", ward: "Works" }],
    ] satisfies Order[][]) {
      const invalid = price(...over);
      expect(invalid.ok).toBe(false);
      if (!invalid.ok) expect(invalid.reason).toContain("too many");
    }
  });
});

describe("opening reservations", () => {
  it("protects debt, live care, salaries and every conditional order before committing a cent", () => {
    const { city, world, price } = setup();
    city.pacts.push({
      id: "care",
      kind: "care_pact",
      station: "",
      service: "school",
      partner: 1,
      start: 1,
      end: 1,
      hold: 0,
    });
    city.debt[1] = CREDIT;
    const orders: Order[] = [
      { id: "clinic", ward: "Works" },
      { id: "study", topic: "Skills" },
      { id: "public_pay", pct: 110 },
      { id: "care_pact", partner: "seat:1", service: "school" },
      { id: "field_clinic", ward: "Works" },
      { id: "welfare" },
    ];
    city.cash = 100 * CREDIT;
    const result = price(...orders);
    const normal = price();
    if (!result.ok || !normal.ok) throw Error("valid quote rejected");
    expect(result.upkeep).toBeGreaterThan(normal.upkeep);
    expect(result.protectedCash).toEqual(result.upkeep + city.debt[1] + CREDIT);
    expect(result.capital).toEqual(
      orderPrice(required(orders[0])) + orderPrice(required(orders[1])),
    );
    expect(result.annual).toEqual(orderPrice(required(orders[5])));
    expect(result.pacts).toEqual(orderPrice(required(orders[3])));
    expect(result.escrow).toEqual(orderPrice(required(orders[4])));
    const exact = result.protectedCash + orders.reduce((n, o) => n + orderPrice(o), 0);
    city.cash = exact;
    expect(price(...orders).ok).toBe(true);
    city.cash--;
    const before = JSON.stringify(world);
    expect(price(...orders).ok).toBe(false);
    expect(JSON.stringify(world)).toEqual(before);
    expect(price(...orders, { id: "bond" }).ok).toBe(true);
  });

  it("allows a caretaker or zero-cost changes in distress but never refinances current arrears", () => {
    const { city, world, price } = setup();
    city.cash = 0;
    city.debt[1] = 1;
    expect(quote(world, city, caretaker).ok).toBe(true);
    expect(price({ id: "income_tax", pct: 12 }).ok).toBe(true);
    expect(price({ id: "income_tax", pct: city.incomeTax }).ok).toBe(false);
    expect(price({ id: "bond" }).ok).toBe(false);
    city.cash = CREDIT;
    city.arrears = 1;
    expect(price({ id: "bond" }).ok).toBe(false);
    city.arrears = 0;
    expect(price({ id: "bond" }).ok).toBe(true);
    expect(price({ id: "bond" }, { id: "bond" }).ok).toBe(false);
  });

  it("protects the final year of a rail pact but releases the cost on expiry", () => {
    const { city, world, price } = setup();
    city.assets.push(asset("station", "station", 0));
    const base = price();
    if (!base.ok) throw Error(base.reason);
    city.pacts.push({
      id: "rail",
      kind: "rail_pact",
      station: "station",
      partner: 1,
      start: 2,
      end: 6,
      hold: 0,
    });
    expect(price()).toEqual(base);
    world.year = 1;
    const opening = price();
    if (!opening.ok) throw Error(opening.reason);
    expect(opening.upkeep).toBeGreaterThan(base.upkeep);
    city.assets.push(asset("rail", "rail_pact", 0));
    world.year = 5;
    expect(price()).toEqual(opening);
    world.year = 6;
    expect(price()).toEqual(base);
  });

  it("reserves upkeep for outgoing assets even when the mayor closes or privatises them", () => {
    const { city, price } = setup();
    const line = asset("line", "bus", 0, 1);
    city.assets.push(line);
    const normal = price();
    if (!normal.ok) throw Error("empty plan rejected");
    for (const id of ["retire", "privatise"]) {
      const result = price({ id, asset: line.id });
      if (!result.ok) throw Error(result.reason);
      expect(result.protectedCash).toEqual(normal.protectedCash);
    }
    line.privateUntil = 5;
    expect(price({ id: "retire", asset: line.id }).ok).toBe(false);
    expect(price({ id: "fare_relief", asset: line.id }).ok).toBe(false);
  });
});

describe("target and prerequisite checks", () => {
  it("requires prior research, honors the lifetime limit and blocks useless final-turn study", () => {
    const { city, price, world } = setup();
    const hospital = { id: "hospital", ward: "Harbour" };
    const medicine = { id: "study", topic: "Medicine" };
    expect(price(medicine).ok).toBe(false);
    city.topics = ["Skills"];
    expect(price(medicine).ok).toBe(true);
    expect(price(medicine, hospital).ok).toBe(false);
    city.topics.push("Medicine");
    expect(price(medicine).ok).toBe(false);
    expect(price(hospital).ok).toBe(true);
    city.topics.push("Planning", "Logistics", "Transit", "Energy");
    expect(availableTopics(city, 1)).toEqual([]);
    city.topics = [];
    world.year = 95;
    expect(price({ id: "study", topic: "Planning" }).ok).toBe(false);
    expect(price({ id: "school", ward: "Centre" }).ok).toBe(true);
    world.year = 100;
    expect(price().ok).toBe(false);
  });

  it("quotes each unlock from a reachable prerequisite path", () => {
    const { city, price } = setup();
    for (const topic of Object.keys(TOPICS)) {
      city.topics = [];
      const visit = (name: string) => {
        for (const parent of required(TOPICS[name]).parents)
          if (!city.topics.includes(parent)) {
            visit(parent);
            city.topics.push(parent);
          }
        expect(price({ id: "study", topic: name }).ok).toBe(true);
      };
      visit(topic);
    }
    for (const item of Object.values(CATALOG)) {
      if (item.requires) expect(Object.hasOwn(TOPICS, item.requires)).toBe(true);
    }
  });

  it("applies same-plan zoning before permits and never allocates the same lot twice", () => {
    const { city, price } = setup();
    const ward = required(city.wards[1]);
    ward.sites = 1;
    ward.zone = "residential";
    const factory = { id: "factory", ward: "Works" };
    const zone = { id: "zone", ward: "Works", use: "industrial" };
    expect(price(factory).ok).toBe(false);
    expect(price(factory, zone).ok).toBe(true);
    expect(price(zone, factory)).toEqual(price(factory, zone));
    expect(price(zone, factory, { id: "clinic", ward: "Works" }).ok).toBe(false);
    expect(price(zone, { ...zone, use: "commercial" }).ok).toBe(false);
    expect(ward.sites).toBe(1);
    expect(ward.zone).toBe("residential");
  });

  it("deduplicates unordered routes and prevents incompatible edits on one site", () => {
    const { city, price } = setup();
    const forward = { id: "bus", from: "Centre", to: "Works" };
    const reverse = { id: "bus", from: "Works", to: "Centre" };
    expect(price(forward).ok).toBe(true);
    expect(price(reverse)).toEqual(price(forward));
    expect(price(forward, reverse).ok).toBe(false);
    expect(price({ ...forward, to: "Heights" }).ok).toBe(false);
    city.assets.push(asset("line", "bus", 0, 1));
    expect(price(reverse).ok).toBe(false);
    expect(price({ id: "retire", asset: "line" }, { id: "privatise", asset: "line" }).ok).toBe(
      false,
    );
    expect(
      price({ id: "emergency_repair", asset: "line" }, { id: "renew", asset: "line" }).ok,
    ).toBe(false);
    expect(price({ id: "renew", asset: "unknown" }).ok).toBe(false);
    expect(price({ id: "overtime", asset: "line" }).ok).toBe(false);
  });

  it("requires existing connections, rejects contradictory trades and limits simultaneous partners", () => {
    const { city, price, world } = setup(4);
    const buy = { id: "power_order" };
    const sell = { id: "power_offer" };
    expect(price(buy).ok).toBe(false);
    expect(price(buy, { id: "substation", ward: "Works" }).ok).toBe(false);
    city.assets.push(asset("grid", "substation", 0));
    expect(price(buy).ok).toBe(true);
    expect(price(buy, sell).ok).toBe(false);
    expect(price(buy, { id: "retire", asset: "grid" }).ok).toBe(false);
    const rail = { id: "rail_pact", partner: "seat:1" };
    expect(price(rail).ok).toBe(false);
    for (const c of world.cities) c.assets.push(asset("terminal", "station", 0));
    expect(price(rail).ok).toBe(true);
    expect(price({ ...rail, partner: "seat:0" }).ok).toBe(false);
    expect(price(rail, { id: "retire", asset: "terminal" }).ok).toBe(false);
    const care: Order = { id: "care_pact", partner: "seat:2", service: "clinic" };
    expect(price(rail, care, { ...care, partner: "seat:1" }).ok).toBe(true);
    expect(price(rail, care, { ...care, partner: "seat:3" }).ok).toBe(false);
    city.pacts.push({
      id: "link",
      kind: "rail_pact",
      start: 1,
      end: 1,
      station: "terminal",
      partner: 1,
      hold: 0,
    });
    expect(price({ id: "retire", asset: "terminal" }).ok).toBe(false);
    expect(price(care, { ...care, partner: "seat:3" }).ok).toBe(true);
  });
});

describe("observation targets", () => {
  it("only offers individually affordable orders using existing unlocked assets", () => {
    const { city, world, price } = setup(3);
    const works = required(city.wards[1]);
    works.zone = "residential";
    required(city.wards[2]).sites = 0;
    const first = targets(world, city);
    expect(first.factory).not.toContain("Works");
    expect(first.flats).not.toContain("Heights");
    expect(first.rail_pact).toBeUndefined();
    expect(first.hospital).toBeUndefined();
    expect(first.care_pact).toContainEqual(["seat:2", "clinic"]);
    expect(first.care_pact).not.toContainEqual(["seat:0", "clinic"]);
    expect(first.income_tax).not.toContain(city.incomeTax);
    expect(first.zone).not.toContainEqual(["Works", "residential"]);
    expect(first.bus).toContainEqual(["Centre", "Harbour"]);
    expect(first.bus).not.toContainEqual(["Centre", "Heights"]);
    expect(first.power_order).toBeUndefined();
    expect(first.privatise).toBeUndefined();
    expect(first.welfare).toBe(true);
    city.assets.push(asset("operating", "bus", 0, 3), asset("supply", "substation", 3));
    city.topics.push("Skills", "Medicine");
    const next = targets(world, city);
    expect(next.privatise).toContain("operating");
    expect(next.bus).not.toContainEqual(["Centre", "Harbour"]);
    expect(next.power_order).toBe(true);
    expect(next.hospital).toContain("Works");
    expect(next.study).not.toContain("Medicine");
    const base = price();
    if (!base.ok) throw Error(base.reason);
    const { protectedCash } = base;
    city.cash = protectedCash + orderPrice({ id: "clinic" }) - 1;
    const scarce = targets(world, city);
    expect(scarce.clinic).toBeUndefined();
    expect(scarce.bond).toBe(true);
    expect(price({ id: "bond" }, { id: "clinic", ward: "Centre" }).ok).toBe(true);
    world.year = 100;
    expect(targets(world, city)).toEqual({});
  });
});
