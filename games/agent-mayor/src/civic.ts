import { type City, WARDS, type World, draw, rate, required, split } from "./model";

export interface CivicStats {
  patrolCovered: number;
  fireCovered: number;
  crimes: number;
  solved: number;
  unsolved: number;
  fires: number;
  contained: number;
  unsafe: number;
  losses: number;
}

export function emptyCivic(): CivicStats {
  return {
    patrolCovered: 0,
    fireCovered: 0,
    crimes: 0,
    solved: 0,
    unsolved: 0,
    fires: 0,
    contained: 0,
    unsafe: 0,
    losses: 0,
  };
}

const fields = Object.keys(emptyCivic()) as (keyof CivicStats)[];

// Preserve fractional capacity in expectation, even for small wards.
function capacity(covered: number, load: number, roll: number) {
  return Math.floor(covered / load) + Number(roll % load < covered % load);
}

function reports(world: World, city: City) {
  const people = city.wards.map(() => 0);
  for (const h of city.households) people[h.ward] = required(people[h.ward]) + h.members.length;
  const wards = city.wards.map(({ id, civic }) => ({
    patrol: rate(civic.patrolCovered, required(people[id])),
    outreach: city.active.some((o) => o.id === "community_outreach" && o.ward === WARDS[id]),
    stats: {
      ...emptyCivic(),
      patrolCovered: civic.patrolCovered,
      fireCovered: civic.fireCovered,
      unsolved: civic.unsolved,
    },
  }));
  for (const h of city.households) {
    if (!h.members.length) continue;
    const { patrol, outreach, stats } = required(wards[h.ward]);
    const prevention = outreach ? 60 : 100;
    const base = h.gap > 0 ? 700 : 500;
    const risk = Math.floor((base * (100000 - 6 * patrol) * prevention) / 10000000);
    if (draw(world.seed, world.year, 120, h.id) % 10000 < risk) stats.crimes++;
    const fireRisk = ((h.serviced ? 40 : 200) * prevention) / 100;
    if (h.home !== "none" && draw(world.seed, world.year, 121, h.id) % 10000 < fireRisk)
      stats.fires++;
  }
  return wards;
}

export function civic(world: World): void {
  for (const city of world.cities) {
    const wards = reports(world, city);
    const harm = city.wards.map((ward) => {
      const { stats } = required(wards[ward.id]);
      ward.civic = stats;
      const roll = (channel: number) => draw(world.seed, world.year, channel, city.id, ward.id);
      const investigations = capacity(stats.patrolCovered, 60, roll(122));
      const responses = capacity(stats.fireCovered, 240, roll(123));
      // New cases get first call. Closing an old case cannot recover a prior loss.
      const missed = Math.max(0, stats.crimes - investigations);
      stats.solved = Math.min(stats.crimes + stats.unsolved, investigations);
      stats.unsolved += stats.crimes - stats.solved;
      stats.contained = Math.min(stats.fires, responses);
      const escaped = stats.fires - stats.contained;
      stats.losses =
        60 * (stats.crimes - missed) + 400 * missed + 200 * stats.contained + 3000 * escaped;
      // Every open case affects safety until closed. A fresh report
      // carries one extra unit of harm only in the year it was missed.
      return stats.unsolved + missed + 5 * escaped;
    });

    // Only the ward count influences outcomes. Never deduct a resident twice.
    for (const h of city.households) {
      const stats = required(city.wards[h.ward]).civic;
      const limit = required(harm[h.ward]);
      if (stats.unsafe >= limit) continue;
      for (const p of h.members) {
        if (!p.safe) continue;
        p.safe = false;
        if (++stats.unsafe === limit) break;
      }
    }

    const losses = city.wards.map((w) => w.civic.losses);
    const total = losses.reduce((n, x) => n + x, 0);
    const paid = total > city.spending ? split(city.spending, losses) : losses;
    const totals = emptyCivic();
    for (const { id, civic } of city.wards) {
      civic.losses = required(paid[id]);
      for (const key of fields) totals[key] += civic[key];
    }
    city.spending -= totals.losses;
    city.ledger.civic = totals;
  }
}
