import { CATALOG } from "./catalog";
import { activeTerms } from "./interests";
import {
  type Asset,
  CREDIT,
  type City,
  type Household,
  type Person,
  RETAIL_ORDER,
  WARDS,
  type World,
  draw,
  marketRent,
  required,
  split,
} from "./model";
import { type Routes, type Trip, book, journey, qualifies } from "./transport";

const employers = {
  shops: { skill: 0, base: 1000, price: 1400 },
  factory: { skill: 0, base: 1000, price: 1450 },
  office: { skill: 1, base: 1400, price: 1900 },
  research_park: { skill: 2, base: 1800, price: 2400 },
} as const;

type Sector = keyof typeof employers;
const sectors: Sector[] = ["shops", "factory", "office", "research_park"];

function wageOffer(
  base: number,
  last: number,
  posted: number,
  filled: number,
  excessLabour: boolean,
) {
  if (!last) return base;
  const change =
    posted === 0
      ? Math.max(-25, Math.min(25, base - last))
      : 5 * (posted - filled) >= posted
        ? 50
        : posted === filled && excessLabour
          ? -25
          : 0;
  return Math.max((base * 9) / 10, Math.min((base * 12) / 10, last + change));
}

// Shuffle scratch lists only. Each pass gets an independent stream, never a
// draw from a shared counter that depends on another city's production.
export function shuffle<T>(items: T[], world: World, channel: number, city = 0): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = draw(world.seed, world.year, channel, city, i) % (i + 1);
    const prior = required(items[i]);
    items[i] = required(items[j]);
    items[j] = prior;
  }
  return items;
}

function byId(a: Asset, b: Asset) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

// Called between crew recruitment and dispatch. Electricity is reserved only
// for ordered jobs, and a disconnected site loses orders for this year.
export function demand(world: World) {
  for (const city of world.cities) {
    const population = city.households.reduce((sum, h) => sum + h.members.length, 0);
    const quantity = {
      shops: Math.floor(city.spending / RETAIL_ORDER),
      factory: 80 + Math.floor(population / 10) + 10 * city.opened + 40 * city.wins,
      office: Math.floor((city.retail + city.factories) / 2) + Math.floor(population / 20),
      research_park: 30 + Math.floor(city.offices / 4),
    };
    const contract = activeTerms(city, world.year);
    if (contract?.type === "demand") quantity[contract.site] += contract.units;
    for (const sector of sectors) {
      const sites = city.assets.filter((a) => a.kind === sector).sort(byId);
      const capacity = sites.map((a) => a.potential);
      const orders = split(
        Math.min(
          quantity[sector],
          capacity.reduce((x, y) => x + y, 0),
        ),
        capacity,
      );
      for (const [index, site] of sites.entries()) {
        site.wage = wageOffer(
          employers[sector].base,
          site.wage,
          site.posts,
          site.filled,
          site.unmatched,
        );
        site.orders = required(orders[index]);
        site.posts = 0;
        site.filled = 0;
        site.unmatched = false;
        site.sales = 0;
        site.surplus = 0;
      }
    }
  }
}

interface FactoryPool {
  baselineLeft: number;
  rebatesLeft: number;
}

function rebateLimit(city: City) {
  return Math.floor((required(CATALOG.industry_subsidy).price * CREDIT) / city.levy);
}

interface Workplace {
  city: City;
  asset: Asset;
  skill: number;
  price: number;
  subsidy?: FactoryPool;
  contingent: boolean;
  apprentices: number;
}

function advertise(city: City): Workplace[] {
  const ward = city.active.find((o) => o.id === "industry_subsidy")?.ward;
  const pool = { baselineLeft: city.baseline, rebatesLeft: rebateLimit(city) };
  const jobs: Workplace[] = [];
  for (const asset of city.assets.filter((a) => Object.hasOwn(employers, a.kind)).sort(byId)) {
    const { skill, price } = employers[asset.kind as Sector];
    const capacity = Math.min(asset.orders, asset.slots);
    const margin = price - 200 - asset.wage - city.levy;
    const subsidy = asset.kind === "factory" && WARDS[asset.ward] === ward ? pool : undefined;
    const contingent = margin < 0;
    // All factories in the funded ward compete for one pool. Only actual
    // hires can unlock contingent offers or spend a rebate.
    asset.posts = !contingent
      ? capacity
      : subsidy && margin + city.levy >= 0
        ? Math.min(capacity, subsidy.rebatesLeft)
        : 0;
    const apprentices =
      asset.kind === "factory" && city.topics.includes("Apprenticeships") ? 10 : 0;
    jobs.push({ city, asset, skill, price, subsidy, contingent, apprentices });
  }
  return jobs;
}

