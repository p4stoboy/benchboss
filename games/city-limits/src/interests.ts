import { type City, RETAIL_ORDER, type World, draw, required } from "./model";

const sponsors = [
  {
    kind: "market",
    name: "Traders' Guild",
    site: "shops",
    first: 1,
    last: 40,
    cost: 6000,
    orders: 60,
  },
  {
    kind: "freight",
    name: "Foundry Freight",
    site: "factory",
    first: 1,
    last: 65,
    cost: 9600,
    cap: 300,
    price: 60,
  },
  {
    kind: "clinic",
    name: "Meridian Health",
    site: "clinic",
    first: 16,
    last: 100,
    cost: 0,
    cap: 120,
    share: 20,
    price: 100,
  },
  {
    kind: "grid",
    name: "Reserve Power",
    site: "gas_plant",
    first: 36,
    last: 100,
    cost: 0,
    cap: 250,
    share: 10,
    price: 50,
  },
  {
    kind: "solar",
    name: "Solstice Storage",
    site: "solar",
    first: 51,
    last: 100,
    cost: 5000,
    cap: 120,
    share: 4,
  },
] as const;
type Sponsor = (typeof sponsors)[number];

export interface Offer {
  id: string;
  kind: Sponsor["kind"];
  name: string;
  start: number;
  end: number;
  terms: string;
  cost: number;
  maxRevenue: number;
}

function exchange(s: Sponsor): string {
  switch (s.kind) {
    case "market":
      return `Pay ${s.cost} cents for ${s.orders} additional shop orders before capacity limits.`;
    case "freight":
      return `Pay ${s.cost} cents and earn ${s.price} cents per filled factory job, up to ${s.cap} jobs.`;
    case "clinic":
    case "grid": {
      const unit = s.kind === "clinic" ? "staffed clinic places" : "operable gas units";
      return `Withhold 1 in ${s.share} ${unit} per site from city use, up to ${s.cap} citywide, for ${s.price} cents each.`;
    }
    case "solar":
      return `Pay ${s.cost} cents to add 1/${s.share} of each solar plant's usable capacity, up to ${s.cap} extra units citywide.`;
  }
}

// Quotation sees the checkpoint with an empty roster. Resolution sees
// restored households. Neither eligibility nor the draw depends on them.
export function offerFor(world: World, city: City): Offer | null {
  const start = world.year + 1;
  if (start > 96 || start % 5 !== 1 || draw(world.seed, start, 150, city.id) % 4 === 0) return null;
  const eligible = sponsors.filter(
    (s) =>
      s.first <= start &&
      s.last >= start &&
      city.assets.some((a) => a.kind === s.site && a.condition > 0),
  );
  if (!eligible.length) return null;
  const s = required(eligible[draw(world.seed, start, 151, city.id) % eligible.length]);
  return {
    id: `${city.id}-${start}-${s.kind}`,
    kind: s.kind,
    name: s.name,
    start,
    end: start + 4,
    terms: `Annual terms. ${exchange(s)}`,
    cost: s.cost,
    maxRevenue: "price" in s ? s.price * s.cap : 0,
  };
}

function active(city: City, year: number) {
  const c = city.contract;
  if (!c || year < c.start || year > c.end) return;
  return required(sponsors.find((s) => s.kind === c.kind));
}

// Staff recalculates potential each year. Dispatch sees only the city's
// retained capacity. No changes persist in the underlying asset.
export function applyContract(city: City, year: number): void {
  const s = active(city, year);
  if (!s || s.kind === "freight") return;
  if (s.kind === "market") {
    city.spending += s.orders * RETAIL_ORDER;
    return;
  }
  let units = 0;
  for (const a of city.assets) {
    if (a.kind !== s.site) continue;
    const change = Math.min(s.cap - units, Math.floor(a.potential / s.share));
    a.potential += s.kind === "solar" ? change : -change;
    a.slots = a.potential;
    units += change;
    if (units === s.cap) break;
  }
  if (s.kind !== "solar") city.ledger.privateRevenue = units * s.price;
}

export function settleContract(city: City, year: number): void {
  const s = active(city, year);
  if (!s) return;
  city.ledger.privateCost = s.cost;
  if (s.kind === "freight") city.ledger.privateRevenue = Math.min(s.cap, city.factories) * s.price;
}
