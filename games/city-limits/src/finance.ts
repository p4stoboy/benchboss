import { CATALOG } from "./catalog";
import { bill } from "./infrastructure";
import { CREDIT, type City, DEPARTMENTS, type Ledger, required, split } from "./model";
import { orderPrice } from "./plans";
import { RAIL_FARE } from "./transport";

export function ledger(open: number, count: number): Ledger {
  return {
    open,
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
  const groups = DEPARTMENTS.map((d) =>
    city.assets.filter((a) => a.department === d && a.privateUntil < year),
  );
  const costs = groups.map((group) => group.map((a) => bill(a, city.pay)));
  const bills = costs.map(sum);
  l.upkeep = sum(bills);
  const auto = city.budgets === "auto";
  const weights = DEPARTMENTS.map((d, i) =>
    city.budgets === "auto" ? required(bills[i]) : city.budgets[d],
  );
  const pool = Math.min(l.upkeep, funds);
  const allocations = distribute(
    auto ? pool : Math.floor((pool * sum(weights)) / 10000),
    weights,
    bills,
  );
  for (const a of city.assets) a.allocated = 0;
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
  l.recurring = 6 * CREDIT + l.incomeTax + l.propertyTax + l.levies + l.exports + l.railFares;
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