interface Applicant {
  city: City;
  ward: number;
  person: Person;
}

// Pre-index by the trip and qualification tier. All candidates for a tier
// see the best still affordable route, after earlier trips have been booked.
function match(world: World, routes: Routes, applicants: Applicant[], jobs: Workplace[]) {
  // A home-ward job still comes first. After that, compare reachable jobs
  // in all other wards and rail partners in one market. Sharing the same
  // shuffle preserves hiring order when a pact exists but has no live route.
  for (let pass = 0; pass < 2; pass++) {
    for (let skill = 2; skill >= 0; skill--) {
      const vacancies = jobs.filter((j) => j.skill === skill && j.asset.filled < j.asset.posts);
      if (!vacancies.length) continue;
      const options = world.cities.map((c) =>
        c.wards.map((w) =>
          vacancies.filter((v) => {
            if (v.city.id !== c.id)
              return (
                pass === 1 &&
                c.pacts.some(
                  (p) =>
                    p.kind === "rail_pact" &&
                    p.partner === v.city.id &&
                    p.start <= world.year &&
                    p.end >= world.year,
                )
              );
            return pass === (v.asset.ward === w.id ? 0 : 1);
          }),
        ),
      );
      for (const { city, ward, person } of shuffle(applicants, world, 50 + pass * 3 + skill)) {
        if (person.job >= 0 || person.skill < skill) continue;
        let best: Workplace | undefined;
        let trip: Trip | undefined;
        let net = 0;
        for (const candidate of required(options[city.id]?.[ward])) {
          const { asset, subsidy } = candidate;
          if (asset.filled >= asset.posts) continue;
          if (candidate.contingent && (!subsidy || subsidy.baselineLeft || !subsidy.rebatesLeft))
            continue;
          const path =
            pass === 0 ? undefined : journey(routes, city.id, ward, candidate.city.id, asset.ward);
          if (pass !== 0 && !path) continue;
          const take = asset.wage * (100 - city.incomeTax) - 100 * (path?.fare ?? 0);
          if (take <= 0 || take < net) continue;
          if (best && take === net) {
            const time = (path?.time ?? 0) - (trip?.time ?? 0);
            if (time > 0 || (time === 0 && byId(asset, best.asset) >= 0)) continue;
          }
          best = candidate;
          net = take;
          trip = path;
        }
        if (!best || (trip && !book(trip))) continue;
        const { asset } = best;
        person.job = best.city.id;
        person.workplace = asset.ward;
        person.wage = asset.wage;
        person.commuteFare = trip?.fare ?? 0;
        // Only a completed rail leg returns its own charge to the home city.
        if (trip && city.id !== person.job) {
          city.ledger.railFares += required(trip.legs.find((l) => l.regional)).fare;
        }
        person.fare += person.commuteFare;
        person.mobile = !trip || qualifies(trip);
        asset.filled++;
        if (best.subsidy) {
          if (best.contingent) best.subsidy.rebatesLeft--;
          else if (best.subsidy.baselineLeft) best.subsidy.baselineLeft--;
        }
        if (
          best.apprentices > 0 &&
          city.id === person.job &&
          person.skill === 0 &&
          person.school >= 9
        ) {
          person.trained = true;
          best.apprentices--;
        }
      }
    }
  }
  // Unmatched applicants exert downward wage pressure only in their home ward.
  const highest = world.cities.map((c) => c.wards.map(() => -1));
  for (const { person, city, ward } of applicants) {
    if (person.job < 0)
      required(highest[city.id])[ward] = Math.max(highest[city.id]?.[ward] ?? -1, person.skill);
  }
  for (const { asset, city, skill } of jobs)
    asset.unmatched = (highest[city.id]?.[asset.ward] ?? -1) >= skill;
}

