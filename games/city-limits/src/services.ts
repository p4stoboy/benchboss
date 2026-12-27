import { CATALOG } from "./catalog";
import {
  type Asset,
  CREDIT,
  type City,
  type Person,
  WARDS,
  type Ward,
  type World,
  rate,
  required,
} from "./model";
import {
  type Routes,
  type Trip,
  book,
  corridor,
  journey,
  qualifies,
  wouldQualify,
} from "./transport";
import { shuffle } from "./work";

interface Place {
  id: string;
  ward: number;
  left: number;
  source?: Asset;
  localOnly?: boolean;
}
interface Claim {
  person: Person;
  ward: Ward;
  units: number;
}
type Outcome = "treated" | "educated" | "cared" | "culture" | "trained";

// Each resident has one primary journey. Hiring already recorded the actual
// commute for workers. A secondary visit cannot erase or replace a failed
// commute, school trip or care request. Local and pact seats need no network.
function receive(person: Person, outcome: Outcome, trip?: Trip) {
  person[outcome] = true;
  const { age, absent } = person;
  if (
    (outcome === "cared" && (age < 6 || age >= 65)) ||
    (outcome === "educated" && age >= 6 && age < 18) ||
    (outcome === "treated" && age >= 18 && age < 65 && absent)
  )
    person.mobile = !trip || qualifies(trip);
}

function place(asset: Asset, slots = asset.slots): Place {
  return { source: asset, id: asset.id, ward: asset.ward, left: slots };
}

function reserve(p: Place, units: number) {
  p.left -= units;
  if (p.source) p.source.used += units;
}

// Apply the same pre-booking reliability preference between providers.
// Local service stays first, then fare and time break ties within each tier.
function bestPath(city: City, routes: Routes, supplies: Place[], from: number, units: number) {
  let target: Place | undefined;
  let trip: Trip | undefined;
  for (const p of supplies) {
    if (p.localOnly || p.ward === from || p.left < units) continue;
    const path = journey(routes, city.id, from, city.id, p.ward);
    if (!path) continue;
    if (trip) {
      const reliable = wouldQualify(path);
      if (reliable !== wouldQualify(trip)) {
        if (!reliable) continue;
      } else if (path.fare > trip.fare || (path.fare === trip.fare && path.time >= trip.time)) {
        continue;
      }
    }
    trip = path;
    target = p;
  }
  if (!target || !trip || !book(trip)) return;
  reserve(target, units);
  return trip;
}

function deliver(city: City, routes: Routes, supplies: Place[], claims: Claim[], outcome: Outcome) {
  // Local reserve first. No visitor can displace a local request, even if their
  // journey would have the same cost as walking.
  const local = city.wards.map((w) => supplies.filter((p) => p.ward === w.id));
  const waiting: Claim[] = [];
  for (const claim of claims) {
    const { person, units, ward } = claim;
    if (person[outcome]) continue;
    const provider = local[ward.id]?.find((slot) => slot.left >= units);
    if (!provider) {
      waiting.push(claim);
      continue;
    }
    reserve(provider, units);
    receive(person, outcome);
  }
  const spare = supplies.filter((p) => p.left && !p.localOnly);
  const missed: Claim[] = [];
  for (const claim of waiting) {
    const path = bestPath(city, routes, spare, claim.ward.id, claim.units);
    if (!path) {
      missed.push(claim);
      continue;
    }
    receive(claim.person, outcome, path);
    claim.person.fare += path.fare;
  }
  return missed;
}

function rooms(city: City) {
  const clinic: Place[] = [];
  const school: Place[] = [];
  const child: Place[] = [];
  const elder: Place[] = [];
  const college: Place[] = [];
  const culture: Place[] = [];
  const patrol: Place[] = [];
  const fire: Place[] = [];
  const dispatch: Place[] = [];
  const assets = city.assets.slice().sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const asset of assets) {
    const p = place(asset);
    switch (asset.kind) {
      case "clinic":
      case "hospital":
        clinic.push(p);
        break;
      case "school":
        school.push(p);
        break;
      case "library":
        school.push({ id: p.id, ward: p.ward, left: asset.secondary });
        culture.push(p);
        break;
      case "childcare":
        child.push(p);
        break;
      case "elder_care":
        elder.push(p);
        break;
      case "college":
        college.push(p);
        break;
      case "arts_hall":
      case "park":
      case "arena":
        culture.push(p);
        break;
      case "police_station":
        patrol.push(p);
        break;
      case "fire_station":
        fire.push(p);
        break;
      case "dispatch":
        dispatch.push(p);
        break;
    }
  }
  for (const o of city.emergency) {
    if (o.id !== "field_clinic") continue;
    const ward = WARDS.findIndex((w) => w === o.ward);
    // Use temporary local places first. They cannot be sold overseas.
    clinic.unshift({
      id: o.id,
      ward,
      left: required(CATALOG.field_clinic).capacity,
      localOnly: true,
    });
  }
  return { clinic, school, child, elder, college, culture, patrol, fire, dispatch };
}

