import {
  type City,
  type Household,
  type Person,
  WARDS,
  type Ward,
  type World,
  draw,
  lettable,
  marketRent,
  required,
} from "./model";
import { connection } from "./region";
import { type Routes, reach } from "./transport";

export function resident(world: World, age: number, skill = 0): Person {
  return {
    id: world.nextId++,
    age,
    skill,
    school: Math.max(0, Math.min(age - 6, 12)),
    job: -1,
    workplace: -1,
    wage: 0,
    tax: 0,
    fare: 0,
    commuteFare: 0,
    absent: false,
    trained: false,
    educated: false,
    treated: false,
    mobile: false,
    safe: false,
    culture: false,
    cared: false,
  };
}

function household(world: World, ward: number, members: Person[]): Household {
  return {
    id: world.nextId++,
    members,
    ward,
    home: "none",
    tenure: 0,
    serviced: false,
    water: false,
    income: 0,
    rent: 0,
    gap: 0,
    stress: false,
    affordable: false,
  };
}

// Fisher-Yates with separate event channels so changing one lottery never
// advances another. Iteration order is stable by location, independent of bids.
function shuffle<T>(items: T[], seed: number, year: number, channel: number, id: number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = draw(seed, year, channel, id, i) % (i + 1);
    const x = items[j] as T;
    items[j] = items[i] as T;
    items[i] = x;
  }
  return items;
}

const ageBands = [
  [0, 5, 44],
  [6, 17, 86],
  [18, 24, 56],
  [25, 44, 169],
  [45, 64, 155],
  [65, 79, 82],
  [80, 99, 33],
] as const;

export function populate(world: World): void {
  world.pool = 1000 * world.cities.length;
  for (const city of world.cities) {
    const skills = shuffle(
      [...Array(1064).fill(0), ...Array(380).fill(1), ...Array(76).fill(2)] as number[],
      world.seed,
      0,
      100,
      city.id,
    );
    for (const ward of city.wards) {
      const adults: Person[] = [];
      const children: Person[] = [];
      for (const [lo, hi, count] of ageBands) {
        for (let i = 0; i < count; i++) {
          const age = lo + Math.floor((i * (hi - lo + 1)) / count);
          const p = resident(world, age, age >= 18 && age < 65 ? skills.pop() : 0);
          if (age < 18) children.push(p);
          else adults.push(p);
        }
      }
      const key = city.id * 4 + ward.id;
      shuffle(adults, world.seed, 0, 101, key);
      shuffle(children, world.seed, 0, 102, key);
      // Match children to one- and two-adult homes first, avoiding initial crowding.
      const homes: Household[] = [];
      for (let i = 0; i < 250; i++) {
        const members = adults.splice(-(i < 55 ? 1 : i < 200 ? 2 : 3));
        if (i < 90) members.push(...children.splice(-(i < 50 ? 1 : 2)));
        homes.push(household(world, ward.id, members));
      }
      shuffle(homes, world.seed, 0, 103, key);
      for (const [i, h] of homes.entries()) {
        h.home = i < 50 ? "public" : "market";
        h.serviced = true;
        h.water = true;
        city.households.push(h);
      }
    }
  }
}

interface Stock {
  city: City;
  ward: Ward;
  market: number;
  supported: number;
  marketRent: number;
  welcome: number;
  // 4 labour groups (ordinary, skilled, advanced and all workers) ×
  // 3 education needs (school, childcare and elder care).
  quality: number[];
}

function take(h: Household, stock: Stock, local = false) {
  h.ward = stock.ward.id;
  h.tenure = 0;
  h.serviced =
    !local ||
    (stock.supported > 0
      ? stock.ward.supported - stock.supported < stock.ward.servicedPublic
      : stock.ward.market - stock.market < stock.ward.servicedMarket);
  h.water = h.serviced;
  if (stock.supported > 0) {
    stock.supported--;
    h.home = "public";
    h.rent = Math.min(200, Math.floor((h.income * 30) / 100));
  } else {
    stock.market--;
    h.home = "market";
    h.rent = stock.marketRent;
  }
  h.affordable = h.rent * 100 <= 35 * h.income;
  h.stress = !h.affordable;
}

function room(stock: Stock, income: number): boolean {
  return stock.supported > 0 || (stock.market > 0 && stock.marketRent * 100 <= income * 35);
}

