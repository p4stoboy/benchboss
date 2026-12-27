import { type Council, type CouncilRecord, mailFor, silence } from "../src/council";
import { type Offer, eligible, offersFor } from "../src/interests";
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
import type { Strategy } from "./strategies";

// Optional experiment. The original policy functions remain the control.
const clinic = "Can we share clinic places this term?";
const rail = "Can we open a commuter line this term?";
export function speak(world: World, c: City, policy: Strategy): Council {
  if (policy === "caretaker") return silence();
  const pair = world.cities[c.id % 2 === 0 ? c.id + 1 : c.id - 1];
  const text =
    policy === "services" || policy === "balanced" ? clinic : policy === "transit" ? rail : null;
  return {
    statement: text ?? "",
    letters: pair && text ? [{ to: pair.seat, text }] : [],
  };
}

function interested(c: City, policy: Strategy, offer: Offer) {
  switch (offer.kind) {
    case "market":
      return ["growth", "industry", "balanced", "transit"].includes(policy);
    case "freight":
      return ["industry", "balanced"].includes(policy) && c.factories >= 160;
    case "battery":
      return policy === "industry";
    case "solar":
      return (
        c.assets.some((a) => a.kind === "solar") &&
        (["green", "growth"].includes(policy) || c.ledger.demand > c.ledger.power)
      );
    case "grid":
      return policy === "austerity" || c.ledger.power > 1.2 * c.ledger.demand;
    case "compute":
      return policy === "industry" && c.ledger.demand === c.ledger.power;
    case "clinic":
      return policy === "austerity" || c.wards.every((w) => w.healthPct >= 98);
  }
}

export function respond(
  world: World,
  c: City,
  policy: Strategy,
  council: CouncilRecord,
  p: Plan,
  cautious: boolean,
): Plan {
  if (p.kind === "caretaker") return p;
  const offer = offersFor(world).find((o) => eligible(c, o) && interested(c, policy, o));
  const plan = {
    ...p,
    orders: [...p.orders],
    ...(offer ? { acceptOffer: offer.id } : {}),
    diary: `Open cases ${c.ledger.civic.unsolved}. Treasury ${c.cash} cents. Proposal ${offer?.name ?? "none"}.`,
  };
  const buffer = (cautious || policy === "austerity" ? 10 : policy === "balanced" ? 3 : 1) * CREDIT;
  function tryAdd(o: Order) {
    const q = quote(world, c, { ...plan, orders: [...plan.orders, o] });
    if (q.ok && q.spendable - q.total >= buffer) plan.orders.push(o);
  }
  for (const { from, to, text } of mailFor(council, c.seat)) {
    if (to !== c.seat) continue;
    if (text === clinic && ["green", "growth"].includes(policy))
      tryAdd({ id: "care_pact", partner: from, service: "clinic" });
    if (text === rail && ["balanced", "industry", "growth", "green"].includes(policy))
      tryAdd({ id: "rail_pact", partner: from });
  }
  const prior = c.diary.at(-1)?.text.match(/^Open cases (\d+)\./);
  if (
    prior &&
    c.ledger.civic.unsolved > Number(prior[1]) &&
    ["services", "balanced", "green"].includes(policy)
  ) {
    const worst = required(c.wards.slice().sort((a, b) => b.civic.unsolved - a.civic.unsolved)[0]);
    tryAdd({ id: "community_outreach", ward: required(WARDS[worst.id]) });
  }
  return plan;
}
