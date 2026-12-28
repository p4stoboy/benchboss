import { type City, type Person, rate, required } from "./model";

// Shared with the mayor's observation and the build-time guide.
export const happinessNeeds = {
  Room: "Each occupied home provides space for up to four people.",
  Utilities: "The home has power, water and sewer service.",
  Environment: "Local air quality counts twice as much as quiet. Cleaner, quieter wards earn more.",
  Rent: "The household has a home and rent takes at most 35% of its income.",
  Essentials: "After rent and fares, the household can pay for essentials.",
  Healthcare: "The resident received medical care.",
  Safety: "The resident had protection from crime and fire, accounting for unresolved incidents.",
  Mobility: "The resident reached their main daily destination on a timely, reliable trip.",
  Recreation: "The resident had a recreational visit.",
  "Care, school or work":
    "Under 6 and age 65+ need care. Ages 6–17 need school. Ages 18–64 need work, earning more points as pay after tax and commuting rises from 400 to 800 cents.",
} as const;

export type HappinessPoints = Record<keyof typeof happinessNeeds, number>;
export const needNames = Object.keys(happinessNeeds) as (keyof HappinessPoints)[];
export const emptyPoints = (): HappinessPoints => ({
  Room: 0,
  Utilities: 0,
  Environment: 0,
  Rent: 0,
  Essentials: 0,
  Healthcare: 0,
  Safety: 0,
  Mobility: 0,
  Recreation: 0,
  "Care, school or work": 0,
});

// The same pay and pollution scales feed migration and city diagnostics.
export const PAY_RANGE = 400;
export function livelihoodCredit(net: number) {
  return Math.min(PAY_RANGE, Math.max(0, net - 400));
}

export function environmentQuality(air: number, noise: number) {
  return Math.floor((2 * rate(Math.max(0, 100 - air), 60) + rate(Math.max(0, 30 - noise), 20)) / 3);
}

function activity(p: Person) {
  if (p.age < 6 || p.age >= 65) return p.cared ? 10 : 0;
  if (p.age < 18) return p.educated ? 10 : 0;
  if (p.job < 0) return 0;
  return Math.round((10 * livelihoodCredit(p.wage - p.tax - p.commuteFare)) / PAY_RANGE);
}

interface Experience {
  rent: boolean;
  essentials: boolean;
  healthcare: boolean;
  safety: boolean;
  mobility: boolean;
  recreation: boolean;
  activity: number;
}

// The city and person IDs survive household splits. Take this snapshot before
// birthdays, retirement and moves can change the need or the household bill.
export function residentExperience(city: City) {
  const records: Record<number, Experience> = {};
  for (const h of city.households) {
    for (const p of h.members) {
      records[p.id] = {
        rent: h.home !== "none" && h.affordable,
        essentials: h.gap === 0,
        healthcare: p.treated,
        safety: p.safe,
        mobility: p.mobile,
        recreation: p.culture,
        activity: activity(p),
      };
    }
  }
  return records;
}

// Only the closing roster counts. A newcomer has a real home and ward, but
// no record of services in the destination city until the next dispatch.
export function closingHappiness(city: City, records: ReturnType<typeof residentExperience>) {
  const points = emptyPoints();
  const environment = city.wards.map((w) => Math.round(environmentQuality(w.air, w.noise) / 1000));
  let people = 0;
  for (const h of city.households) {
    const n = h.members.length;
    people += n;
    if (h.home !== "none") {
      points.Room += 10 * Math.min(4, n);
      if (h.serviced) points.Utilities += 10 * n;
    }
    points.Environment += required(environment[h.ward]) * n;
    for (const p of h.members) {
      const year = records[p.id];
      if (!year) continue;
      if (year.rent) points.Rent += 10;
      if (year.essentials) points.Essentials += 10;
      if (year.healthcare) points.Healthcare += 10;
      if (year.safety) points.Safety += 10;
      if (year.mobility) points.Mobility += 10;
      if (year.recreation) points.Recreation += 10;
      points["Care, school or work"] += year.activity;
    }
  }
  const total = Object.values(points).reduce((sum, value) => sum + value, 0);
  return {
    happinessPoints: points,
    averageHappiness: people ? total / people : 0,
    score: total / 100,
  };
}
