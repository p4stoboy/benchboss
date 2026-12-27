import { CATALOG } from "../src/catalog";
import {
  CREDIT,
  type City,
  type Order,
  type Plan,
  WARDS,
  type World,
  required,
} from "../src/model";
import { quote } from "../src/plans";
export const strategies = [
  "caretaker",
  "growth",
  "industry",
  "services",
  "green",
  "transit",
  "austerity",
  "balanced",
] as const;
export type Strategy = (typeof strategies)[number];

const cycle: Record<Exclude<Strategy, "caretaker">, string[]> = {
  growth: [
    "flats",
    "substation",
    "waterworks",
    "sewers",
    "public_homes",
    "childcare",
    "solar",
    "tower",
    "infill",
    "shops",
    "welcome",
  ],
  industry: [
    "factory",
    "freight_yard",
    "office",
    "substation",
    "solar",
    "research_park",
    "college",
    "retrofit",
    "factory",
    "shops",
  ],
  services: [
    "clinic",
    "school",
    "elder_care",
    "childcare",
    "hospital",
    "college",
    "police_station",
    "fire_station",
    "library",
    "solar",
  ],
  green: [
    "solar",
    "retrofit",
    "park",
    "retrofit",
    "cycleway",
    "sewers",
    "waterworks",
    "solar",
    "substation",
    "library",
  ],
  transit: [
    "cycleway",
    "station",
    "metro",
    "bus",
    "station",
    "office",
    "college",
    "flats",
    "substation",
    "solar",
  ],
  austerity: ["park", "cycleway", "shops", "solar", "infill", "flats"],
  balanced: [
    "park",
    "clinic",
    "cycleway",
    "solar",
    "school",
    "childcare",
    "elder_care",
    "office",
    "retrofit",
    "substation",
    "waterworks",
    "sewers",
    "flats",
    "college",
  ],
};
const studies: Record<Exclude<Strategy, "caretaker">, string[]> = {
  growth: ["Energy", "Planning", "High rise", "Skills", "Medicine", "Transit"],
  industry: ["Logistics", "Energy", "Skills", "Applied science", "Efficiency", "Apprenticeships"],
  services: ["Skills", "Medicine", "Energy", "Logistics", "Coordination", "Planning"],
  green: ["Energy", "Logistics", "Efficiency", "Planning", "Transit", "Skills"],
  transit: ["Planning", "Transit", "Skills", "Energy", "Logistics", "Apprenticeships"],
  austerity: ["Energy", "Planning"],
  balanced: ["Energy", "Planning", "Transit", "Skills", "Logistics", "Efficiency"],
};

// Keep taxes low, borrow at opening and recruit where services have room.
// Alternate expansion with jobs and services. Skip housing in soft markets.
const managedGrowth = [
  "office",
  "public_homes",
  "school",
  "clinic",
  "childcare",
  "shops",
  "infill",
  "park",
  "solar",
  "fire_station",
  "police_station",
  "office",
  "infill",
  "substation",
  "retrofit",
  "factory",
  "clinic",
  "cycleway",
  "school",
  "park",
  "retrofit",
  "waterworks",
  "sewers",
  "solar",
];

