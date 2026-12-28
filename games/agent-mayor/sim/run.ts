import { mkSeatId } from "@benchboss/core";
import { deliverCouncil } from "../src/council";
import { offersFor } from "../src/interests";
import { type City, required } from "../src/model";
import { quote } from "../src/plans";
import { found } from "../src/region";
import { type Receipt, createWorld, resolve } from "../src/resolve";
import { respond, speak } from "./mayors";
import { type PolicySet, type Strategy, strategies, strategy } from "./strategies";

type Variant = "baseline" | "no-transport" | "no-flats" | "cautious" | "mirror" | "faceoff";
interface Fixture {
  variant?: Variant;
  seed: string;
  lineup: Strategy[];
}
export const changed: Strategy[] = ["balanced", "services"];
export const affected = ({ lineup }: Fixture) => lineup.some((s) => changed.includes(s));

export function fixtures(rounds: number, firstBlock = 0): Fixture[] {
  const out: Fixture[] = [];
  // A circle schedule pairs every policy head-to-head. Larger fields use
  // balanced circular windows with a new permutation for each block.
  for (let b = firstBlock; b < firstBlock + rounds; b++) {
    const rotation = [...strategies];
    for (let round = 0; round < 7; round++) {
      for (let i = 0; i < 4; i++) {
        const lineup = [required(rotation[i]), required(rotation[7 - i])];
        const seed = `pair:${b}:${round}:${i}`;
        out.push({ lineup, seed }, { lineup: lineup.slice().reverse(), seed });
      }
      rotation.splice(1, 0, required(rotation.pop()));
    }
    for (let n = 3; n <= 8; n++) {
      const permutations = [
        [0, 1, 2, 3, 4, 5, 6, 7],
        [5, 1, 7, 4, 2, 0, 6, 3],
        [3, 6, 1, 4, 0, 7, 2, 5],
        [4, 6, 0, 3, 7, 5, 2, 1],
      ];
      const order = required(permutations[b % permutations.length]);
      for (let i = 0; i < 8; i++) {
        const lineup = Array.from({ length: n }, (_, k) =>
          required(strategies[required(order[(i + k) % 8])]),
        );
        const seed = `field:${b}:${n}:${i}`;
        out.push({ lineup, seed }, { lineup: lineup.slice().reverse(), seed });
      }
    }
  }
  return out;
}
// Same starting world and opponents. Remove only the specified orders after
// candidate selection. Later plans react to the changed world as usual.
export const transportOrders = ["cycleway", "bus", "metro", "station", "rail_pact", "fare_relief"];
export function controls(rounds: number): Fixture[] {
  const out: Fixture[] = [];
  for (const fixture of fixtures(rounds)) {
    const lineup = fixture.lineup;
    if (![2, 8].includes(lineup.length)) continue;
    if (lineup.includes("transit"))
      out.push({ ...fixture, variant: "no-transport" }, { ...fixture, variant: "no-flats" });
    if (lineup.includes("balanced")) out.push({ ...fixture, variant: "cautious" });
  }
  for (const n of [2, 4, 8])
    for (let i = 0; i < rounds * 4; i++)
      out.push({ seed: `mirror:${i}:${n}`, lineup: Array(n).fill("caretaker"), variant: "mirror" });
  return out;
}
// These controls remove a choice after planning without freeing up the
// slot for another purchase. All other scripts and future decisions adapt.
// Unprefixed controls use classic Growth. The probe-* controls use managed
// Growth. The skip-* controls use dccf74a and omit-* uses d47facc.
export const omissions = {
  "omit-transit-tax": { policy: "transit", ids: ["income_tax"] },
  "omit-services-tax": { policy: "services", ids: ["income_tax"] },
  "omit-transit-parks": { policy: "transit", ids: ["park"] },
  "omit-transit-retrofit": { policy: "transit", ids: ["retrofit"] },
  "omit-transit-waiver": { policy: "transit", ids: ["fare_relief"] },
  "omit-transit-school": { policy: "transit", ids: ["school"] },
  "omit-transit-elder": { policy: "transit", ids: ["elder_care"] },
  "omit-balanced-flats": { policy: "balanced", ids: ["flats"] },
  "omit-balanced-rail": { policy: "balanced", ids: ["rail_pact", "station"] },
  "omit-balanced-pact": { policy: "balanced", ids: ["care_pact"] },
  "omit-services-welfare": { policy: "services", ids: ["welfare"] },
  "omit-services-outreach": { policy: "services", ids: ["community_outreach"] },
  "omit-services-clinic": { policy: "services", ids: ["field_clinic"] },
  "skip-bus": { policy: "transit", ids: ["bus"] },
  "skip-metro": { policy: "transit", ids: ["metro"] },
  "skip-bike": { policy: "transit", ids: ["cycleway"] },
  "skip-relief": { policy: "transit", ids: ["fare_relief"] },
  "skip-rail": { policy: "transit", ids: ["station", "rail_pact"] },
  "skip-welcome": { policy: "growth", ids: ["welcome"] },
  "skip-homes": { policy: "growth", ids: ["infill", "public_homes"] },
  "skip-factory": { policy: "industry", ids: ["factory"] },
  "skip-exports": { policy: "industry", ids: ["freight_yard", "export_bid"] },
  "skip-levy": { policy: "industry", ids: ["employer_levy"] },
  "no-housing": { policy: "growth", ids: ["flats", "infill", "tower", "public_homes"] },
  "no-welcome": { policy: "growth", ids: ["welcome"] },
  "no-retrofit": { policy: "green", ids: ["retrofit"] },
  "no-offices": { policy: "balanced", ids: ["office"] },
  "no-care": { policy: "balanced", ids: ["clinic", "school", "childcare", "elder_care"] },
  "no-balanced-retrofit": { policy: "balanced", ids: ["retrofit"] },

  "probe-no-welfare": { policy: "services", ids: ["welfare"] },
  "probe-no-childcare": { policy: "services", ids: ["childcare"] },
  "probe-no-rail": { policy: "transit", ids: ["station", "rail_pact"] },
  "probe-no-care": { policy: "balanced", ids: ["clinic", "school", "childcare", "elder_care"] },
  "probe-no-retrofit": { policy: "balanced", ids: ["retrofit"] },
} satisfies Record<string, { policy: Strategy; ids: string[] }>;
type Experiment = PolicySet | keyof typeof omissions;
function isOmission(value: string): value is keyof typeof omissions {
  return Object.hasOwn(omissions, value);
}
function policiesFor(experiment: Experiment): PolicySet {
  if (!isOmission(experiment)) return experiment;
  if (experiment.startsWith("omit-")) return "adaptive";
  if (experiment.startsWith("skip-")) return "revised";
  if (experiment.startsWith("probe-")) return "managed";
  return "classic";
}
function experimentFor(value: string): Experiment {
  if (
    value === "responsive" ||
    value === "balanced-alone" ||
    value === "services-alone" ||
    value === "adaptive" ||
    value === "transit-alone" ||
    value === "industry-alone" ||
    value === "growth-alone" ||
    value === "classic" ||
    value === "managed" ||
    value === "revised" ||
    value === "transit-only" ||
    value === "services-only" ||
    isOmission(value)
  )
    return value;
  throw Error("unknown experiment");
}

