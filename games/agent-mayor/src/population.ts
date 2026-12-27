import { migrate, resident } from "./migration";
import { type City, type Household, type Ward, type World, draw, rate, required } from "./model";
import { forecast } from "./services";
import type { Routes } from "./transport";

export { populate } from "./migration";

export const outcomes = [
  "Housing",
  "Livelihoods",
  "Healthcare",
  "Education",
  "Mobility",
  "Safety",
  "Utilities",
  "Culture",
  "Environment",
  "Growth",
  "Finances",
  "Life expectancy",
  "Sustainability",
  "Retention",
] as const;
export const weights = [10, 10, 9, 9, 8, 7, 7, 5, 5, 6, 9, 5, 5, 5] as const;

// Single-year ages matter on both sides of a five-year policy boundary.
const mortality = Array.from({ length: 101 }, (_, age) =>
  age === 0
    ? 45
    : age < 6
      ? 3
      : age < 18
        ? 2
        : age < 25
          ? 5
          : age < 45
            ? 10
            : age < 65
              ? 45
              : age < 80
                ? 220
                : age < 90
                  ? 650
                  : age < 100
                    ? 1800
                    : 10000,
);

function mortalityFactor(care: number, air: number, safety: number): number {
  return 70 + Math.floor((60 * (100 - care) + 30 * (100 - air) + 10 * (100 - safety)) / 100);
}

export function lifeTable(care: number, elder: number, air: number, safety: number) {
  const working = mortalityFactor(care, air, safety);
  const senior = mortalityFactor(Math.floor((care + elder) / 2), air, safety);
  const risk = mortality.map((base, age) =>
    age === 100 ? 10000 : Math.floor((base * (age < 65 ? working : senior)) / 100),
  );
  let alive = 1000000;
  let total = 0;
  for (const q of risk) {
    const next = Math.floor((alive * (10000 - q)) / 10000);
    total += alive + next;
    alive = next;
  }
  return { risk, expectancy: Math.floor(total / 20000) };
}

function fertility(age: number): number {
  return age < 18 ? 0 : age < 25 ? 120 : age < 35 ? 500 : age < 45 ? 350 : 0;
}
/** The same demand in an unserved ward weighs more than a uniform shortfall. */
export function coverage(served: number[], demand: number[]): number {
  let total = 0;
  let count = 0;
  let worst = 10000;
  for (let i = 0; i < demand.length; i++) {
    const n = demand[i] ?? 0;
    if (!n) continue;
    const supplied = served[i] ?? 0;
    total += supplied;
    count += n;
    worst = Math.min(worst, rate(supplied, n));
  }
  return count ? Math.floor((4 * rate(total, count) + worst) / 5) : 0;
}

function ageBand(age: number): number {
  return age < 6 ? 0 : age < 18 ? 1 : age < 25 ? 2 : age < 45 ? 3 : age < 65 ? 4 : age < 80 ? 5 : 6;
}

function cohortShift(households: Household[]) {
  let workers = 0;
  const service = Array.from({ length: 4 }, () => ({ pupils: 0, seniors: 0, oldest: 0 }));
  const bands = [0, 0, 0, 0, 0, 0, 0];
  for (const h of households) {
    const demand = service[h.ward];
    if (!demand) throw Error("Missing forecast ward");
    for (const p of h.members) {
      const band = ageBand(p.age);
      bands[band] = (bands[band] ?? 0) + 1;
      const age = p.age + 5;
      if (age >= 80) demand.oldest++;
      else if (age >= 65) demand.seniors++;
      else if (age >= 18) workers++;
      else if (age >= 6) demand.pupils++;
    }
  }
  return { workers, service, bands };
}
// Integer credit units keep the same signal in scores and migration.
const PAY_RANGE = 400;
function livelihoodCredit(net: number) {
  return Math.min(PAY_RANGE, Math.max(0, net - 400));
}

function environmentQuality(air: number, noise: number) {
  return Math.floor((2 * rate(Math.max(0, 100 - air), 60) + rate(Math.max(0, 30 - noise), 20)) / 3);
}

