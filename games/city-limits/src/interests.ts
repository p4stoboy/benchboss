import { type City, type World, draw, required } from "./model";
import { type Sponsor, sponsors } from "./sponsors";

export interface Offer {
  id: string;
  kind: string;
  name: string;
  requires: string | null;
  start: number;
  end: number;
  terms: string;
  cost: number;
  maxRevenue: number;
}

function exchange(t: Sponsor["terms"]): string {
  if (t.type === "compute")
    return `Request ${t.units} power after schools and before transit. Earn ${t.price} cents per unit delivered. Generation and imports carry their usual costs.`;
  const site = t.site.replaceAll("_", " ");
  switch (t.type) {
    case "demand":
      return `Pay ${t.cost} cents for ${t.units} additional ${site} orders before capacity, power and hiring limits.`;
    case "delivery":
      return `Pay ${t.cost} cents and earn ${t.price} cents per ${site} unit used, up to ${t.cap} units.`;
    case "lease":
      return `Withhold 1 in ${t.divisor} operable ${site} places per site, up to ${t.cap} citywide. Earn ${t.price} cents each.`;
    case "expand":
      return `Pay ${t.cost} cents to add 1/${t.divisor} of each site's usable ${site} capacity, up to ${t.cap} extra units before dispatch.`;
  }
}

function publish({ kind, name, requires, terms }: Sponsor, start: number): Offer {
  return {
    id: `${start}-${kind}`,
    kind,
    name,
    requires,
    start,
    end: start + 4,
    terms: `Annual terms. ${exchange(terms)}`,
    cost: terms.cost,
    maxRevenue:
      "price" in terms ? terms.price * (terms.type === "compute" ? terms.units : terms.cap) : 0,
  };
}

// Neither the roster nor anyone's research or pending decisions affect
// publication. Draw a company separately from the chance of a quiet term.
export function offersFor(world: Pick<World, "year" | "seed">): Offer[] {
  const start = world.year + 1;
  if (start > 96 || start % 5 !== 1 || draw(world.seed, start, 150, 0) % 2) return [];
  const pool = sponsors.filter((s) => s.first <= start && start <= s.last);
  const choice = pool[draw(world.seed, start, 151, 0) % pool.length];
  return choice ? [publish(choice, start)] : [];
}

export function eligible(city: City, offer: Offer): boolean {
  return offer.requires === null || city.topics.includes(offer.requires);
}

export function acceptedOffer(world: World, city: City, id: string) {
  return offersFor(world).find((o) => o.id === id && eligible(city, o));
}

export function activeTerms(city: City, year: number) {
  const c = city.contract;
  if (!c || year < c.start || year > c.end) return;
  return required(sponsors.find((s) => s.kind === c.kind)).terms;
}

// Annual staffing reconstructs potential. Never compound a lease or expansion
// and never edit the permanent capacity or the underlying crew schedule.
export function applyContract(city: City, year: number): void {
  const t = activeTerms(city, year);
  if (t?.type !== "expand" && t?.type !== "lease") return;
  let units = 0;
  for (const a of city.assets) {
    if (a.kind !== t.site) continue;
    const change = Math.min(t.cap - units, Math.floor(a.potential / t.divisor));
    a.potential += t.type === "expand" ? change : -change;
    a.slots = a.potential;
    units += change;
    if (units === t.cap) break;
  }
  if (t.type === "lease") city.ledger.privateRevenue = units * t.price;
}

export function settleContract(city: City, year: number): void {
  const t = activeTerms(city, year);
  if (!t) return;
  city.ledger.privateCost = t.cost;
  if (t.type === "delivery") {
    const units = city.assets.reduce((sum, a) => sum + (a.kind === t.site ? a.used : 0), 0);
    city.ledger.privateRevenue = Math.min(t.cap, units) * t.price;
  }
}