// Snapshot twenty term closes without changing live state or the referee protocol.
export const emptyMetrics = () => ({
  spent: 0,
  power: 0,
  hires: 0,
  seats: 0,
  boardings: 0,
  lineYears: 0,
  fundedSites: 0,
  unstaffedSites: 0,
  unstaffedSpend: 0,
  factory: 0,
  filled: 0,
  shipped: 0,
  homes: 0,
  served: 0,
});
function recordOperations(city: City, totals: ReturnType<typeof emptyMetrics>) {
  for (const a of city.assets) {
    if (!a.group && (a.kind === "bus" || a.kind === "metro")) {
      totals.spent += a.spent;
      totals.power += a.power;
      totals.hires += a.hires;
      totals.seats += a.slots + a.reverseSlots;
      totals.boardings += a.used;
      totals.lineYears++;
    }
    if (a.site && a.spent > 0 && ["health", "education", "safety"].includes(a.department)) {
      totals.fundedSites++;
      if (a.hires === 0) {
        totals.unstaffedSites++;
        totals.unstaffedSpend += a.spent;
      }
    }
    if (a.kind === "factory") {
      totals.factory += a.capacity;
      totals.filled += a.filled;
    }
    if (a.kind === "freight_yard") totals.shipped += a.used;
  }
  for (const w of city.wards) {
    totals.homes += w.market + w.supported;
    totals.served += w.servicedMarket + w.servicedPublic;
  }
}