// Scripted fixtures only. Candidates are checked against the same opening quote
// as a submitted plan. No script reads another player's pending commitment.
export function strategy(
  world: World,
  c: City,
  name: Strategy,
  cautious = false,
  managed = true,
): Plan {
  if (name === "caretaker") return { kind: "caretaker" };
  const turn = world.year / 5;
  const orders: Order[] = [];
  const plan = { kind: "plan", budgets: "auto", message: "", orders } as const;
  const add = (o: Order, reserve = 0) => {
    const q = quote(world, c, { ...plan, orders: [...orders, o] });
    if (!q.ok || (q.total && q.spendable - q.total < reserve * CREDIT)) return false;
    orders.push(o);
    return true;
  };
  const isManaged = managed && name === "growth";
  const names = isManaged ? managedGrowth : cycle[name];
  const tax =
    name === "growth" || name === "austerity"
      ? 8
      : name === "services" || name === "transit"
        ? 12
        : 10;
  if (c.incomeTax !== tax) add({ id: "income_tax", pct: tax });
  if (name === "industry" && c.levy !== 50) add({ id: "employer_levy", cents: 50 });
  if (name === "services" && c.propertyTax === 0) add({ id: "property_tax", cents: 25 });
  if (name === "austerity" && c.pay !== 90) add({ id: "public_pay", pct: 90 });
  if (name === "growth" && turn === 0) add({ id: "bond" });
  const topics = isManaged ? ["Energy", "Planning", "Logistics", "Efficiency"] : studies[name];
  const topic = topics.find((t) => !c.topics.includes(t));
  if (topic) add({ id: "study", topic });
  const cashBuffer =
    cautious || name === "austerity" ? 10 : isManaged ? 5 : name === "balanced" ? 3 : 1;
  const has = (id: string) => c.assets.some((a) => a.kind === id);
  const wards = Array.from({ length: 4 }, (_, i) => required([2, 1, 3, 0][(i + turn) % 4]));
  const loc = (i: number) => required(WARDS[i]);
  if (name === "industry") add({ id: "export_bid" });
  if (name === "green" && has("substation")) add({ id: "power_offer" });
  if (name === "growth" && c.ledger.demand > c.ledger.power) add({ id: "power_order" });
  if (name === "services" || name === "balanced" || name === "transit") {
    const pair = world.cities[c.id % 2 === 0 ? c.id + 1 : c.id - 1];
    if (pair) {
      if (name !== "services") add({ id: "rail_pact", partner: pair.seat }, cashBuffer);
      if (name !== "transit")
        add({ id: "care_pact", service: "clinic", partner: pair.seat }, cashBuffer);
    }
  }
  if (name === "services") add({ id: "welfare" }, cashBuffer);
  if (name === "growth") {
    const target = isManaged
      ? wards.find((w) => {
          const ward = required(c.wards[w]);
          return (
            ward.rent <= 300 &&
            (ward.utilityPct === -1 || ward.utilityPct >= 95) &&
            (ward.healthPct === -1 || ward.healthPct >= 75)
          );
        })
      : wards[0];
    if (target !== undefined) add({ id: "welcome", ward: loc(target) }, cashBuffer);
  }
  if (name === "transit" && c.ledger.commuters > 0) {
    const bus = c.assets.find((a) => a.kind === "bus" && a.used > 0);
    if (bus) add({ id: "fare_relief", asset: bus.id }, cashBuffer);
  }
  const repair = c.assets
    .filter((a) => a.condition < 85 && a.upkeep > 0)
    .sort((a, b) => a.condition - b.condition);
  for (const a of repair.slice(0, 2)) add({ id: "renew", asset: a.id });
  // Take at most three new works. Limit new upkeep to the previous annual surplus.
  const margin = c.ledger.recurring - c.ledger.obligations;
  let works = 0;
  const build = (kind: string, w: number) => {
    if (isManaged && (kind === "public_homes" || kind === "infill")) {
      const ward = required(c.wards[w]);
      if (
        ward.rent < 300 ||
        ward.market + ward.supported > ward.servicedMarket + ward.servicedPublic
      )
        return false;
    }
    const from = loc(w);
    const to = loc((w + (kind === "metro" ? 2 : 1)) % 4);
    if (["bus", "metro", "cycleway"].includes(kind)) return add({ id: kind, from, to }, cashBuffer);
    if (["retrofit", "infill"].includes(kind)) {
      const target = c.assets.find(
        (a) =>
          a.ward === w &&
          (kind === "retrofit"
            ? ["factory", "gas_plant"].includes(a.kind) && !a.retrofit
            : a.kind === "flats" && !a.infill),
      );
      return target ? add({ id: kind, asset: target.id }, cashBuffer) : false;
    }
    return add({ id: kind, ward: from }, cashBuffer);
  };
  const headroom = turn === 0 ? 2 : Math.max(0, Math.floor(margin / CREDIT) - (cautious ? 3 : 0));
  const candidates = Array.from({ length: 5 }, (_, i) =>
    required(names[(turn * 3 + i) % names.length]),
  );
  if (c.ledger.demand > c.ledger.power) candidates.unshift("solar");
  if (name === "balanced" && turn === 3) candidates.unshift("station");
  let spent = 0;
  for (const kind of candidates) {
    if (works >= (name === "austerity" ? 1 : 3)) break;
    const upkeep = required(CATALOG[kind]).upkeep;
    if (upkeep && spent + upkeep > headroom) continue;
    if (kind === "welcome") continue;
    const priority = wards
      .slice()
      .sort(
        (a, b) =>
          c.assets.filter((x) => x.kind === kind && x.ward === a).length -
          c.assets.filter((x) => x.kind === kind && x.ward === b).length,
      );
    if (priority.some((i) => build(kind, i))) {
      works++;
      spent += upkeep;
    }
  }
  if (name === "balanced" || name === "services") {
    const worst = c.wards.slice().sort((a, b) => a.healthPct - b.healthPct)[0];
    if (worst && worst.healthPct >= 0 && worst.healthPct < 70)
      add({ id: "field_clinic", ward: loc(worst.id) }, cashBuffer);
  }
  return plan;
}
