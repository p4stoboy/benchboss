import type { SeatId } from "@benchboss/core";
import type { CivicStats } from "./civic";
import type { HappinessPoints } from "./happiness";
import type { Offer } from "./interests";
import type { FoundingSite, Point, Region } from "./region";
export const WARDS = ["Centre", "Works", "Heights", "Harbour"] as const;
export const DEPARTMENTS = [
  "housing",
  "health",
  "education",
  "transport",
  "utilities",
  "economy",
  "safety",
  "culture",
] as const;
export type Department = (typeof DEPARTMENTS)[number];
export type Budgets = "auto" | Record<Department, number>;
export const CREDIT = 25000;
export const RETAIL_ORDER = 1000;
export interface Order {
  id: string;
  x?: number;
  y?: number;
  start?: Point;
  end?: Point;
  ward?: string;
  from?: string;
  to?: string;
  asset?: string;
  topic?: string;
  partner?: string;
  service?: "clinic" | "school";
  use?: string;
  pct?: number;
  cents?: number;
}
export type Plan =
  | { kind: "caretaker" }
  | {
      kind: "plan";
      orders: Order[];
      budgets: Budgets;
      message: string;
      diary?: string;
      acceptOffer?: string;
    };
export interface Person {
  id: number;
  age: number;
  skill: number;
  school: number;
  // Work city and ward are -1 when unemployed. Pay, tax, fares in cents.
  job: number;
  workplace: number;
  wage: number;
  tax: number;
  fare: number;
  commuteFare: number;
  absent: boolean;
  trained: boolean;
  educated: boolean;
  treated: boolean;
  mobile: boolean;
  safe: boolean;
  culture: boolean;
  cared: boolean;
}
export interface Household {
  id: number;
  members: Person[];
  ward: number;
  home: "market" | "public" | "none";
  tenure: number;
  serviced: boolean;
  water: boolean;
  income: number;
  rent: number;
  gap: number;
  stress: boolean;
  affordable: boolean;
}
export interface Ward {
  civic: CivicStats;
  accessible: boolean;
  traffic: number;
  landValue: number;
  id: number;
  zone: string;
  sites: number;
  rent: number;
  market: number;
  supported: number;
  protectedMarket: number;
  protectedPublic: number;
  servicedMarket: number;
  servicedPublic: number;
  clean: boolean;
  air: number;
  noise: number;
  // Three-year trailing indicator vectors, previous-year percentages for triggers
  history: number[][];
  utilityPct: number;
  waterPct: number;
  healthPct: number;
}
export function marketRent(city: City, ward: Ward) {
  return ward.rent + ward.landValue + Math.floor(city.propertyTax / 2);
}
// A lease above staffed capacity belongs to the incumbent. A death or
// move cannot turn that protection into a vacancy or reduce market rent.
export function lettable(ward: Ward): Ward {
  if (!ward.protectedMarket && !ward.protectedPublic) return ward;
  const market = ward.market - ward.protectedMarket;
  const supported = ward.supported - ward.protectedPublic;
  return {
    ...ward,
    market,
    supported,
    servicedMarket: Math.min(market, ward.servicedMarket),
    servicedPublic: Math.min(supported, ward.servicedPublic),
  };
}
export interface Asset {
  cell?: Point;
  stop?: Point;
  access: number;
  frontage: number;
  id: string;
  kind: string;
  ward: number;
  to: number;
  department: Department;
  capacity: number;
  upkeep: number;
  condition: number;
  group?: string;
  sales: number;
  surplus: number;
  reverseSlots: number;
  secondary: number;
  wear: number;
  wearRemainder: number;
  // Persistent maintenance coverage. Physical condition and funding cap it separately.
  coveragePct?: number;
  site: boolean;
  retrofit: boolean;
  infill: boolean;
  // Private until inclusive year, cash in cents. A rail endpoint names partner index and station ID.
  privateUntil: number;
  balance: number;
  partner: number;
  station: string;
  // Annual funding and operating figures. Money in cents, quantities in actual units.
  allocated: number;
  spent: number;
  crew: number;
  hires: number;
  potential: number;
  slots: number;
  used: number;
  power: number;
  // Private employment (separate from crew hires), retained through next demand pass.
  wage: number;
  orders: number;
  posts: number;
  filled: number;
  unmatched: boolean;
}
export interface Project {
  order: Order;
  opens: number;
  id: string;
}
export interface Pact {
  id: string;
  kind: "rail_pact" | "care_pact";
  partner: number;
  service?: "school" | "clinic";
  station: string;
  start: number;
  end: number;
  hold: number;
}
export interface StaffingGap {
  asset: string;
  ward: (typeof WARDS)[number];
  hiringWard: (typeof WARDS)[number];
  scheduled: number;
  eligible: number;
  hired: number;
  missed: number;
  reason: "no_skills" | "care" | "assigned" | "pay" | "funding" | "closed" | "recovery";
  contractorCost: number;
  lost: Record<string, number>;
}
export interface Ledger {
  civic: CivicStats;
  privateRevenue: number;
  privateCost: number;
  servicedResidents: number;
  growthGrant: number;
  localEssentials: number;
  ageBands: number[];
  deathBands: number[];
  direct: number[];
  stayed: number;
  blocked: number;
  open: number;
  debtPaid: number;
  due: number;
  capital: number;
  loan: number;
  held: number;
  upkeep: number;
  operating: number;
  // Included in operating. Substitutes never enter the resident labour market.
  contractorCost: number;
  staffing: StaffingGap[];
  incomeTax: number;
  levies: number;
  propertyTax: number;
  programs: number;
  imports: number;
  exports: number;
  awards: number;
  recurring: number;
  obligations: number;
  jobs: number;
  commuters: number;
  railFares: number;
  localFares: number;
  power: number;
  demand: number;
  water: number;
  births: number;
  deaths: number;
  incoming: number;
  outgoing: number;
  arrivals: number;
  departures: number;
}
export interface City {
  location: FoundingSite;
  diary: { year: number; text: string }[];
  contract: Offer | null;
  id: number;
  seat: SeatId;
  wards: Ward[];
  households: Household[];
  assets: Asset[];
  cash: number;
  arrears: number;
  debt: number[];
  tail: number;
  ledger: Ledger;
  budgets: Budgets;
  incomeTax: number;
  levy: number;
  propertyTax: number;
  pay: number;
  topics: string[];
  projects: Project[];
  pacts: Pact[];
  orders: Order[];
  message: string;
  active: Order[];
  emergency: Order[];
  escrow: Order[];
  opened: number;
  spending: number;
  retail: number;
  factories: number;
  offices: number;
  wins: number;
  baseline: number;
  initialJobs: number;
  score: number;
  averageHappiness: number | null;
  happinessPoints: HappinessPoints;
  ratings: number[];
}
export interface World {
  region: Region;
  seed: number;
  year: number;
  cities: City[];
  pool: number;
  nextId: number;
}
export function rate(served: number, demand: number): number {
  return demand <= 0 ? 0 : Math.min(10000, Math.floor((10000 * served) / demand));
}
export function draw(seed: number, year: number, channel: number, id: number, index = 0): number {
  let x =
    seed ^
    Math.imul(year, 0x9e3779b1) ^
    Math.imul(channel, 0x85ebca77) ^
    Math.imul(id, 0xc2b2ae3d) ^
    Math.imul(index, 0x27d4eb2f);
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
export function split(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum) return weights.map(() => 0);
  const out = weights.map((w) => Math.floor((total * w) / sum));
  const left = total - out.reduce((a, b) => a + b, 0);
  if (left)
    for (const i of weights
      .map((_, i) => i)
      .sort(
        (a, b) => ((total * required(weights[b])) % sum) - ((total * required(weights[a])) % sum),
      )
      .slice(0, left))
      out[i] = required(out[i]) + 1;
  return out;
}
export function required<T>(value: T | undefined): T {
  if (value === undefined) throw Error("missing simulation entry");
  return value;
}