export function simulate(
  { seed, lineup, variant = "baseline" }: Fixture,
  withCouncil = false,
  experiment: Experiment = "responsive",
) {
  const drop = isOmission(experiment) ? omissions[experiment] : undefined;
  const policies = policiesFor(experiment);
  let world = createWorld(
    lineup.map((_, i) => mkSeatId(i)),
    seed,
  );
  const metrics =
    withCouncil && lineup.length === 8 && variant === "baseline"
      ? lineup.map(emptyMetrics)
      : undefined;
  const rows: Receipt[] = [];
  const counts = lineup.map(() => 0);
  const actions = lineup.map((): Record<string, number> => ({}));
  const activity = lineup.map(() => ({ letters: 0, offers: 0, contracts: 0, agreements: 0 }));
  while (world.year < 100) {
    const submissions = withCouncil
      ? world.cities.map((c) => speak(world, c, required(lineup[c.id])))
      : null;
    const council = submissions ? deliverCouncil(world, submissions) : null;
    if (submissions && world.year === 0) world = found(world, submissions);
    const offers = council ? offersFor(world).length : 0;
    if (council)
      for (const city of world.cities) {
        const totals = required(activity[city.id]);
        totals.letters += council.letters.filter((l) => l.from === city.seat).length;
        totals.offers += offers;
      }
    const plans = world.cities.map((c) => {
      const policy = required(lineup[c.id]);
      const cautious = (variant === "cautious" || variant === "faceoff") && policy === "balanced";
      const original = strategy(world, c, policy, cautious, policies);
      const p = council ? respond(world, c, policy, council, original, cautious) : original;
      if (policy === "transit" && p.kind === "plan") {
        if (variant === "no-transport" || variant === "faceoff")
          p.orders = p.orders.filter((o) => !transportOrders.includes(o.id));
        if (variant === "no-flats") p.orders = p.orders.filter((o) => o.id !== "flats");
      }
      if (p.kind === "plan" && drop?.policy === policy)
        p.orders = p.orders.filter((o) => !drop.ids.includes(o.id));
      const q = quote(world, c, p);
      if (!q.ok) throw Error(`${seed}: ${q.reason}`);
      counts[c.id] = (counts[c.id] ?? 0) + q.orders.length;
      const uses = required(actions[c.id]);
      for (const o of q.orders) uses[o.id] = (uses[o.id] ?? 0) + 1;
      return p.kind === "plan" ? { ...p, orders: q.orders } : p;
    });
    rows.push(...resolve(world, plans));
    if (council)
      for (const city of world.cities) {
        const totals = required(activity[city.id]);
        if (metrics) recordOperations(city, required(metrics[city.id]));
        if (city.contract) totals.contracts++;
        totals.agreements += city.pacts.filter((p) => p.start === world.year - 3).length;
      }
  }
  return world.cities.map((c) => {
    const years = rows.filter((r) => r.city === c.id);
    return {
      seed,
      variant,
      ...(metrics ? { metrics: required(metrics[c.id]) } : {}),
      n: lineup.length,
      city: c.id,
      strategy: required(lineup[c.id]),
      orders: counts[c.id],
      actions: actions[c.id],
      ...(withCouncil
        ? {
            activity: {
              ...required(activity[c.id]),
              entries: c.diary.length,
              outreachYears: years.filter((r) => r.funded.includes("community_outreach")).length,
              crimes: years.reduce((n, r) => n + r.ledger.civic.crimes, 0),
              fires: years.reduce((n, r) => n + r.ledger.civic.fires, 0),
              solved: years.reduce((n, r) => n + r.ledger.civic.solved, 0),
              unsolved: c.ledger.civic.unsolved,
              contained: years.reduce((n, r) => n + r.ledger.civic.contained, 0),
              privateNet: years.reduce(
                (n, r) => n + r.ledger.privateRevenue - r.ledger.privateCost,
                0,
              ),
            },
          }
        : {}),
      score: c.score,
      averageHappiness: required(c.averageHappiness ?? undefined),
      happinessPoints: c.happinessPoints,
      rank: 1 + world.cities.filter((x) => x.score > c.score).length,
      // Century means are diagnostics for the scripts only.
      ratings: c.ratings.map(
        (_, i) => years.reduce((n, r) => n + required(r.ratings[i]), 0) / (100 * years.length),
      ),
      snapshots: years
        .filter((y) => [1, 5, 20, 50, 100].includes(y.year))
        .map((y) => [y.year, y.people, y.ledger.jobs, y.pool, y.score, y.cash / 25000]),
      shortfallYears: years.filter(
        (y) =>
          y.ledger.upkeep >
          y.ledger.open +
            y.ledger.loan -
            y.ledger.capital -
            y.ledger.held -
            y.ledger.debtPaid -
            y.escrow,
      ).length,
      births: years.reduce((s, y) => s + y.ledger.births, 0),
      deaths: years.reduce((s, y) => s + y.ledger.deaths, 0),
      directMoves: years.reduce((s, y) => s + y.ledger.outgoing, 0),
      outsideArrivals: years.reduce((s, y) => s + y.ledger.arrivals, 0),
      commuterYears: years.reduce((s, y) => s + y.ledger.commuters, 0),
      directNet: years.reduce((s, y) => s + y.ledger.incoming - y.ledger.outgoing, 0),
      outsideNet: years.reduce((s, y) => s + y.ledger.arrivals - y.ledger.departures, 0),
    };
  });
}

