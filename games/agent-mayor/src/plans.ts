import { isPlainDataRecord, validateSchema } from "@benchboss/protocol";
import { CATALOG, LIMITS, TOPICS, type Target } from "./catalog";
import { SIZE } from "./geometry";
import { gridIndex, placeOrders } from "./grid";
import { bill, asset as createAsset } from "./infrastructure";
import { acceptedOffer } from "./interests";
import {
  type Asset,
  CREDIT,
  type City,
  DEPARTMENTS,
  type Order,
  type Plan,
  WARDS,
  type World,
} from "./model";

const ids = Object.keys(CATALOG);
const ward = { enum: WARDS };
const partner = { type: "string", minLength: 1 };
const fields = {
  site: { ward },
  ward: { ward },
  route: { from: ward, to: ward },
  asset: { asset: { type: "string", minLength: 1 } },
  city: {},
  topic: { topic: { enum: Object.keys(TOPICS) } },
  partner: { partner },
  care: { partner, service: { enum: ["school", "clinic"] } },
  zone: { ward, use: { enum: ["mixed", "residential", "commercial", "industrial"] } },
  income: { pct: { enum: [8, 10, 12] } },
  levy: { cents: { enum: [50, 100, 150] } },
  property: { cents: { enum: [0, 25, 50] } },
  pay: { pct: { enum: [90, 100, 110] } },
} as const satisfies Record<Target, Record<string, unknown>>;

