import { type SeatId, createRng } from "@benchboss/core";
import { CATALOG } from "./catalog";
import { civic, emptyCivic } from "./civic";
import { closeAccounts, fund, ledger } from "./finance";
import { PERMITS, hub } from "./geometry";
import { placeOrders, point } from "./grid";
import { type HappinessPoints, emptyPoints } from "./happiness";
import { asset, dispatch, exposure, initialAssets, staff } from "./infrastructure";
import { acceptedOffer, applyContract, settleContract } from "./interests";
import {
  CREDIT,
  type City,
  type Ledger,
  type Order,
  type Plan,
  WARDS,
  type World,
  required,
} from "./model";
import { cityPrice, orderPrice, wardIndex } from "./plans";
import { demography, populate } from "./population";
import { createRegion, siteFor } from "./region";
import { serve } from "./services";
import { copyRoutes, routes } from "./transport";
import { accounts, demand, work } from "./work";

export function createWorld(seats: SeatId[], seed: string): World {
  const region = createRegion(seed, seats.length);
  const cities = seats.map(
    (seat, id): City => ({
      seat,
      id,
      location: required(siteFor(region, id)),
      wards: WARDS.map((_, id) => ({
        id,
        civic: emptyCivic(),
        accessible: false,
        traffic: 0,
        landValue: 0,
        zone: "mixed",
        sites: PERMITS,
        rent: 300,
        market: 220,
        supported: 50,
        protectedMarket: 0,
        protectedPublic: 0,
        servicedMarket: 220,
        servicedPublic: 50,
        clean: true,
        air: 0,
        noise: 0,
        history: [],
        utilityPct: -1,
        healthPct: -1,
        waterPct: -1,
      })),
      households: [],
      assets: initialAssets(),
      cash: 18 * CREDIT,
      arrears: 0,
      debt: Array(102).fill(0),
      tail: 0,
      ledger: ledger(18 * CREDIT, seats.length),
      budgets: "auto",
      incomeTax: 10,
      levy: 100,
      propertyTax: 0,
      pay: 100,
      topics: [],
      projects: [],
      pacts: [],
      orders: [],
      message: "",
      diary: [],
      contract: null,
      active: [],
      emergency: [],
      escrow: [],
      opened: 0,
      spending: 500000,
      retail: 400,
      factories: 320,
      offices: 300,
      wins: 0,
      baseline: 0,
      initialJobs: 0,
      score: 0,
      averageHappiness: null,
      happinessPoints: emptyPoints(),
      ratings: Array(14).fill(0),
    }),
  );
  const world = {
    region,
    seed: createRng(seed).nextU32(),
    cities,
    year: 0,
    nextId: 1,
    pool: 1000 * cities.length,
  };
  populate(world);
  return world;
}

function commission(c: City, year: number) {
  c.opened = 0;
  c.pacts = c.pacts.filter((p) => p.end >= year);
  c.assets = c.assets.filter((a) => a.kind !== "rail_pact" || c.pacts.some((p) => p.id === a.id));
  for (const a of c.assets)
    if (a.privateUntil && a.privateUntil < year) {
      a.privateUntil = 0;
      a.balance = 0;
    }
  for (const p of c.pacts) {
    if (p.kind !== "rail_pact" || p.start !== year) continue;
    const station = required(c.assets.find((a) => a.id === p.station));
    const link = asset(p.id, "rail_pact", station.ward);
    link.station = p.station;
    link.cell = station.cell;
    link.partner = p.partner;
    c.assets.push(link);
  }
  for (const p of c.projects) {
    if (p.opens !== year) continue;
    const o = p.order;
    const w = wardIndex(o.ward ?? o.from);
    switch (o.id) {
      case "study":
        c.topics.push(required(o.topic));
        break;
      case "retire":
        if (o.ward) required(c.wards[w]).sites++;
        break;
      case "renew": {
        const asset = required(c.assets.find((a) => a.id === o.asset));
        asset.condition = 100;
        asset.wearRemainder = 0;
        break;
      }
      case "retrofit":
        required(c.assets.find((a) => a.id === o.asset)).retrofit = true;
        break;
      case "infill": {
        const site = required(c.assets.find((a) => a.id === o.asset));
        site.infill = true;
        site.capacity += required(CATALOG.infill).capacity;
        break;
      }
      default: {
        const built = asset(p.id, o.id === "convert" ? "flats" : o.id, w, wardIndex(o.to));
        if (o.to) {
          built.cell = o.start ?? hub(w);
          built.stop = o.end ?? hub(wardIndex(o.to));
        } else built.cell = point(o);
        if (o.id === "convert") {
          built.capacity = required(CATALOG.convert).capacity;
          built.site = !o.asset?.startsWith("legacy-");
        }
        if (built.site || o.id === "convert") c.opened++;
        c.assets.push(built);
      }
    }
  }
  c.projects = c.projects.filter((p) => p.opens > year);
}