if (import.meta.main) {
  const [rounds = 1, shard = 0, shards = 1] = Bun.argv.slice(2).map(Number);
  if (
    ![rounds, shard, shards].every(Number.isSafeInteger) ||
    rounds < 1 ||
    shard < 0 ||
    shard >= shards
  )
    throw Error("Expected positive rounds and a shard index in [0, shards)");
  const mode = Bun.argv[6] ?? "original";
  if (!["original", "council"].includes(mode)) throw Error("unknown mayor policy mode");
  const experiment = experimentFor(Bun.argv[7] ?? "responsive");
  const group = Bun.argv[5] ?? "baseline";
  if (
    ![
      "baseline",
      "controls",
      "faceoff",
      "eight",
      "growth",
      "specialists",
      "holdout",
      "holdout-omitted",
      "omitted",
    ].includes(group)
  )
    throw Error("unknown fixture group");
  const scheduled: Fixture[] =
    group === "controls"
      ? controls(rounds)
      : fixtures(rounds, group.startsWith("holdout") ? 4 : 0).flatMap((f): Fixture[] => {
          if (group === "specialists" && !affected(f)) return [];
          if (group === "omitted" || group === "holdout-omitted")
            return f.lineup.length === 8 ? [{ ...f, variant: "no-transport" }] : [];
          if (group === "growth" && !f.lineup.includes("growth")) return [];
          if (
            (group === "eight" || group === "holdout" || group === "faceoff") &&
            f.lineup.length !== 8
          )
            return [];
          return [group === "faceoff" ? { ...f, variant: "faceoff" } : f];
        });
  for (const [i, f] of scheduled.entries()) {
    if (i % shards !== shard) continue;
    console.log(JSON.stringify(simulate(f, mode === "council", experiment)));
  }
}