function merge(world: World, city: City, houses: Household[], nextCare: Record<number, boolean>) {
  const eligible = houses.filter(
    (h) =>
      h.stress &&
      h.members.length <= 3 &&
      h.members.filter((p) => p.age >= 18).length === 1 &&
      draw(world.seed, world.year, 104, h.id) % 100 < 5,
  );
  const waiting: Household[] = [];
  const merged: Record<number, boolean> = {};
  for (const candidate of shuffle(eligible, world.seed, world.year, 105, city.id)) {
    const match = waiting.findIndex(
      (h) => h.ward === candidate.ward && h.members.length + candidate.members.length <= 4,
    );
    if (match < 0) {
      waiting.push(candidate);
      continue;
    }
    const prior = waiting.splice(match, 1)[0];
    if (!prior) throw Error("Missing sharing partner");
    const [keep, leave] = candidate.rent < prior.rent ? [candidate, prior] : [prior, candidate];
    keep.members.push(...leave.members);
    leave.members = [];
    keep.income += leave.income;
    keep.gap = Math.min(200, keep.gap + leave.gap);
    keep.stress = keep.rent * 100 > 35 * keep.income;
    keep.affordable = !keep.stress;
    if (nextCare[leave.id]) nextCare[keep.id] = true;
    merged[keep.id] = true;
  }
  city.households = houses.filter((h) => h.members.length > 0);
  return merged;
}

function locals(
  world: World,
  city: City,
  qualities: number[][],
  nextCare: Record<number, boolean>,
) {
  const stock = city.wards.map(lettable).map(
    (ward): Stock => ({
      city,
      ward,
      market: ward.market,
      supported: ward.supported,
      marketRent: marketRent(city, ward),
      welcome: city.active.some((o) => o.id === "welcome" && o.ward === WARDS[ward.id]) ? 4 : 0,
      quality: qualities[ward.id] ?? [],
    }),
  );
  const unhoused: Household[] = [];
  for (const h of city.households) {
    const s = stock[h.ward];
    if (!s) throw Error("Missing home ward");
    if (h.home === "none") unhoused.push(h);
    else if (h.home === "public") s.supported--;
    else s.market--;
  }
  for (const s of stock) {
    s.market = Math.max(0, s.market);
    s.supported = Math.max(0, s.supported);
  }
  // Oldest outstanding housing claims precede independent moves.
  for (const h of unhoused.sort((a, b) => b.tenure - a.tenure || a.id - b.id)) {
    const s = stock[h.ward];
    if (s && s.market + s.supported > 0) take(h, s, true);
  }
  // Merging a household releases its second home only next year.
  const merged = merge(world, city, city.households, nextCare);
  const splitters: Household[] = [];
  for (const h of city.households) {
    if (
      !merged[h.id] &&
      h.members.length > 1 &&
      h.members.some(
        (p) =>
          p.age >= 18 &&
          p.age <= 34 &&
          p.job >= 0 &&
          draw(world.seed, world.year, 106, p.id) % 10 === 0,
      )
    )
      splitters.push(h);
  }
  for (const h of shuffle(splitters, world.seed, world.year, 107, city.id)) {
    const s = stock[h.ward];
    if (!s || h.members.filter((p) => p.age >= 18).length < 2) continue;
    const candidates = h.members.filter(
      (p) =>
        p.age >= 18 &&
        p.age <= 34 &&
        p.job >= 0 &&
        draw(world.seed, world.year, 106, p.id) % 10 === 0,
    );
    const person = candidates[draw(world.seed, world.year, 108, h.id) % candidates.length];
    if (!person) continue;
    const income = person.wage - person.tax;
    if (!room(s, income)) continue;
    h.members.splice(h.members.indexOf(person), 1);
    h.income = Math.max(0, h.income - income);
    h.stress = h.home !== "none" && 100 * h.rent > 35 * h.income;
    const split = household(world, h.ward, [person]);
    split.income = income;
    take(split, s, true);
    city.households.push(split);
  }
  for (const s of stock) {
    // Only homes with working utility connections can attract migrants.
    s.supported = Math.max(0, s.ward.servicedPublic - (s.ward.supported - s.supported));
    s.market = Math.max(0, s.ward.servicedMarket - (s.ward.market - s.market));
  }
  return stock;
}