function sample() {
  return {
    residents: 0,
    workers: 0,
    pupils: 0,
    housed: 0,
    living: 0,
    treated: 0,
    educated: 0,
    mobile: 0,
    safe: 0,
    utilities: 0,
    recreation: 0,
    water: 0,
    homes: 0,
    familyHomes: 0,
    noDeficit: 0,
    children: 0,
    childcare: 0,
    elders: 0,
    elderCare: 0,
    applicants: [0, 0, 0],
    employed: [0, 0, 0],
    hired: 0,
  };
}
type Sample = ReturnType<typeof sample>;
function record(w: Sample, h: Household) {
  const n = h.members.length;
  w.residents += n;
  w.homes++;
  if (h.affordable && h.home !== "none") {
    w.housed += Math.min(4, n);
    if (n <= 4) w.familyHomes++;
  }
  if (h.home !== "none" && h.serviced) w.utilities += n;
  if (h.home !== "none" && h.water) w.water += n;
  if (h.gap === 0) w.noDeficit++;
  for (const p of h.members) {
    if (p.age < 6) {
      w.children++;
      if (p.cared) w.childcare++;
    } else if (p.age < 18) {
      w.pupils++;
      if (p.educated) w.educated++;
    } else if (p.age < 65) {
      w.workers++;
      const credit = p.job >= 0 ? livelihoodCredit(p.wage - p.tax - p.commuteFare) : 0;
      w.living += credit;
      if (!p.absent) {
        const group = p.skill;
        w.applicants[group] = (w.applicants[group] ?? 0) + 1;
        w.employed[group] = (w.employed[group] ?? 0) + credit;
        if (p.job >= 0) w.hired++;
      }
    } else {
      const units = p.age >= 80 ? 2 : 1;
      w.elders += units;
      if (p.cared) w.elderCare += units;
    }
    if (p.treated) w.treated++;
    if (p.mobile) w.mobile++;
    if (p.safe) w.safe++;
    if (p.culture) w.recreation++;
  }
}

function measures(w: Sample, ward: Ward) {
  // The first nine rows match the scorecard. The following signals feed
  // fertility, mortality and the separate migration preferences.
  const [ordinary, skilled, advanced] = w.applicants;
  const n = w.residents;
  const counts = [
    w.housed,
    w.living,
    w.treated,
    w.educated,
    w.mobile,
    w.safe,
    w.utilities,
    w.recreation,
    n * environmentQuality(ward.air, ward.noise),
    w.familyHomes,
    w.childcare,
    w.noDeficit,
    w.elderCare,
    ...w.employed,
    w.hired,
  ];
  const demand = [
    n,
    w.workers * PAY_RANGE,
    n,
    w.pupils,
    n,
    n,
    n,
    n,
    n * 10000,
    w.homes,
    w.children,
    w.homes,
    w.elders,
    ...w.applicants.map((n) => n * PAY_RANGE),
    (ordinary ?? 0) + (skilled ?? 0) + (advanced ?? 0),
  ];
  return { counts, demand };
}

// Headcount only earns credit while the city supplies residents and can
// support their services. Empty seats and unconnected homes add nothing.
export function growthRating(
  supplied: number,
  fulfilled: number,
  requested: number,
  recurring: number,
  obligations: number,
): number {
  const base = rate(supplied, 2500);
  const expansion = rate(Math.max(0, supplied - 2500), 750);
  const service = rate(fulfilled, requested);
  const funding = obligations ? rate(recurring, obligations) : 10000;
  return Math.floor(((base + 3 * expansion) * service * funding) / (4 * 10000 ** 2));
}

function profile(city: City) {
  const samples = city.wards.map(sample);
  for (const h of city.households) {
    const s = samples[h.ward];
    if (!s) throw Error("Invalid resident ward");
    record(s, h);
  }
  const rows = samples.map((s, i) => measures(s, required(city.wards[i])));
  const opening = samples.reduce((n, s) => n + s.residents, 0);
  const cityMeans = Array.from({ length: 17 }, (_, i) => {
    const n = rows.reduce((sum, r) => sum + (r.demand[i] ?? 0), 0);
    const got = rows.reduce((sum, r) => sum + (r.counts[i] ?? 0), 0);
    return n ? (100 * got) / n : 50;
  });
  const wards = city.wards.map((ward, i) => {
    const row = rows[i];
    const s = samples[i];
    if (!s || !row) throw Error("Invalid service ledger");
    ward.healthPct = s.residents ? Math.floor((s.treated * 100) / s.residents) : -1;
    ward.utilityPct = s.residents ? Math.floor((s.utilities * 100) / s.residents) : -1;
    ward.waterPct = s.residents ? Math.floor((s.water * 100) / s.residents) : -1;
    const today = row.counts.map((served, k) => {
      const n = row.demand[k];
      if (n) return (100 * served) / n;
      if (k === 10) return 75;
      if (k === 12) return s.residents ? (100 * s.treated) / s.residents : 70;
      return cityMeans[k] ?? 50;
    });
    ward.history.push(today);
    if (ward.history.length > 3) ward.history.shift();
    const mean = (key: number) =>
      Math.floor(ward.history.reduce((sum, v) => sum + (v[key] ?? 0), 0) / ward.history.length);
    const housing = mean(0);
    const care = mean(2);
    const education = mean(3);
    const mobility = mean(4);
    const safety = mean(5);
    const air = mean(8);
    const child = mean(10);
    const elder = mean(12);
    const family = 50 + Math.floor((30 * mean(9) + 25 * child + 25 * mean(11)) / 100);
    const table = s.residents ? lifeTable(care, elder, air, safety) : lifeTable(70, 70, 70, 70);
    const quality: number[] = [];
    for (let tier = 0; tier < 4; tier++) {
      const employment = mean(13 + tier);
      const fixed =
        25 * employment + 20 * housing + 15 * care + 10 * safety + 10 * mobility + 5 * air;
      for (const need of [education, child, elder]) {
        quality.push(opening ? Math.floor((fixed + 15 * need) / 100) : 50);
      }
    }
    return { family, table, quality };
  });
  const l = city.ledger;
  const ratings = Array.from({ length: 9 }, (_, i) =>
    coverage(
      rows.map((r) => r.counts[i] ?? 0),
      rows.map((r) => r.demand[i] ?? 0),
    ),
  );
  const supplied = samples.reduce((n, s) => n + s.utilities, 0);
  const fulfilled = samples.reduce((n, s) => n + s.treated + s.safe + s.educated, 0);
  const requested = samples.reduce((n, s) => n + 2 * s.residents + s.pupils, 0);
  const expectancy = Math.floor(wards.reduce((n, w) => n + w.table.expectancy, 0) / 4);
  ratings.push(
    growthRating(supplied, fulfilled, requested, l.recurring, l.obligations),
    rate(l.recurring, Math.ceil((l.obligations * 11) / 10)),
    rate(Math.max(0, expectancy - 7000), 1500),
  );
  return { opening, ratings, wards };
}

