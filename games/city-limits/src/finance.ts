import { CATALOG } from "./catalog";
import { emptyCivic } from "./civic";
import { bill } from "./infrastructure";
import { CREDIT, type City, DEPARTMENTS, type Ledger, required, split } from "./model";
import { orderPrice } from "./plans";
import { LOCAL_FARE, RAIL_FARE } from "./transport";

export function ledger(open: number, count: number): Ledger {
  return {
    open,
    civic: emptyCivic(),
    privateCost: 0,
    privateRevenue: 0,
    servicedResidents: 0,
    growthGrant: 0,
    localEssentials: 0,
    ageBands: Array(7).fill(0),
    deathBands: Array(7).fill(0),
    direct: Array(count).fill(0),
    stayed: 0,
    blocked: 0,
    debtPaid: 0,
    due: 0,
    capital: 0,
    loan: 0,
    held: 0,
    upkeep: 0,
    operating: 0,
    incomeTax: 0,
    levies: 0,
    propertyTax: 0,
    programs: 0,
    imports: 0,
    exports: 0,
    awards: 0,
    recurring: 0,
    obligations: 0,
    jobs: 0,
    commuters: 0,
    railFares: 0,
    localFares: 0,
    power: 0,
    demand: 0,
    water: 0,
    births: 0,
    deaths: 0,
    incoming: 0,
    outgoing: 0,
    arrivals: 0,
    departures: 0,
  };
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export function distribute(amount: number, weights: number[], bills: number[]) {
  let pot = amount;
  const result = bills.map(() => 0);
  while (pot > 0) {
    const shares = split(
      pot,
      weights.map((w, i) => (required(result[i]) < required(bills[i]) ? w : 0)),
    );
    const awards = shares.map((s, i) => Math.min(s, required(bills[i]) - required(result[i])));
    const spent = sum(awards);
    if (!spent) break;
    for (const [i, a] of awards.entries()) result[i] = required(result[i]) + a;
    pot -= spent;
  }
  return result;
}
const variable = ["welfare", "rent_aid", "industry_subsidy", "power_order", "power_offer"];
export function fund(city: City, year: number, unmatched: number) {
  const l = city.ledger;
  l.due = city.arrears + (city.debt[year] ?? 0);
  l.debtPaid = Math.min(city.cash, l.due);
  city.arrears = l.due - l.debtPaid;
  city.cash -= l.debtPaid;
  let funds = city.cash - unmatched;
  const deals = city.pacts.filter((p) => p.kind === "care_pact" && p.start <= year);
  for (const p of deals) p.hold = 0;
  for (let i = 0; i < 4; i++)
    for (const p of deals)
      if (funds >= CREDIT / 4) {
        p.hold += CREDIT / 4;
        funds -= CREDIT / 4;
      }
  city.active = [];
  for (const o of city.orders) {
    if (!required(CATALOG[o.id]).annual) continue;
    const price = orderPrice(o);
    const fixed = !variable.includes(o.id);
    if (fixed) l.obligations += price;
    if (funds < price) continue;
    funds -= price;
    city.active.push(o);
    if (fixed) l.programs += price;
  }
  l.held = city.cash - funds;
  for (const a of city.assets) a.allocated = 0;
  const open = city.assets.filter((a) => a.upkeep > 0 && a.condition > 0 && a.privateUntil < year);
  const budgets = city.budgets;
  // A partial automatic budget keeps the shared ward crews working first.
  const groups =
    budgets === "auto"
      ? [open.filter((a) => a.group === a.id), open.filter((a) => a.group !== a.id)]
      : DEPARTMENTS.map((d) => open.filter((a) => a.department === d));
  const costs = groups.map((group) => group.map((a) => bill(a, city.pay)));
  const bills = costs.map(sum);
  l.upkeep = sum(bills);
  const pool = Math.min(l.upkeep, funds);
  let allocations: number[];
  if (budgets === "auto") {
    const base = Math.min(pool, required(bills[0]));
    allocations = [base, pool - base];
  } else {
    const weights = DEPARTMENTS.map((d) => budgets[d]);
    allocations = distribute(Math.floor((pool * sum(weights)) / 10000), weights, bills);
  }
  for (const [i, group] of groups.entries()) {
    const shares = split(required(allocations[i]), required(costs[i]));
    for (const [j, a] of group.entries()) a.allocated = required(shares[j]);
  }
}
export function closeAccounts(city: City, year: number) {
  const l = city.ledger;
  l.operating = sum(city.assets.map((a) => (a.privateUntil >= year ? 0 : a.spent)));
  // A cross-city hire books exactly one rail leg. Its fare is already
  // deducted from household income. Local feeder fares stay separate.
  l.railFares = l.commuters * RAIL_FARE;
  // Farebox receipts offset municipal operating costs on the line that
  // carried the rider. Only live bookings increment usage, in either direction.
  const free = city.active.find((o) => o.id === "fare_relief")?.asset;
  l.localFares = 0;
  for (const a of city.assets) {
    if (a.kind !== "bus" && a.kind !== "metro") continue;
    if (a.privateUntil > 0 || a.id === free) continue;
    l.localFares += Math.min(a.spent, a.used * LOCAL_FARE);
  }
  l.growthGrant = Math.max(0, l.servicedResidents - 2500) * 50;
  l.recurring =
    6 * CREDIT +
    l.growthGrant +
    l.privateRevenue -
    l.privateCost +
    l.incomeTax +
    l.propertyTax +
    l.levies +
    l.exports +
    l.railFares +
    l.localFares;
  l.obligations += l.upkeep + l.due + l.imports + city.tail;
  const spent = l.operating + l.programs + l.imports;
  if (spent > city.cash)
    throw Error(
      `overspent municipal cash in year ${year} for ${city.seat}: ${spent} > ${city.cash}`,
    );
  city.cash += l.recurring + l.awards - spent;
  if (year % 5 === 0) {
    city.cash += sum(city.escrow.map(orderPrice));
    city.escrow = [];
  }
  if (!Number.isSafeInteger(city.cash) || city.cash < 0) throw Error("invalid treasury");
}