function protect(city: City, routes: Routes, capacity: ReturnType<typeof rooms>, roster: Claim[]) {
  const { fire, patrol, dispatch } = capacity;
  for (const { civic } of city.wards) {
    civic.patrolCovered = 0;
    civic.fireCovered = 0;
  }
  // Book each service independently. A missing fire crew cannot cancel patrols.
  const waiting: { claim: Claim; hasFire: boolean; hasPatrol: boolean }[] = [];
  for (const claim of roster) {
    const { ward, person } = claim;
    const here = (p: Place) => p.left > 0 && p.ward === ward.id;
    const f = fire.find(here);
    const police = patrol.find(here);
    if (f) {
      reserve(f, 1);
      ward.civic.fireCovered++;
    }
    if (police) {
      reserve(police, 1);
      ward.civic.patrolCovered++;
    }
    person.safe = !!f && !!police;
    if (!person.safe && dispatch.length) waiting.push({ claim, hasFire: !!f, hasPatrol: !!police });
  }
  function lend(places: Place[], ward: Ward) {
    const desk = dispatch.find((p) => p.left > 0);
    if (!desk) return false;
    const provider = places.find((p) => p.left > 0 && corridor(routes, city.id, p.ward, ward.id));
    if (!provider) return false;
    reserve(desk, 1);
    reserve(provider, 1);
    return true;
  }
  for (const request of waiting) {
    const { ward, person } = request.claim;
    if (!request.hasFire && lend(fire, ward)) {
      ward.civic.fireCovered++;
      request.hasFire = true;
    }
    if (!request.hasPatrol && lend(patrol, ward)) {
      ward.civic.patrolCovered++;
      request.hasPatrol = true;
    }
    person.safe = request.hasFire && request.hasPatrol;
  }
}

function requests(city: City) {
  const people: Claim[] = [];
  const child: Claim[] = [];
  const elder: Claim[] = [];
  const pupils: Claim[] = [];
  const ordinary: Claim[] = [];
  const skilled: Claim[] = [];
  for (const h of city.households) {
    const ward = city.wards[h.ward];
    if (!ward) throw Error("unknown residence");
    const orphaned = !h.members.some((p) => p.age >= 18);
    for (const person of h.members) {
      const claim = { person, ward, units: 1 };
      people.push(claim);
      const childUnits = Number(person.age < 6) + Number(orphaned);
      if (childUnits) child.push(childUnits === 1 ? claim : { person, ward, units: childUnits });
      if (person.age >= 65) elder.push(person.age < 80 ? claim : { person, ward, units: 2 });
      if (person.age >= 6 && person.age < 18) pupils.push(claim);
      if (person.age >= 18 && person.age < 65 && person.school >= 9 && !person.trained) {
        if (person.skill === 0) ordinary.push(claim);
        if (person.skill === 1) skilled.push(claim);
      }
    }
  }
  return { people, child, elder, pupils, ordinary, skilled };
}

interface Exchange {
  city: City;
  host: City;
  patients: Claim[];
  rooms: Place[];
  sold: number;
  limit: number;
}

// Round-robin in seeded pact order. All residents have already tried both
// local and domestic journeys. A shuttle seat travels with the imported place.
function trade(world: World, service: "clinic" | "school", supplies: Place[][], misses: Claim[][]) {
  const contracts: Exchange[] = [];
  const quarter = CREDIT / 4;
  for (const city of world.cities) {
    const patients = misses[city.id];
    if (!patients?.length) continue;
    for (const pact of city.pacts) {
      if (
        pact.kind !== "care_pact" ||
        pact.service !== service ||
        pact.start > world.year ||
        pact.end < world.year
      )
        continue;
      const host = world.cities[pact.partner];
      const rooms = supplies[pact.partner];
      const limit = Math.min(
        required(CATALOG.care_pact).capacity,
        Math.floor(pact.hold / quarter) * 10,
      );
      if (host && rooms && limit > 0)
        contracts.push({ city, host, patients, rooms, sold: 0, limit });
    }
  }
  shuffle(contracts, world, service === "clinic" ? 61 : 62);
  let served = true;
  while (served) {
    served = false;
    for (const t of contracts) {
      if (!t.patients.length || t.sold >= t.limit) continue;
      const provider = t.rooms.find((p) => p.left > 0 && !p.localOnly);
      if (!provider) continue;
      const claim = t.patients.pop();
      if (!claim) continue;
      reserve(provider, 1);
      if (t.sold % 10 === 0) {
        t.city.ledger.imports += quarter;
        t.host.ledger.exports += quarter;
      }
      receive(claim.person, service === "school" ? "educated" : "treated");
      claim.ward.traffic++;
      t.sold++;
      served = true;
    }
  }
}

