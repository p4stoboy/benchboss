import { type Asset, type City, type StaffingGap, WARDS, required } from "./model";

type Cover = "emergency" | "maintenance" | "substitute" | "local";

function coverFor(a: Asset): Cover {
  if (a.privateUntil > 0) return "local";
  // Starter clinics and utility plants keep the ward habitable. Roads have
  // one indivisible connection, so a partial shift cannot keep them open.
  if (a.kind === "road" || (a.group && (a.kind === "clinic" || a.kind === "waterworks")))
    return "emergency";
  if (
    a.kind === "business_grid" ||
    a.kind === "public_homes" ||
    a.kind === "tower" ||
    a.kind === "park" ||
    a.kind === "cycleway" ||
    a.department === "utilities"
  )
    return "maintenance";
  if (
    a.group ||
    a.department === "health" ||
    a.department === "education" ||
    a.department === "safety" ||
    a.department === "transport" ||
    a.kind === "library"
  )
    return "substitute";
  return "local";
}

export interface Operation {
  crew: number;
  bill: number;
  payroll: number;
  target: number;
  effective: number;
  gap?: StaffingGap;
}

interface HiringPool {
  skilled: number;
  available: number;
  applicants: readonly { minimum: number }[];
}

function cause(a: Asset, pool: HiringPool, unfilled: number, bill: number): StaffingGap["reason"] {
  if (!a.condition) return "closed";
  if (unfilled > 0) {
    if (!pool.skilled) return "no_skills";
    if (!pool.available) return "care";
    return pool.applicants.length ? "pay" : "assigned";
  }
  return a.allocated < bill ? "funding" : "recovery";
}

export function hiringWard(a: Asset) {
  return a.to < 0 ? a.ward : Math.min(a.ward, a.to);
}

// Settle a single operating bill after local hiring. Shared assets consult
// its result and cannot draw the wage budget again.
export function coverShift(
  city: City,
  a: Asset,
  pool: HiringPool,
  { crew, cost: full, salary }: { crew: number; cost: number; salary: number },
  wageBudget = 0,
  payroll = 0,
): Operation {
  const target = salary * crew;
  const unfilled = Math.min(target, wageBudget) - payroll;
  const cover = coverFor(a);
  const cost = cover === "local" ? 0 : unfilled;
  const effective = payroll + (cover === "substitute" ? Math.floor(cost / 2) : cost);
  const op: Operation = { crew, bill: full, payroll, target, effective };
  if (cover === "maintenance") {
    const previous = a.coveragePct ?? 100;
    const goal = Math.max(50, Math.floor((100 * payroll) / target));
    a.coveragePct = Math.min(previous + 20, Math.max(previous - 10, goal));
  }
  if (a.condition && a.allocated === full && a.hires === crew && (a.coveragePct ?? 100) === 100)
    return op;

  // Remaining applicants plus local hires reconstruct the pool at the
  // instant this site got its turn, after higher-priority employers.
  const eligible = a.hires + pool.applicants.filter((p) => p.minimum <= salary).length;
  op.gap = {
    asset: a.id,
    ward: required(WARDS[a.ward]),
    hiringWard: required(WARDS[hiringWard(a)]),
    scheduled: crew,
    eligible,
    hired: a.hires,
    missed: Math.ceil(unfilled / salary),
    reason: cause(a, pool, unfilled, full),
    contractorCost: cost,
    lost: {},
  };
  city.ledger.staffing.push(op.gap);
  city.ledger.contractorCost += cost;
  a.spent += cost;
  return op;
}

export function fundedLimit(capacity: number, a: Asset, op?: Operation) {
  const physical = Math.floor((capacity * a.condition) / 100);
  return op ? Math.min(physical, Math.floor((capacity * a.allocated) / op.bill)) : physical;
}

export function staffedCapacity(
  capacity: number,
  a: Asset,
  op: Operation | undefined,
  kind = a.kind,
) {
  const funded = fundedLimit(capacity, a, op);
  if (!op) return funded;
  // Harbour freight shares a municipal bill but requires the local crew.
  if (kind === "freight_yard")
    return Math.min(funded, Math.floor((capacity * op.payroll) / op.target));
  return Math.min(
    funded,
    Math.floor((capacity * op.effective) / op.target),
    Math.floor((capacity * (a.coveragePct ?? 100)) / 100),
  );
}

export function recordLoss(op: Operation | undefined, kind: string, lost: number) {
  if (op?.gap && lost > 0) op.gap.lost[kind] = (op.gap.lost[kind] ?? 0) + lost;
}