function settleEmployers(city: City, jobs: Workplace[]) {
  const programme = city.orders.find((o) => o.id === "industry_subsidy");
  const ward = programme?.ward;
  let filled = 0;
  for (const { asset } of jobs) {
    if (asset.kind === "factory" && WARDS[asset.ward] === ward) filled += asset.filled;
  }
  let extra = Math.min(rebateLimit(city), Math.max(0, filled - city.baseline));
  if (programme) {
    city.ledger.obligations += extra * city.levy;
    // Settle guaranteed rebates first, then ordinary net-new hires by site ID.
    jobs.sort((a, b) => Number(b.contingent) - Number(a.contingent));
  }
  for (const { asset, price, subsidy, contingent } of jobs) {
    if (contingent && subsidy) {
      // Only backed vacancies can put upward pressure on next year's wage.
      const vacant = subsidy.baselineLeft
        ? 0
        : Math.min(asset.posts - asset.filled, subsidy.rebatesLeft);
      asset.posts = asset.filled + vacant;
      subsidy.rebatesLeft -= vacant;
    }
    const eligible = subsidy ? Math.min(extra, asset.filled) : 0;
    const rebate = eligible * city.levy;
    extra -= eligible;
    asset.sales = asset.filled * price;
    asset.surplus = asset.sales - asset.filled * (200 + asset.wage + city.levy) + rebate;
    asset.used = asset.filled;
    city.ledger.programs += rebate;
    city.ledger.levies += asset.filled * city.levy;
    if (asset.kind === "shops") city.retail += asset.filled;
    if (asset.kind === "office") city.offices += asset.filled;
    if (asset.kind === "factory") city.factories += asset.filled;
  }
}

interface FreightBid {
  city: City;
  yard: Asset;
  units: number;
  loads: number[];
}

function freightBid(city: City): FreightBid | undefined {
  const factories = city.assets.filter((a) => a.kind === "factory" && a.filled > 0);
  const yards = city.assets.filter((a) => a.kind === "freight_yard" && a.slots > 0).sort(byId);
  let best: FreightBid | undefined;
  for (const yard of yards) {
    // Each yard is an alternative for the same contract. Fill on site before
    // trucking output from a neighbouring ward, in stable factory order.
    const sources = factories
      .filter((a) => Math.abs(a.ward - yard.ward) !== 2)
      .sort((a, b) => Number(a.ward !== yard.ward) - Number(b.ward !== yard.ward) || byId(a, b));
    const loads = city.wards.map(() => 0);
    let units = 0;
    for (const source of sources) {
      const shipped = Math.min(source.filled, yard.slots - units);
      units += shipped;
      if (source.ward !== yard.ward) loads[source.ward] = required(loads[source.ward]) + shipped;
      if (units === yard.slots) break;
    }
    if (units > (best?.units ?? 0)) best = { city, yard, units, loads };
  }
  return best;
}

function exportMarket(world: World) {
  const bids: FreightBid[] = [];
  for (const city of world.cities) {
    city.wins = 0;
    if (!city.active.some((o) => o.id === "export_bid")) continue;
    const bid = freightBid(city);
    if (bid) bids.push(bid);
  }
  bids.sort((a, b) => b.units - a.units);
  const cap = Math.floor(world.cities.length / 2);
  const cutoff = bids[cap]?.units ?? 0;
  for (const { city, loads, units, yard } of bids) {
    if (units <= cutoff) break;
    city.wins = 1;
    // A single external contract ships existing output. The buyer pays
    // pro rata for the freight handled, without a second sale or payroll.
    yard.used = units;
    city.ledger.awards += Math.floor(
      (units * 5 * CREDIT) / required(CATALOG.freight_yard).capacity,
    );
    for (const [origin, shipped] of loads.entries())
      required(city.wards[origin]).traffic += Math.ceil(shipped / 10);
  }
}

export function work(world: World, routes: Routes) {
  const applicants: Applicant[] = [];
  const employersByCity = world.cities.map(advertise);
  for (const city of world.cities) {
    city.retail = 0;
    city.factories = 0;
    city.offices = 0;
    for (const h of city.households)
      for (const person of h.members) {
        if (person.job >= 0) person.mobile = true;
        else if (person.age >= 18 && person.age < 65 && !person.absent)
          applicants.push({ person, ward: h.ward, city });
      }
  }
  match(world, routes, applicants, employersByCity.flat());
  for (const city of world.cities) settleEmployers(city, required(employersByCity[city.id]));
  exportMarket(world);
}