// The roster is private scratch owned by this annual settlement. Compact the
// surviving members in place. Every draw uses its own event channel and id.
function age(
  world: World,
  city: City,
  data: ReturnType<typeof profile>,
  nextCare: Record<number, boolean>,
) {
  const { ledger } = city;
  ledger.deathBands = [0, 0, 0, 0, 0, 0, 0];
  for (const h of city.households) {
    const w = data.wards[h.ward];
    if (!w) throw Error("Missing demographic rates");
    const dependentOnly = !h.members.some((p) => p.age >= 18);
    let unmet = false;
    let contributions = 0;
    let count = 0;
    for (const p of h.members) {
      if ((p.age < 6 || p.age >= 65 || dependentOnly) && !p.cared) unmet = true;
      const risk = w.table.risk[p.age] ?? 10000;
      if (draw(world.seed, world.year, 115, p.id) % 10000 < risk) {
        ledger.deaths++;
        const band = ageBand(p.age);
        ledger.deathBands[band] = (ledger.deathBands[band] ?? 0) + 1;
        continue;
      }
      contributions += fertility(p.age);
      if (p.educated && p.age >= 6 && p.age < 18 && p.school < 12) p.school++;
      if (p.trained && p.age >= 18 && p.age < 65 && p.school >= 9 && p.skill < 2) p.skill++;
      p.age++;
      if (p.age === 65) {
        p.job = -1;
        p.workplace = -1;
      }
      h.members[count++] = p;
    }
    h.members.length = count;
    if (unmet) nextCare[h.id] = true;
    const chance = Math.min(10000, Math.floor((contributions * w.family) / 100));
    if (chance && draw(world.seed, world.year, 116, h.id) % 10000 < chance) {
      h.members.push(resident(world, 0));
      ledger.births++;
    }
    h.tenure++;
  }
  city.households = city.households.filter((h) => h.members.length > 0);
}

/** Settle all cities against one snapshot before consuming any shared homes. */
export function demography(world: World, postCommute: Routes, routes: Routes = postCommute): void {
  const profiles = world.cities.map(profile);
  const pool = world.pool;
  const nextCare: Record<number, boolean> = {};
  for (const [index, city] of world.cities.entries()) {
    const start = profiles[index];
    if (!start) throw Error("Missing demography");
    age(world, city, start, nextCare);
  }
  const exits = migrate(
    world,
    profiles.map((p) => p.wards.map((w) => w.quality)),
    routes,
    nextCare,
  );
  let direct = 0;
  let outside = 0;
  for (const [index, city] of world.cities.entries()) {
    const start = profiles[index];
    if (!start) throw Error("Missing score");
    const l = city.ledger;
    const { workers, service, bands } = cohortShift(city.households);
    l.ageBands = bands;
    if (world.year === 1) city.initialJobs = l.jobs;
    const needed = Math.max(l.jobs, Math.ceil((city.initialJobs * 4) / 5));
    const workforce = needed ? rate(workers, needed) : 10000;
    const care = forecast(city, postCommute, service);
    const survivors = start.opening - l.deaths;
    start.ratings.push(
      Math.floor((workforce + care) / 2),
      rate(survivors - (exits[index] ?? 0), survivors),
    );
    city.ratings = start.opening ? start.ratings : start.ratings.fill(0);
    for (const [i, points] of city.ratings.entries()) {
      city.totals[i] = (city.totals[i] ?? 0) + points;
      city.score += points * (weights[i] ?? 0);
    }
    const close = bands.reduce((a, b) => a + b, 0);
    if (close !== survivors + l.births + l.incoming - l.outgoing + l.arrivals - l.departures)
      throw Error("City population failed to reconcile");
    direct += l.incoming - l.outgoing;
    outside += l.departures - l.arrivals;
  }
  const added = world.year % 10 === 0 ? 200 * world.cities.length : 0;
  if (direct !== 0 || world.pool < 0 || pool + outside + added !== world.pool)
    throw Error("Regional population failed to reconcile");
}