export function serve(world: World, routes: Routes) {
  const locations = world.cities.map((c) => ({ city: c, places: rooms(c), need: requests(c) }));
  for (const { city, places, need } of locations) {
    for (const w of city.wards) {
      w.accessible =
        city.assets.some((a) => a.ward === w.id && (a.filled > 0 || a.hires > 0)) ||
        places.clinic.some((p) => p.left > 0 && p.ward === w.id);
    }
    deliver(city, routes, places.child, shuffle(need.child, world, 63, city.id), "cared");
    deliver(city, routes, places.elder, shuffle(need.elder, world, 64, city.id), "cared");
  }
  const schools = locations.map(({ city, places, need }) =>
    deliver(city, routes, places.school, shuffle(need.pupils, world, 65, city.id), "educated"),
  );
  trade(
    world,
    "school",
    locations.map((loc) => loc.places.school),
    schools,
  );
  const clinics = locations.map(({ city, places, need }) =>
    deliver(city, routes, places.clinic, shuffle(need.people, world, 66, city.id), "treated"),
  );
  trade(
    world,
    "clinic",
    locations.map((loc) => loc.places.clinic),
    clinics,
  );
  for (const { city, places, need } of locations) {
    protect(city, routes, places, shuffle(need.people, world, 67, city.id));
    const fair = city.active.find((o) => o.id === "job_fair");
    if (fair) {
      let open = required(CATALOG.job_fair).capacity;
      for (const { person, ward } of shuffle(need.ordinary, world, 68, city.id)) {
        if (WARDS[ward.id] !== fair.ward) continue;
        person.trained = true;
        if (--open === 0) break;
      }
    }
    // First qualifications and upgrades share one local-first queue.
    // Deliver skips residents already trained at the fair.
    if (places.college.length) {
      const applicants = shuffle(need.ordinary.concat(need.skilled), world, 69, city.id);
      deliver(city, routes, places.college, applicants, "trained");
    }
    deliver(city, routes, places.culture, shuffle(need.people, world, 70, city.id), "culture");
  }
}

// This projection uses only a scratch copy of post-commute routes. Allocate
// two-place claims whole, then fill smaller requests in the same ward before
// testing remote providers. It never reserves a real seat or a future draw.
export function forecast(
  city: City,
  routes: Routes,
  projected: { pupils: number; seniors: number; oldest: number }[],
): number {
  const { school, elder } = rooms(city);
  function coverage(places: Place[], isSchool: boolean) {
    const local = city.wards.map((w) => places.filter((p) => p.ward === w.id));
    const unmet: { origin: number; units: number; count: number }[] = [];
    let total = 0;
    let served = 0;
    for (const [ward, demand] of projected.entries()) {
      const counts = isSchool ? [0, demand.pupils] : [demand.oldest, demand.seniors];
      for (const [i, count] of counts.entries()) {
        if (!count) continue;
        const units = 2 - i;
        let remaining = count;
        total += units * count;
        for (const p of local[ward] ?? []) {
          const n = Math.min(remaining, Math.floor(p.left / units));
          p.left -= units * n;
          served += units * n;
          remaining -= n;
        }
        if (remaining) unmet.push({ origin: ward, units, count: remaining });
      }
    }
    for (const { origin, units, count } of unmet) {
      for (let n = 0; n < count; n++) {
        if (!bestPath(city, routes, places, origin, units)) break;
        served += units;
      }
    }
    return total === 0 ? 10000 : rate(served, total);
  }
  // Disconnect live asset counters before simulating cross-ward travel.
  for (const p of [...school, ...elder]) p.source = undefined;
  return Math.floor((coverage(elder, false) + coverage(school, true)) / 2);
}