// Admission templates are truncated by remaining headcount before any draw.
function admit(world: World, s: Stock) {
  const { seed, year, pool } = world;
  const origin = s.city.id * 4 + s.ward.id;
  const key = origin * 100000 + s.supported + s.market;
  const total = pool === 1 ? 35 : pool === 2 ? 60 : pool === 3 ? 85 : 100;
  const roll = draw(seed, year, 109, key) % total;
  const members: Person[] = [];
  function add(low: number, high: number) {
    const age = low + (draw(seed, year, 110, key, members.length) % (high - low + 1));
    const job = draw(seed, year, 111, key, members.length) % 10;
    members.push(resident(world, age, age < 18 || age >= 65 || job < 6 ? 0 : job < 9 ? 1 : 2));
  }
  if (roll < 25) add(18, 34);
  else if (roll < 35) add(65, 84);
  else if (roll < 60) {
    add(22, 54);
    add(22, 54);
  } else if (roll < 85) {
    add(28, 49);
    add(28, 49);
    add(0, 12);
  } else {
    add(33, 54);
    add(33, 54);
    add(0, 17);
    add(0, 17);
  }
  const h = household(world, s.ward.id, members);
  take(h, s);
  s.city.households.push(h);
  s.city.ledger.arrivals += members.length;
  world.pool -= members.length;
}

// A ward with no destination of its own can still supply usable homes via
// an operating route. This is a location check, not an extra trip booking.
function hasAccess(s: Stock, stocks: Stock[], routes: Routes) {
  return (
    s.ward.accessible ||
    stocks.some(
      (dest) =>
        dest.ward.accessible && reach(routes, s.city.id, s.ward.id, dest.city.id, dest.ward.id),
    )
  );
}

function arrivals(world: World, stocks: Stock[], routes: Routes) {
  if (world.year % 10 === 0) world.pool += 200 * world.cities.length;
  if (!world.pool) return;
  const tickets = [];
  let total = 0;
  for (const s of stocks) {
    if (!s.supported && !s.market) continue;
    const ordinary = 10 * (100 - s.city.incomeTax);
    const places = s.supported + (s.marketRent * 100 <= 35 * ordinary ? s.market : 0);
    const weight = Math.min(100, (s.quality[9] ?? 50) + s.welcome) - 49;
    if (!places || weight <= 0) continue;
    if (!hasAccess(s, stocks, routes)) continue;
    tickets.push({ s, places, weight });
    total += places * weight;
  }
  // Aggregate identical tickets by ward. Drawing one decrements exactly one
  // serviced vacancy, and does not roll residents in any losing destination.
  for (let index = 0; total > 0 && world.pool > 0; index++) {
    let drawAt = draw(world.seed, world.year, 112, index) % total;
    for (const ticket of tickets) {
      drawAt -= ticket.places * ticket.weight;
      if (drawAt >= 0) continue;
      admit(world, ticket.s);
      ticket.places--;
      total -= ticket.weight;
      break;
    }
  }
}

interface Move {
  h: Household;
  source: Stock;
  group: number;
  stay: number;
  commuteMask: number;
}

function application(h: Household, source: Stock): Move | undefined {
  let preschool = false;
  let school = false;
  let worker = false;
  let skill = 0;
  let adult = false;
  let unemployed = 0;
  let labourForce = 0;
  let commuteMask = 0;
  for (const p of h.members) {
    if (p.age < 6) preschool = true;
    else if (p.age < 18) school = true;
    else {
      adult = true;
      if (p.age < 65) {
        worker = true;
        skill = Math.max(skill, p.skill);
        // Ageing has already run. A new 18-year-old has not had a chance
        // to work, and absent carers were unavailable for hiring.
        if (p.age > 18 && !p.absent) {
          labourForce++;
          if (p.job < 0) unemployed++;
        }
        if (p.job >= 0) commuteMask |= 1 << p.job;
      }
    }
  }
  if (!adult) return;
  const group = (worker ? skill : 3) * 3 + (preschool && !school ? 1 : !worker ? 2 : 0);
  // Rent stress can follow the same missed pay cheque. Count the larger
  // pressure once, and distinguish a lost second income from no work at all.
  const jobLoss = labourForce ? Math.round((12 * unemployed) / labourForce) : 0;
  const hardship = Math.max(jobLoss, h.stress ? 10 : 0);
  const stay = (source.quality[group] ?? 50) - hardship - (h.home === "none" ? 20 : 0);
  return { h, source, group, stay, commuteMask };
}

// A recent move ties up a household's relocation budget for a few years.
// Tenure includes this year. Founding residents have no pre-game relocation
// bill, and a household without a usable home can leave on emergency terms.
function movingCost(h: Household, year: number) {
  if (h.home === "none" || !h.serviced) return 8;
  const recent = h.tenure < year ? Math.max(0, 4 - Math.max(1, h.tenure)) : 0;
  return 12 + 2 * recent;
}