// Resolve already quoted orders together. Unmatched setup money cannot
// finance a second bid or a programme during this opening.
function commit(world: World, c: City) {
  const year = world.year;
  let unmatched = 0;
  const reservations: string[] = [];
  for (const [n, o] of c.orders.entries()) {
    const def = required(CATALOG[o.id]);
    const w = wardIndex(o.ward);
    const target = c.assets.find((a) => a.id === o.asset);
    const id = `b${year}-${n}`;
    const price = cityPrice(c, o);
    if (def.bucket === "emergency") {
      c.escrow.push(o);
      c.cash -= price;
      continue;
    }
    if (def.bucket === "works" || def.bucket === "study") {
      const order = { ...o };
      if (def.target === "site" && o.id !== "road") required(c.wards[w]).sites--;
      if (o.id === "retire" || o.id === "convert") {
        if (required(target).site || o.id === "convert") order.ward = WARDS[required(target).ward];
        if (required(target).cell) Object.assign(order, required(target).cell);
        c.assets = c.assets.filter((a) => a !== target);
      }
      c.projects.push({ id, opens: year + def.delay, order });
      c.ledger.capital += price;
      continue;
    }
    switch (o.id) {
      case "income_tax":
        c.incomeTax = required(o.pct);
        break;
      case "property_tax":
        c.propertyTax = required(o.cents);
        break;
      case "public_pay":
        c.pay = required(o.pct);
        break;
      case "employer_levy":
        c.levy = required(o.cents);
        break;
      case "zone":
        required(c.wards[w]).zone = required(o.use);
        break;
      case "privatise":
        required(target).privateUntil = year + 4;
        required(target).balance = 2 * CREDIT;
        break;
      case "bond":
        c.ledger.loan = 12 * CREDIT;
        for (let t = 1; t <= 5; t++) c.debt[year + t] = required(c.debt[year + t]) + 3 * CREDIT;
        break;
      case "rail_pact":
      case "care_pact": {
        const partner = required(world.cities.find((b) => b.seat === o.partner));
        let station = "";
        if (o.id === "rail_pact") {
          const existing = c.pacts.find((p) => p.partner === partner.id && p.kind === o.id);
          const load = (id: string) => reservations.filter((s) => s === id).length;
          station =
            existing?.station ??
            required(
              c.assets
                .filter((a) => a.kind === "station")
                .sort((a, b) => load(a.id) - load(b.id) || (a.id < b.id ? -1 : 1))[0],
            ).id;
          reservations.push(station);
        }
        if (
          !partner.orders.some(
            (b) => b.id === o.id && b.partner === c.seat && b.service === o.service,
          )
        ) {
          unmatched += price;
          break;
        }
        c.ledger.capital += price;
        c.pacts.push({
          id,
          kind: o.id,
          partner: partner.id,
          station,
          start: year + 1,
          end: year + 5,
          hold: 0,
          ...(o.service ? { service: o.service } : {}),
        });
        break;
      }
    }
  }
  c.cash += c.ledger.loan - c.ledger.capital;
  return unmatched;
}
function trigger(c: City, o: Order) {
  if (o.id === "emergency_repair") {
    const a = c.assets.find((a) => a.id === o.asset);
    if (!a || a.condition >= 50) return false;
    a.condition += required(CATALOG.emergency_repair).capacity;
    a.wearRemainder = 0;
    return true;
  }
  const w = required(c.wards[wardIndex(o.ward)]);
  const value =
    o.id === "backup_power" ? w.utilityPct : o.id === "water_delivery" ? w.waterPct : w.healthPct;
  return value >= 0 && value < (o.id === "field_clinic" ? 70 : 90);
}
export function residents(c: City): number {
  return c.households.reduce((total, h) => total + h.members.length, 0);
}
export interface Receipt {
  year: number;
  city: number;
  people: number;
  pool: number;
  cash: number;
  score: number;
  averageHappiness: number;
  happinessPoints: HappinessPoints;
  ratings: number[];
  ledger: Ledger;
  escrow: number;
  fired: string[];
  funded: string[];
}
function annual(world: World): Receipt[] {
  const { cities } = world;
  const before = cities.reduce((n, c) => n + residents(c), world.pool);
  const year = ++world.year;
  for (const c of cities) {
    c.ledger = ledger(c.cash, cities.length);
    commission(c, year);
    const unmatched = year % 5 === 1 ? commit(world, c) : 0;
    c.emergency = c.escrow.filter((o) => trigger(c, o));
    c.escrow = c.escrow.filter((o) => !c.emergency.includes(o));
    fund(c, year, unmatched);
  }
  staff(world);
  for (const city of cities) applyContract(city, year);
  demand(world);
  dispatch(world);
  const network = routes(world);
  work(world, network);
  const forecast = copyRoutes(network);
  serve(world, network);
  accounts(world);
  for (const city of cities) settleContract(city, year);
  civic(world);
  exposure(world);
  for (const city of cities) {
    closeAccounts(city, year);
    if (year === 96 && city.ledger.loan) city.tail = (3 * CREDIT) / 4;
  }
  demography(world, forecast, network);
  let balance = world.pool - before - (year % 10 === 0 ? cities.length * 200 : 0);
  let transfers = 0;
  const results = cities.map((c) => {
    const l = c.ledger;
    const people = residents(c);
    transfers += l.exports - l.imports;
    balance += people - l.births + l.deaths;
    return {
      year,
      city: c.id,
      people,
      pool: world.pool,
      cash: c.cash,
      score: c.score,
      averageHappiness: required(c.averageHappiness ?? undefined),
      happinessPoints: c.happinessPoints,
      ratings: [...c.ratings],
      ledger: l,
      escrow:
        year % 5 === 1
          ? c.orders
              .filter((o) => required(CATALOG[o.id]).bucket === "emergency")
              .reduce((v, o) => v + orderPrice(o), 0)
          : 0,
      fired: c.emergency.map((o) => o.id),
      funded: c.active.map((o) => o.id),
    };
  });
  if (balance !== 0 || world.pool < 0 || transfers !== 0)
    throw Error(`unbalanced year ${year}: population ${balance}, transfers ${transfers}`);
  return results;
}

