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

// Keep single-mayor runs paired with the field they were designed against.
export type PolicySet =
  | "classic"
  | "managed"
  | "revised"
  | "transit-only"
  | "services-only"
  | "responsive"
  | "balanced-alone"
  | "services-alone"
  | "adaptive"
  | "transit-alone"
  | "growth-alone"
  | "industry-alone";

const adaptiveWorks = {
  growth: [
    "school",
    "office",
    "factory",
    "clinic",
    "park",
    "cycleway",
    "substation",
    "sewers",
    "waterworks",
    "public_homes",
    "solar",
    "office",
    "infill",
    "elder_care",
    "retrofit",
    "park",
    "cycleway",
    "shops",
    "office",
    "school",
    "solar",
    "clinic",
    "retrofit",
    "childcare",
  ],
  industry: [
    "factory",
    "office",
    "school",
    "freight_yard",
    "solar",
    "shops",
    "college",
    "park",
    "clinic",
    "research_park",
    "office",
    "retrofit",
    "college",
    "fire_station",
    "solar",
    "retrofit",
    "school",
    "park",
    "clinic",
    "substation",
    "cycleway",
    "office",
    "solar",
    "retrofit",
  ],
};

// Swap school and park in Balanced's opening works rotation.
const balancedWorks = ["school", "clinic", "cycleway", "solar", "park", ...cycle.balanced.slice(5)];

// Indices in the rolling ward history (see population.measures).
const serviceCoverage: Partial<Record<string, number>> = {
  clinic: 2,
  school: 3,
  childcare: 10,
  elder_care: 12,
};
const revised = {
  transit: {
    studies: ["Planning", "Transit", "Energy", "Skills", "Logistics", "Efficiency"],
    works: [
      "cycleway",
      "school",
      "office",
      "bus",
      "clinic",
      "cycleway",
      "metro",
      "park",
      "office",
      "solar",
      "substation",
      "flats",
      "retrofit",
      "metro",
      "cycleway",
      "elder_care",
      "retrofit",
      "bus",
      "substation",
      "shops",
      "park",
      "solar",
      "college",
      "clinic",
    ],
  },
  services: {
    studies: ["Skills", "Medicine", "Energy", "Logistics", "Coordination"],
    works: [
      "school",
      "clinic",
      "park",
      "childcare",
      "solar",
      "shops",
      "fire_station",
      "police_station",
      "park",
      "college",
      "elder_care",
      "school",
      "office",
      "clinic",
      "hospital",
      "library",
      "dispatch",
      "solar",
      "childcare",
      "cycleway",
      "office",
      "elder_care",
      "park",
      "cycleway",
    ],
  },
};

// Rail intentions are voluntary messages from the last settled plan.
const railInterest = "Looking for a rail partner.";
const railStation = "Our station is available for a rail pact.";