function adjustRents(city: City, stocks: Stock[], routes: Routes) {
  const occupied = [0, 0, 0, 0];
  for (const h of city.households) {
    if (h.home === "market") occupied[h.ward] = (occupied[h.ward] ?? 0) + 1;
  }
  for (const ward of city.wards) {
    const s = stocks[city.id * WARDS.length + ward.id];
    if (!s || !ward.servicedMarket || !hasAccess(s, stocks, routes)) continue;
    // Recount at closing. Occupied homes get utility priority. An empty
    // unconnected block cannot dilute the vacancy ratio in either direction.
    const used = occupied[ward.id] ?? 0;
    const empty = Math.max(0, s.ward.servicedMarket - used);
    const supply = used + empty;
    if (empty * 100 < 5 * supply) ward.rent = Math.min(700, ward.rent + 25);
    else if (empty * 100 > 12 * supply) ward.rent = Math.max(150, ward.rent - 25);
  }
}

/** Reserve homes from one frozen vacancy table. A household vacating a
 * destination can never supply a same-year replacement or an outside ticket. */
export function migrate(
  world: World,
  qualities: number[][][],
  routes: Routes,
  nextCare: Record<number, boolean> = {},
): number[] {
  const stocks = world.cities.flatMap((city) =>
    locals(world, city, qualities[city.id] ?? [], nextCare),
  );
  const available = stocks.filter((s) => s.supported > 0 || s.market > 0);
  const eligible = available.map((s) => ({ ...s }));
  const exits = world.cities.map(() => 0);
  const friction = world.cities.map((a) =>
    world.cities.map((b) => connection(a.location, b.location).movingCost),
  );
  const applicants: Move[] = [];
  const next = world.cities.map(() => [] as Household[]);
  for (const city of world.cities) {
    city.ledger.direct = world.cities.map(() => 0);
    for (const h of city.households) {
      const source = stocks[city.id * 4 + h.ward];
      if (!source) throw Error("Missing origin");
      const move = application(h, source);
      // Only next year's labour market loses a worker, even if two families merged.
      let needsCarer = nextCare[h.id] === true;
      for (const p of h.members) {
        p.absent = needsCarer && p.age >= 18 && p.age < 65;
        if (p.absent) needsCarer = false;
      }
      if (move) applicants.push(move);
      else next[city.id]?.push(h);
    }
  }
  shuffle(applicants, world.seed, world.year, 113, 0);
  for (const { source, h, group, stay, commuteMask } of applicants) {
    const origin = source.city;
    const ledger = origin.ledger;
    const cost = movingCost(h, world.year);
    let best = stay;
    let tie = -1;
    let outside = 42 > stay;
    if (outside) {
      best = 42;
      tie = draw(world.seed, world.year, 114, h.id, 32);
    }
    let destination: Stock | undefined;
    let blocked = false;
    for (let i = 0; i < available.length; i++) {
      const s = available[i];
      if (!s || s.city === origin) continue;
      const score =
        (s.quality[group] ?? 50) -
        cost -
        required(friction[origin.id]?.[s.city.id]) +
        s.welcome +
        (commuteMask & (1 << s.city.id) ? 4 : 0);
      if (score <= stay || score < best) continue;
      if (!room(s, h.income)) {
        const initial = eligible[i];
        if (initial && room(initial, h.income)) blocked = true;
        continue;
      }
      const key = draw(world.seed, world.year, 114, h.id, s.city.id * 4 + s.ward.id);
      if (score === best && key <= tie) continue;
      outside = false;
      best = score;
      tie = key;
      destination = s;
    }
    if (!destination && !outside) {
      if (blocked) ledger.blocked++;
      else ledger.stayed++;
      next[origin.id]?.push(h);
      continue;
    }
    const n = h.members.length;
    for (const p of h.members) {
      if (p.age > 0) exits[origin.id] = (exits[origin.id] ?? 0) + 1;
      p.job = -1;
      p.workplace = -1;
    }
    if (!destination) {
      ledger.departures += n;
      continue;
    }
    take(h, destination);
    const to = destination.city;
    next[to.id]?.push(h);
    ledger.outgoing += n;
    ledger.direct[to.id] = (ledger.direct[to.id] ?? 0) + n;
    to.ledger.incoming += n;
  }
  for (const city of world.cities) city.households = next[city.id] ?? [];
  arrivals(world, stocks, routes);
  for (const city of world.cities) {
    adjustRents(city, stocks, routes);
    world.pool += city.ledger.departures;
  }
  return exits;
}
