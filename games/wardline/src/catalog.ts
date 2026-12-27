import type { Department } from "./model";

export const LIMITS = { works: 6, policy: 4, study: 1, trade: 3, emergency: 2 };
export type Bucket = keyof typeof LIMITS;
export type Target =
  | "site"
  | "route"
  | "asset"
  | "city"
  | "ward"
  | "topic"
  | "partner"
  | "care"
  | "zone"
  | "income"
  | "levy"
  | "property"
  | "pay";

export interface Definition {
  bucket: Bucket;
  target: Target;
  department: Department;
  price: number;
  annual: boolean;
  delay: number;
  upkeep: number;
  capacity: number;
  secondary?: number;
  requires?: string;
  zone?: string;
}

export const TOPICS: Record<string, { price: number; parents: string[] }> = {
  Planning: { price: 3, parents: [] },
  Skills: { price: 3, parents: [] },
  Logistics: { price: 3, parents: [] },
  Energy: { price: 3, parents: [] },
  Transit: { price: 4, parents: ["Planning"] },
  Medicine: { price: 4, parents: ["Skills"] },
  "High rise": { price: 5, parents: ["Planning", "Energy"] },
  "Applied science": { price: 6, parents: ["Skills", "Energy"] },
  Coordination: { price: 4, parents: ["Logistics"] },
  Efficiency: { price: 5, parents: ["Logistics", "Energy"] },
  Events: { price: 4, parents: ["Planning", "Logistics"] },
  Apprenticeships: { price: 5, parents: ["Skills", "Logistics"] },
};

// Prices and upkeep are municipal credits. Capacities are actual annual slots.
function work(
  department: Department,
  price: number,
  upkeep: number,
  capacity: number,
  options: Partial<Pick<Definition, "delay" | "requires" | "target" | "zone" | "secondary">> = {},
): Definition {
  return {
    bucket: "works",
    department,
    price,
    upkeep,
    capacity,
    target: "site",
    delay: 1,
    annual: false,
    ...options,
  };
}

function instruction(
  bucket: Exclude<Bucket, "works">,
  department: Department,
  target: Target,
  price: number,
  options: Partial<Pick<Definition, "delay" | "capacity" | "annual" | "upkeep">> = {},
): Definition {
  return {
    bucket,
    department,
    target,
    price,
    delay: 0,
    annual: false,
    upkeep: 0,
    capacity: 0,
    ...options,
  };
}

// Declaration order is also the funding priority for annual instructions.
export const CATALOG: Record<string, Definition> = {
  flats: work("housing", 4, 0, 100, { zone: "residential" }),
  public_homes: work("housing", 5, 0.5, 100, { zone: "residential" }),
  infill: work("housing", 3, 0, 60, { target: "asset", requires: "Planning", zone: "residential" }),
  convert: work("housing", 5, 0, 140, {
    target: "asset",
    requires: "Planning",
    zone: "residential",
  }),
  tower: work("housing", 9, 0.5, 240, { delay: 2, requires: "High rise", zone: "residential" }),
  shops: work("economy", 3, 0, 80, { zone: "commercial" }),
  factory: work("economy", 5, 0, 160, { zone: "industrial" }),
  office: work("economy", 6, 0, 120, { zone: "commercial" }),
  research_park: work("economy", 9, 1, 200, {
    delay: 2,
    requires: "Applied science",
    zone: "commercial",
  }),
  freight_yard: work("economy", 5, 0.5, 160, { requires: "Logistics", zone: "industrial" }),
  road: work("transport", 1, 0.1, 1),
  bus: work("transport", 3, 0.5, 120, { target: "route" }),
  metro: work("transport", 8, 1, 320, { target: "route", delay: 2, requires: "Transit" }),
  cycleway: work("transport", 3, 0.1, 60, { target: "route" }),
  station: work("transport", 3, 0.5, 120, { requires: "Transit" }),
  childcare: work("health", 3, 1, 80),
  elder_care: work("health", 5, 1, 120),
  clinic: work("health", 4, 1, 120),
  hospital: work("health", 9, 2, 360, { delay: 2, requires: "Medicine" }),
  school: work("education", 4, 1, 80),
  college: work("education", 6, 1, 40, { delay: 2, requires: "Skills" }),
  fire_station: work("safety", 4, 1, 160),
  dispatch: work("safety", 4, 1, 160, { requires: "Coordination" }),
  library: work("culture", 3, 1, 80, { secondary: 20 }),
  arts_hall: work("culture", 5, 1, 180),
  park: work("culture", 3, 0.1, 80),
  arena: work("culture", 8, 2, 320, { delay: 2, requires: "Events" }),
  substation: work("utilities", 4, 0.5, 160),
  gas_plant: work("utilities", 5, 1, 240, { zone: "industrial" }),
  solar: work("utilities", 6, 0.2, 160, { requires: "Energy" }),
  waterworks: work("utilities", 4, 0.5, 160),
  sewers: work("utilities", 4, 0.5, 200),
  retrofit: work("utilities", 4, 0, 0, { target: "asset", requires: "Efficiency" }),
  police_station: work("safety", 4, 1, 160),
  renew: work("economy", 2, 0, 0, { target: "asset" }),
  retire: work("economy", 1, 0, 0, { target: "asset" }),

  income_tax: instruction("policy", "economy", "income", 0),
  employer_levy: instruction("policy", "economy", "levy", 0),
  property_tax: instruction("policy", "housing", "property", 0),
  public_pay: instruction("policy", "economy", "pay", 0),
  zone: instruction("policy", "housing", "zone", 0),
  welfare: instruction("policy", "health", "city", 2, { annual: true }),
  rent_aid: instruction("policy", "housing", "ward", 2, { annual: true, capacity: 60 }),
  overtime: instruction("policy", "health", "asset", 2, { annual: true, capacity: 60 }),
  fare_relief: instruction("policy", "transport", "asset", 0, { annual: true }),
  job_fair: instruction("policy", "education", "ward", 2, { annual: true, capacity: 20 }),
  industry_subsidy: instruction("policy", "economy", "ward", 1, { annual: true }),
  welcome: instruction("policy", "housing", "ward", 1, { annual: true }),
  community_outreach: instruction("policy", "safety", "ward", 1, { annual: true }),
  privatise: instruction("policy", "transport", "asset", 0),
  bond: instruction("policy", "economy", "city", 0),

  power_order: instruction("trade", "utilities", "city", 3, { annual: true, capacity: 120 }),
  power_offer: instruction("trade", "utilities", "city", 0, { annual: true, capacity: 120 }),
  rail_pact: instruction("trade", "transport", "partner", 1, {
    delay: 1,
    capacity: 120,
    upkeep: 0.5,
  }),
  care_pact: instruction("trade", "health", "care", 1, { delay: 1, capacity: 40 }),
  export_bid: instruction("trade", "economy", "city", 1, { annual: true }),

  study: instruction("study", "education", "topic", 0, { delay: 1 }),

  emergency_repair: instruction("emergency", "economy", "asset", 3, { capacity: 40 }),
  backup_power: instruction("emergency", "utilities", "ward", 2, { capacity: 80 }),
  water_delivery: instruction("emergency", "utilities", "ward", 2, { capacity: 80 }),
  field_clinic: instruction("emergency", "health", "ward", 3, { capacity: 80 }),
};