// Scripted fixtures only. Candidates are checked against the same opening quote
// as a submitted plan. No script reads another player's pending commitment.
export function strategy(
  world: World,
  c: City,
  name: Strategy,
  cautious = false,
  policies: PolicySet = "responsive",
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
  const isManaged = policies !== "classic" && name === "growth";
  // A single replacement must leave every opponent on its own baseline.
  const responsive =
    (name === "balanced" || name === "services") &&
    (policies === "responsive" || policies === `${name}-alone`);
  const adaptive =
    policies === "responsive" ||
    policies === "balanced-alone" ||
    policies === "services-alone" ||
    policies === "adaptive" ||
    policies === `${name}-alone`;
  const useRevised = policies === "revised" || adaptive || policies.endsWith("-alone");
  const specialist =
    (name === "transit" || name === "services") && (useRevised || policies === `${name}-only`)
      ? revised[name]
      : undefined;
  const development =
    adaptive && (name === "growth" || name === "industry") ? adaptiveWorks[name] : undefined;
  const names =
    responsive && name === "balanced"
      ? balancedWorks
      : (development ?? specialist?.works ?? (isManaged ? managedGrowth : cycle[name]));
  const margin = c.ledger.recurring - c.ledger.obligations;
  // Raise tax below one credit of headroom. Wait for four to return
  // to the usual rate so a small swing cannot reverse it every term.
  const stabilise =
    responsive && name === "balanced" && turn > 0 && margin < (c.incomeTax === 12 ? 4 : 1) * CREDIT;
  const tax =
    name === "growth" || name === "austerity"
      ? 8
      : name === "services" || name === "transit" || stabilise
        ? 12
        : 10;
  if (c.incomeTax !== tax) add({ id: "income_tax", pct: tax });
  if (name === "industry" && c.levy !== 50) add({ id: "employer_levy", cents: 50 });
  if (name === "services" && c.propertyTax === 0) add({ id: "property_tax", cents: 25 });
  if (name === "austerity" && c.pay !== 90) add({ id: "public_pay", pct: 90 });
  if (name === "growth" && turn === 0) add({ id: "bond" });
  const topics =
    responsive && name === "services"
      ? [...revised.services.studies, "Efficiency"]
      : (specialist?.studies ??
        (isManaged ? ["Energy", "Planning", "Logistics", "Efficiency"] : studies[name]));
  const topic = topics.find((t) => !c.topics.includes(t));
  if (topic) add({ id: "study", topic });
  let cashBuffer = 1;
  if (cautious || name === "austerity") cashBuffer = 10;
  else if (specialist) cashBuffer = 4;
  else if (adaptive && name === "industry") cashBuffer = 4;
  else if (isManaged) cashBuffer = 5;
  else if (name === "balanced") cashBuffer = 3;
  const has = (id: string) => c.assets.some((a) => a.kind === id);
  const wards = Array.from({ length: 4 }, (_, i) => required([2, 1, 3, 0][(i + turn) % 4]));
  const loc = (i: number) => required(WARDS[i]);
  if (name === "industry") add({ id: "export_bid" });
  if (name === "green" && has("substation")) add({ id: "power_offer" });
  if (name === "growth" && c.ledger.demand > c.ledger.power) add({ id: "power_order" });
  const pair = world.cities[c.id % 2 === 0 ? c.id + 1 : c.id - 1];
  if (name === "services" || name === "balanced" || name === "transit") {
    if (pair) {
      if (name !== "services") add({ id: "rail_pact", partner: pair.seat }, cashBuffer);
      if (name !== "transit")
        add({ id: "care_pact", service: "clinic", partner: pair.seat }, cashBuffer);
    }
  }
  // A five-year welfare commitment should not crowd out the schools
  // and clinics needed by new families. Cover next year's operating risk.
  if (name === "services" && (!specialist || (turn > 0 && margin >= 2 * CREDIT)))
    add({ id: "welfare" }, cashBuffer);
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
  if (name === "transit" && specialist) {
    const line = c.assets
      .filter((a) => a.kind === "bus" || a.kind === "metro")
      .sort((a, b) => b.used - a.used)[0];
    if (line && line.used * 2 >= line.capacity && margin >= 3 * CREDIT)
      add({ id: "fare_relief", asset: line.id }, cashBuffer);
  } else if (name === "transit" && c.ledger.commuters > 0) {
    const bus = c.assets.find((a) => a.kind === "bus" && a.used > 0);
    if (bus) add({ id: "fare_relief", asset: bus.id }, cashBuffer);
  }
  const repair = c.assets
    .filter((a) => a.condition < 85 && a.upkeep > 0)
    .sort((a, b) => a.condition - b.condition);
  for (const a of repair.slice(0, 2)) add({ id: "renew", asset: a.id });
  // Take at most three new works. Limit new upkeep to the previous annual surplus.
  let works = 0;
  // Prefer wards where existing sites have found at least one worker.
  const shortStaffed = c.wards.map(
    ({ id }) =>
      responsive &&
      c.assets.some((a) => a.site && a.ward === id && a.condition > 0 && a.upkeep > 0 && !a.hires),
  );
  const expansion = (kind: string) => c.assets.find((a) => a.site && a.kind === kind);
  // Keep the three connections together, even when the city needs several turns to pay for them.
  const utilities = ["substation", "waterworks", "sewers"];
  const growthWard =
    adaptive && name === "growth"
      ? (expansion("substation")?.ward ??
        required(
          wards.slice().sort((a, b) => required(c.wards[b]).rent - required(c.wards[a]).rent)[0],
        ))
      : undefined;
  const build = (kind: string, w: number) => {
    if (
      growthWard !== undefined &&
      (utilities.includes(kind) || kind === "public_homes" || kind === "infill")
    ) {
      if (w !== growthWard || expansion(kind)) return false;
      if (kind === "infill" || kind === "public_homes") {
        const ready = utilities.every(
          (id) => expansion(id)?.ward === w || orders.some((o) => o.id === id && o.ward === loc(w)),
        );
        if (!ready) return false;
      }
    }
    if (
      (isManaged && (kind === "public_homes" || kind === "infill")) ||
      (responsive && kind === "flats")
    ) {
      const ward = required(c.wards[w]);
      if (
        ward.rent < 300 ||
        ward.market + ward.supported > ward.servicedMarket + ward.servicedPublic
      )
        return false;
    }
    if (adaptive && name === "industry" && kind === "freight_yard") {
      if (expansion(kind) || !c.assets.some((a) => a.kind === "factory" && a.ward === w))
        return false;
    }
    // One legacy bus already serves each adjacent pair. Screen additional
    // lines by last year's boardings against one direction of capacity.
    if (adaptive && name === "transit" && kind === "bus") {
      const next = (w + 1) % 4;
      const crowded = c.assets.some(
        (a) =>
          a.kind === "bus" &&
          a.group &&
          a.ward === w &&
          a.to === next &&
          a.used * 5 >= a.capacity * 4,
      );
      if (!crowded) return false;
    }
    const from = loc(w);
    const to = loc((w + (kind === "metro" ? 2 : 1)) % 4);
    if (["bus", "metro", "cycleway"].includes(kind)) return add({ id: kind, from, to }, cashBuffer);
    if (responsive && name === "services" && kind === "retrofit" && required(c.wards[w]).air <= 70)
      return false;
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
  if (responsive && name === "services" && c.topics.includes("Efficiency"))
    candidates.push("retrofit");
  if (c.ledger.demand > c.ledger.power) candidates.unshift("solar");
  if (name === "transit" && specialist && !has("station")) {
    if (pair?.message === railStation) candidates.unshift("station");
  }
  if (
    name === "balanced" &&
    turn === 3 &&
    (!responsive || pair?.message === railInterest || pair?.message === railStation)
  )
    candidates.unshift("station");
  let spent = 0;
  for (const kind of candidates) {
    if (works >= (name === "austerity" ? 1 : 3)) break;
    const upkeep = required(CATALOG[kind]).upkeep;
    if (upkeep && spent + upkeep > headroom) continue;
    if (kind === "welcome") continue;
    if (development) {
      if (["factory", "research_park", "shops"].includes(kind) && expansion(kind)) continue;
      if (
        name === "growth" &&
        ["school", "clinic", "elder_care"].includes(kind) &&
        c.assets.filter((a) => a.site && a.kind === kind).length >= 2
      )
        continue;
      if (name === "industry" && kind === "office" && expansion(kind)) {
        const capacity = c.assets
          .filter((a) => a.kind === "office")
          .reduce((n, a) => n + a.capacity, 0);
        if (c.offices * 5 < capacity * 4) continue;
      }
    }
    if (responsive && (kind === "fire_station" || kind === "police_station") && expansion(kind))
      continue;
    if ((specialist || responsive) && kind === "flats" && expansion(kind)) continue;
    // Direct the next service to the worst recently served ward.
    const outcome = responsive || specialist || development ? serviceCoverage[kind] : undefined;
    const priority = wards.slice().sort((a, b) => {
      if (responsive && upkeep) {
        const delta = Number(shortStaffed[a]) - Number(shortStaffed[b]);
        if (delta) return delta;
      }
      if (outcome !== undefined) {
        const last = (w: number) => c.wards[w]?.history.at(-1)?.[outcome] ?? 100;
        const delta = last(a) - last(b);
        if (delta) return delta;
      }
      return (
        c.assets.filter((x) => x.kind === kind && x.ward === a).length -
        c.assets.filter((x) => x.kind === kind && x.ward === b).length
      );
    });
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
  if ((name === "transit" || name === "balanced") && c.topics.includes("Transit"))
    return { ...plan, message: has("station") ? railStation : railInterest };
  return plan;
}