// Simulation and plugin share this transition. The caller owns the mutable copy.
export function resolve(world: World, plans: Plan[]): Receipt[] {
  if (world.year >= 100 || plans.length !== world.cities.length)
    throw Error("incomplete or terminal plan");
  for (const c of world.cities) {
    const p = required(plans[c.id]);
    c.contract =
      p.kind === "plan" && p.acceptOffer ? (acceptedOffer(world, c, p.acceptOffer) ?? null) : null;
    if (p.kind === "plan") {
      if (p.acceptOffer !== undefined && p.acceptOffer !== c.contract?.id)
        throw Error("offer unavailable or required research incomplete");
      if (p.diary) c.diary.push({ year: world.year + 1, text: p.diary });
    }
    c.orders = p.kind === "caretaker" ? [] : p.orders.map((o) => ({ ...o }));
    const placementError = placeOrders(c, c.orders);
    if (placementError) throw Error(placementError);
    c.message = p.kind === "caretaker" ? "" : p.message;
    if (p.kind === "plan") c.budgets = p.budgets;
    const subsidy = c.orders.find((o) => o.id === "industry_subsidy");
    if (subsidy)
      c.baseline = c.assets.reduce(
        (n, a) => n + (a.kind === "factory" && a.ward === wardIndex(subsidy.ward) ? a.filled : 0),
        0,
      );
  }
  return Array.from({ length: 5 }, () => annual(world)).flat();
}