// Floor at city granularity and apportion the residual pennies. Sorting only
// nonzero remainders avoids work for payroll that is exact in cents.
function withhold(world: World, city: City) {
  let remainder = 0;
  const fractional: Person[] = [];
  for (const h of city.households)
    for (const person of h.members) {
      if (person.job < 0) continue;
      required(world.cities[person.job]).ledger.jobs++;
      if (person.job !== city.id) city.ledger.commuters++;
      const liability = person.wage * city.incomeTax;
      person.tax = Math.floor(liability / 100);
      city.ledger.incomeTax += person.tax;
      if (liability % 100 > 0) {
        remainder += liability % 100;
        fractional.push(person);
      }
    }
  const extra = Math.floor(remainder / 100);
  if (!extra) return;
  fractional.sort(
    (a, b) => ((b.wage * city.incomeTax) % 100) - ((a.wage * city.incomeTax) % 100) || a.id - b.id,
  );
  for (let i = 0; i < extra; i++) required(fractional[i]).tax++;
  city.ledger.incomeTax += extra;
}

const supportedRent = (income: number) => Math.min(200, Math.floor((3 * income) / 10));
const essentialsFor = (person: Person) => (person.age < 18 ? 200 : 400);

// Assess this year's costs before either transfer. The stored gap is the
// previous closing balance and can belong to a different labour market.
function welfareNeed(h: Household) {
  let need = h.rent - h.income;
  for (const person of h.members) need += person.fare + essentialsFor(person);
  return need;
}

function transfer(city: City, program: "welfare" | "rent_aid") {
  const order = city.orders.find((o) => o.id === program);
  if (!order) return;
  const funded = city.active.some((o) => o.id === program);
  const definition = required(CATALOG[program]);
  const welfare = program === "welfare";
  const claims: { h: Household; need: number }[] = [];
  for (const h of city.households) {
    if (!welfare && WARDS[h.ward] !== order.ward) continue;
    const need = welfare ? welfareNeed(h) : h.rent - Math.floor((h.income * 35) / 100);
    if (need > 0) claims.push({ h, need });
  }
  claims.sort((a, b) => b.need - a.need || a.h.id - b.h.id);
  let remaining = definition.price * CREDIT;
  let slots = welfare ? claims.length : definition.capacity;
  for (const { h, need } of claims) {
    if (!remaining || !slots) break;
    const amount = Math.min(remaining, welfare ? Math.min(need, 200) : need);
    city.ledger.obligations += amount;
    if (funded) {
      city.ledger.programs += amount;
      if (welfare) {
        h.income += amount;
        if (h.home === "public") h.rent = supportedRent(h.income);
      } else h.rent -= amount;
    }
    remaining -= amount;
    slots--;
  }
}

export function accounts(world: World) {
  for (const city of world.cities) {
    withhold(world, city);
    city.spending = 0;
    for (const h of city.households) {
      h.income = 0;
      for (const person of h.members) h.income += person.age >= 65 ? 800 : person.wage - person.tax;
      if (h.home === "market") {
        const ward = required(city.wards[h.ward]);
        h.rent = marketRent(city, ward);
        city.ledger.propertyTax += city.propertyTax;
      } else h.rent = h.home === "public" ? supportedRent(h.income) : 0;
    }
    transfer(city, "welfare");
    transfer(city, "rent_aid");
    for (const h of city.households) {
      let available = h.income - h.rent;
      let essentials = 0;
      for (const person of h.members) {
        available -= person.fare;
        essentials += essentialsFor(person);
      }
      // Only paid purchases return as shop orders. Rent, fares and unmet
      // needs generate no retail demand.
      const disposable = available - essentials;
      const paid = Math.max(0, Math.min(available, essentials));
      city.ledger.localEssentials += Math.floor(paid / 4);
      if (h.home !== "none" && h.serviced) city.ledger.servicedResidents += h.members.length;
      h.gap = Math.max(0, -disposable);
      h.stress = h.home !== "none" && h.rent * 100 > h.income * 35;
      h.affordable = h.home !== "none" && !h.stress;
      city.spending += Math.max(0, disposable);
    }
    city.spending += city.ledger.localEssentials;
  }
}