function strict(properties: Record<string, unknown>, optional: Record<string, unknown> = {}) {
  return {
    type: "object",
    properties: { ...properties, ...optional },
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

// Group ids with identical arguments. Keep alternative shapes disjoint, including
// orders sharing a target but requiring different fields (e.g. service pacts).
const orderSchemas = Object.entries(fields).map(([target, args]) =>
  strict({ id: { enum: ids.filter((id) => CATALOG[id]?.target === target) }, ...args }),
);
const axis = { type: "integer", minimum: 0, maximum: SIZE - 1 };
const stop = strict({ x: axis, y: axis });
const orderIds = (target: Target) => ({ enum: ids.filter((id) => CATALOG[id]?.target === target) });
orderSchemas.push(
  strict({ id: orderIds("site"), x: axis, y: axis }, { ward }),
  strict({ id: orderIds("route"), from: ward, to: ward, start: stop, end: stop }),
);
const shares = strict(
  Object.fromEntries(DEPARTMENTS.map((d) => [d, { type: "integer", minimum: 0, maximum: 10000 }])),
);
export const PLAN_SCHEMA = {
  anyOf: [
    strict({ kind: { const: "caretaker" } }),
    strict(
      {
        kind: { const: "plan" },
        budgets: { anyOf: [{ const: "auto" }, shares] },
        orders: {
          type: "array",
          maxItems: Object.values(LIMITS).reduce((a, b) => a + b),
          items: { anyOf: orderSchemas },
        },
        message: { type: "string", maxLength: 160 },
      },
      {
        diary: { type: "string", minLength: 1, maxLength: 1000 },
        acceptOffer: { type: "string", minLength: 1, maxLength: 128 },
      },
    ),
  ],
};

function isPlan(input: unknown): input is Plan {
  if (!isPlainDataRecord(input)) return false;
  if (input.kind === "plan") {
    if (input.budgets !== "auto" && !isPlainDataRecord(input.budgets)) return false;
    if (!Array.isArray(input.orders) || !input.orders.every(isPlainDataRecord)) return false;
  }
  return validateSchema(PLAN_SCHEMA, input).ok;
}

export function wardIndex(name?: string): number {
  return WARDS.findIndex((w) => w === name);
}

export function availableTopics(city: City, opening: number): string[] {
  if (opening >= 96 || city.topics.length >= 6) return [];
  return Object.keys(TOPICS).filter(
    (topic) =>
      !city.topics.includes(topic) &&
      TOPICS[topic]?.parents.every((parent) => city.topics.includes(parent)),
  );
}

export function orderPrice(order: Order): number {
  const entry = order.id === "study" ? TOPICS[order.topic ?? ""] : CATALOG[order.id];
  if (!entry || !Number.isSafeInteger(entry.price)) throw Error("unpriced Agent Mayor order");
  return CREDIT * entry.price;
}

export function cityPrice(city: City, o: Order) {
  return o.id === "station" ? city.location.stationCredits * CREDIT : orderPrice(o);
}
function targetKey(o: Order): string {
  const def = CATALOG[o.id];
  if (!def) throw Error("unknown order");
  if (o.asset) return `asset:${o.asset}`;
  if (o.partner) return `${o.id}:${o.partner}`;
  if (def.target === "site" && o.x !== undefined) return `${o.id}:${o.x}:${o.y}`;
  if (def.target === "route") return `${o.id}:${o.from}:${o.to}`;
  if (def.target === "site" || def.target === "zone" || def.bucket === "emergency")
    return `${o.id}:${o.ward}`;
  return o.id;
}

export function canonical(orders: Order[], world?: World): Order[] {
  return orders
    .map((o) =>
      o.from && wardIndex(o.from) > wardIndex(o.to)
        ? { ...o, from: o.to, to: o.from, ...(o.start ? { start: o.end, end: o.start } : {}) }
        : { ...o },
    )
    .sort((a, b) => {
      const byId = ids.indexOf(a.id) - ids.indexOf(b.id);
      if (byId !== 0) return byId;
      if (world && a.partner && b.partner)
        return (
          world.cities.findIndex((c) => c.seat === a.partner) -
          world.cities.findIndex((c) => c.seat === b.partner)
        );
      const left = targetKey(a);
      const right = targetKey(b);
      return left < right ? -1 : left > right ? 1 : 0;
    });
}

function adjacent(a: number, b: number): boolean {
  return Math.abs(a - b) === 1 || Math.abs(a - b) === WARDS.length - 1;
}

function allowedAsset(city: City, asset: Asset, id: string, opening: number): boolean {
  if (asset.privateUntil >= opening || asset.kind === "rail_pact") return false;
  if (city.projects.some((p) => p.order.asset === asset.id)) return false;
  switch (id) {
    case "infill":
      return asset.kind === "flats" && !asset.infill;
    case "convert":
      return asset.kind === "office";
    case "retrofit":
      return (asset.kind === "factory" || asset.kind === "gas_plant") && !asset.retrofit;
    case "renew":
    case "emergency_repair":
      return asset.upkeep > 0 && (!asset.group || asset.group === asset.id);
    case "retire":
      return !asset.group && !city.pacts.some((p) => p.end >= opening && p.station === asset.id);
    case "privatise":
      return asset.kind === "bus" && !asset.group;
    case "overtime":
      return asset.kind === "clinic";
    case "fare_relief":
      return asset.kind === "bus" || asset.kind === "metro";
    default:
      return false;
  }
}

function permits(city: City, orders: Order[], opening: number): string | undefined {
  const zones = city.wards.map((w) => w.zone);
  const sites = city.wards.map((w) => w.sites);
  for (const o of orders)
    if (o.id === "zone") {
      const i = wardIndex(o.ward);
      if (zones[i] === o.use) return "zone already in force";
      if (!o.use) return "missing zoning use";
      zones[i] = o.use;
    }
  for (const o of orders) {
    const def = CATALOG[o.id];
    if (!def) return "unknown order";
    if (opening + def.delay > 100) return "project opens after the match";
    if (def.requires && !city.topics.includes(def.requires)) return `requires ${def.requires}`;
    let w = wardIndex(o.ward);
    if (def.target === "asset") {
      const asset = city.assets.find((a) => a.id === o.asset);
      if (!asset || !allowedAsset(city, asset, o.id, opening))
        return `ineligible asset for ${o.id}`;
      w = asset.ward;
    }
    if (def.zone && zones[w] !== "mixed" && zones[w] !== def.zone)
      return `incompatible zoning for ${o.id}`;
    if (def.target === "site" && o.id !== "road") {
      const free = sites[w] ?? 0;
      sites[w] = free - 1;
      if (free <= 0) return `no free site in ${o.ward}`;
      if (
        o.id === "station" &&
        (orders.some((other) => other !== o && other.id === "station" && other.ward === o.ward) ||
          city.assets.some((a) => a.kind === "station" && a.ward === w) ||
          city.projects.some((p) => p.order.id === "station" && p.order.ward === o.ward))
      )
        return "station already exists or is under construction";
    }
    if (def.target === "route") {
      const from = wardIndex(o.from);
      const to = wardIndex(o.to);
      if (from === to || (o.id !== "metro" && !adjacent(from, to)))
        return "invalid route endpoints";
      // Each starter bus belongs to a legacy service group. A ward pair can
      // also host one independently operated route per mode.
      const samePair = (a: number, b: number) => Math.min(a, b) === from && Math.max(a, b) === to;
      if (
        city.assets.some((a) => !a.group && a.kind === o.id && samePair(a.ward, a.to)) ||
        city.projects.some(
          (p) => p.order.id === o.id && samePair(wardIndex(p.order.from), wardIndex(p.order.to)),
        )
      )
        return "route already exists or is under construction";
    }
  }
}

function markets(world: World, city: City, orders: Order[], opening: number): string | undefined {
  if (!orders.some((o) => CATALOG[o.id]?.bucket === "trade")) return;
  const has = (id: string) => orders.some((o) => o.id === id);
  const remaining = city.assets.filter(
    (a) => !orders.some((o) => o.id === "retire" && o.asset === a.id),
  );
  if (has("power_order") && has("power_offer")) return "cannot buy and sell power together";
  if ((has("power_order") || has("power_offer")) && !remaining.some((a) => a.kind === "substation"))
    return "power trade requires a substation";
  if (
    has("export_bid") &&
    !remaining.some(
      (a) =>
        a.kind === "factory" &&
        remaining.some(
          (y) => y.kind === "freight_yard" && (a.ward === y.ward || adjacent(a.ward, y.ward)),
        ),
    )
  )
    return "export requires a factory with freight access";
  const proposed: number[] = [];
  for (const o of orders) {
    if (!o.partner) continue;
    const partner = world.cities.find((c) => c.seat === o.partner);
    if (!partner || partner.id === city.id) return "invalid partner";
    if (
      o.id === "rail_pact" &&
      (!remaining.some((a) => a.kind === "station") ||
        !partner.assets.some((a) => a.kind === "station"))
    )
      return "rail requires existing stations in both cities";
    if (!proposed.includes(partner.id)) proposed.push(partner.id);
  }
  if (proposed.length === 0) return;
  for (let year = opening + 1; year <= Math.min(100, opening + 5); year++) {
    const active = [...proposed];
    for (const pact of city.pacts) {
      if (pact.start <= year && pact.end >= year && !active.includes(pact.partner))
        active.push(pact.partner);
    }
    if (active.length > 2) return "at most two partners per year";
  }
}

export interface Quote {
  ok: true;
  orders: Order[];
  capital: number;
  pacts: number;
  escrow: number;
  annual: number;
  loan: number;
  debt: number;
  upkeep: number;
  imports: number;
  protectedCash: number;
  spendable: number;
  total: number;
}

function reject(reason: string) {
  return { ok: false, reason } as const;
}

// Quote the next opening without consulting anyone's sealed plan. Prices and
// holds are in wage cents. Balances and project queues remain untouched.
export function quote(
  world: World,
  city: City,
  input: unknown,
): Quote | { ok: false; reason: string } {
  if (!isPlan(input)) return reject("invalid plan shape");
  const opening = world.year + 1;
  if (opening > 100) return reject("match over");
  if (
    input.kind === "plan" &&
    input.acceptOffer !== undefined &&
    !acceptedOffer(world, city, input.acceptOffer)
  )
    return reject("offer unavailable or required research incomplete");
  if (
    input.kind === "plan" &&
    input.budgets !== "auto" &&
    Object.values(input.budgets).reduce((a, b) => a + b, 0) > 10000
  )
    return reject("budget shares exceed 100%");
  return assess(world, city, input.kind === "plan" ? canonical(input.orders, world) : []);
}

function openingCosts(city: City, opening: number, pay: number) {
  const live = city.pacts.filter((p) => p.start <= opening && p.end >= opening);
  // Quote the same endpoints that will be present after commissioning.
  let upkeep = city.assets.reduce((sum, item) => {
    if (
      item.condition === 0 ||
      item.privateUntil >= opening ||
      (item.kind === "rail_pact" && !live.some((p) => p.id === item.id))
    )
      return sum;
    return sum + bill(item, pay);
  }, 0);
  for (const pact of live) {
    if (
      pact.kind === "rail_pact" &&
      pact.start === opening &&
      !city.assets.some((a) => a.id === pact.id)
    ) {
      const station = city.assets.find((a) => a.id === pact.station);
      if (station) upkeep += bill(createAsset(pact.id, "rail_pact", station.ward), pay);
    }
  }
  const imports = live.filter((p) => p.kind === "care_pact").length * CREDIT;
  return { upkeep, imports };
}

function assess(
  world: World,
  city: City,
  orders: Order[],
  cached?: ReturnType<typeof openingCosts>,
  grid?: ReturnType<typeof gridIndex>,
): Quote | { ok: false; reason: string } {
  const opening = world.year + 1;
  const placementError = placeOrders(city, orders, grid);
  if (placementError) return reject(placementError);
  const remaining = { ...LIMITS };
  const seen: string[] = [];
  const debt = city.arrears + (city.debt[opening] ?? 0);
  let pay = city.pay;
  let loan = 0;
  let capital = 0;
  let pacts = 0;
  let annual = 0;
  let escrow = 0;
  for (const o of orders) {
    const def = CATALOG[o.id];
    if (!def) return reject("unknown order");
    if (--remaining[def.bucket] < 0) return reject(`too many ${def.bucket} orders`);
    const key = targetKey(o);
    if (seen.includes(key)) return reject("duplicate order or conflicting target");
    seen.push(key);
    if (
      (o.id === "income_tax" && o.pct === city.incomeTax) ||
      (o.id === "employer_levy" && o.cents === city.levy) ||
      (o.id === "property_tax" && o.cents === city.propertyTax) ||
      (o.id === "public_pay" && o.pct === city.pay)
    )
      return reject(`${o.id} already in force`);
    if (o.id === "public_pay") pay = o.pct ?? pay;
    if (o.id === "study" && !availableTopics(city, opening).includes(o.topic ?? ""))
      return reject("ineligible research");
    if (o.id === "bond") {
      if (city.arrears > 0 || city.cash < debt) return reject("cannot borrow against unpaid debt");
      loan = 12 * CREDIT;
    }
    const price = cityPrice(city, o);
    if (def.annual) annual += price;
    else if (def.bucket === "emergency") escrow += price;
    else if (o.partner) pacts += price;
    else capital += price;
  }
  const error = permits(city, orders, opening) ?? markets(world, city, orders, opening);
  if (error) return reject(error);
  const { upkeep: running, imports } =
    cached && pay === city.pay ? cached : openingCosts(city, opening, pay);
  let upkeep = running;
  // Emergency work reopens a closed site before the first operating pass.
  for (const o of orders) {
    if (o.id !== "emergency_repair") continue;
    const site = city.assets.find((a) => a.id === o.asset);
    if (site?.condition === 0) upkeep += bill(site, pay);
  }
  const protectedCash = debt + imports + upkeep;
  const spendable = Math.max(0, city.cash + loan - protectedCash);
  const total = capital + pacts + annual + escrow;
  if (total > spendable) return reject("combined orders exceed available cash");
  return {
    ok: true,
    orders,
    capital,
    pacts,
    annual,
    escrow,
    loan,
    debt,
    upkeep,
    imports,
    protectedCash,
    spendable,
    total,
  };
}

type Choice = string | number | [string, string];

// Standalone offers only. Bundles can change affordability and zoning or
// compete for the same finite capacity. Reuse the semantic checks without
// parsing a schema or recomputing opening maintenance for every alternative.
export function targets(world: World, city: City): Record<string, true | Choice[]> {
  const result: Record<string, true | Choice[]> = {};
  const opening = world.year + 1;
  if (opening > 100) return result;
  const costs = openingCosts(city, opening, city.pay);
  const grid = gridIndex(city);
  for (const [id, def] of Object.entries(CATALOG)) {
    if (def.requires && !city.topics.includes(def.requires)) continue;
    const choices: Choice[] = [];
    const offer = (value: Choice, args: Omit<Order, "id">) => {
      if (assess(world, city, [{ id, ...args }], costs, grid).ok) choices.push(value);
    };
    const target = def.target;
    switch (target) {
      case "city":
        if (assess(world, city, [{ id }], costs).ok) result[id] = true;
        break;
      case "site":
      case "ward":
        for (const ward of WARDS) offer(ward, { ward });
        break;
      case "zone":
        for (const ward of WARDS)
          for (const use of fields.zone.use.enum) offer([ward, use], { ward, use });
        break;
      case "route":
        for (const [i, from] of WARDS.entries())
          for (const to of WARDS.slice(i + 1)) offer([from, to], { from, to });
        break;
      case "partner":
        for (const { seat } of world.cities) offer(seat, { partner: seat });
        break;
      case "care":
        for (const { seat } of world.cities)
          for (const service of fields.care.service.enum)
            offer([seat, service], { partner: seat, service });
        break;
      case "asset":
        for (const item of city.assets)
          if (allowedAsset(city, item, id, opening)) offer(item.id, { asset: item.id });
        break;
      case "topic":
        for (const topic of fields.topic.topic.enum) offer(topic, { topic });
        break;
      case "income":
      case "pay":
        for (const pct of fields[target].pct.enum) offer(pct, { pct });
        break;
      case "levy":
      case "property":
        for (const cents of fields[target].cents.enum) offer(cents, { cents });
        break;
    }
    if (choices.length) result[id] = choices;
  }
  return result;
}
