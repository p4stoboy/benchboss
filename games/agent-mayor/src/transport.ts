import { distance, hub, localMinutes, roadPath } from "./geometry";
import { connected } from "./grid";
import { type Asset, type City, type Ward, type World, required } from "./model";
import { connection } from "./region";

export const LOCAL_FARE = 100;

// These seats last one operating year. Each passenger consumes every leg of a
// recurring round trip, including any shared terminal bottlenecks.
function append<T>(table: Record<number, T[]>, key: number, item: T) {
  const bucket = table[key] ?? [];
  bucket.push(item);
  table[key] = bucket;
}
interface Seats {
  remaining: number;
  reserve: number;
  condition: number;
  terminal?: Asset;
}
function quota(capacity: number, condition: number): Seats {
  return { remaining: capacity, reserve: Math.floor(capacity / 10), condition };
}
interface Edge {
  id: string;
  to: number;
  minutes: number;
  fare: number;
  regional: boolean;
  seats: Seats[];
  vehicle?: { origin: Ward; capacity: number; boardings: number };
  link?: Asset;
}
export interface Trip {
  fare: number;
  time: number;
  legs: Edge[];
}
export interface Routes {
  paths: Record<number, Trip[]>;
  corridors: Record<number, boolean>;
}

const node = (city: number, ward: number) => city * 4 + ward;
const pair = (from: number, to: number) => from * 32 + to;
const walk = { fare: 0, time: 0, legs: [] };
function available(path: Trip) {
  for (const leg of path.legs) {
    for (const quota of leg.seats) if (quota.remaining <= 0) return false;
  }
  return true;
}

// Prefer a trip of at most 25 minutes with every leg and terminal in at
// least 75% condition and at least its reserve left AFTER this booking.
// Within each tier keep fare, time and stable link order. Fall back to
// any available path up to 45 minutes when no reliable route remains.
export function journey(
  routes: Routes,
  city: number,
  from: number,
  destination: number,
  to: number,
): Trip | undefined {
  if (city === destination && from === to) return walk;
  const choices = routes.paths[pair(node(city, from), node(destination, to))];
  if (!choices) return;
  return choices.find(wouldQualify) ?? choices.find(available);
}

export function reach(routes: Routes, city: number, from: number, destination: number, to: number) {
  return (
    (city === destination && from === to) ||
    routes.paths[pair(node(city, from), node(destination, to))] !== undefined
  );
}

export function corridor(routes: Routes, city: number, from: number, to: number) {
  return routes.corridors[pair(node(city, from), node(city, to))] === true;
}

export function book(trip: Trip) {
  // Each live directional link starts empty every year. Each group of ten
  // bus passengers or forty metro/rail passengers starts one vehicle at
  // its first boarding. Cycleways and projections create no traffic.
  if (!available(trip)) return false;
  for (const leg of trip.legs) {
    for (const quota of leg.seats) {
      quota.remaining--;
      if (quota.terminal) quota.terminal.used++;
    }
    const { vehicle } = leg;
    if (vehicle) {
      if (vehicle.boardings % vehicle.capacity === 0) vehicle.origin.traffic++;
      vehicle.boardings++;
    }
    if (leg.link) {
      leg.link.used++;
      if (leg.link.privateUntil > 0) leg.link.balance += leg.fare;
    }
  }
  return true;
}

// A local walk has no quotas. Each rail trip uses the line and both stations.
function reliable(trip: Trip, pending: 0 | 1): boolean {
  if (trip.time > 25) return false;
  for (const leg of trip.legs) {
    for (const q of leg.seats) {
      if (q.condition < 75 || q.remaining - pending < q.reserve) return false;
    }
  }
  return true;
}

export function wouldQualify(trip: Trip): boolean {
  return reliable(trip, 1);
}

// Call immediately after booking, when the reservation is already deducted.
export function qualifies(trip: Trip): boolean {
  return reliable(trip, 0);
}

// A readiness projection starts with post-commute seats and has no right to
// collect actual fares, produce traffic, or consume live passenger capacity.
export function copyRoutes(routes: Routes): Routes {
  const paths: Record<number, Trip[]> = {};
  const seats: Record<string, Seats> = {};
  for (const [key, choices] of Object.entries(routes.paths)) {
    for (const trip of choices) {
      if (trip.legs.some((leg) => leg.regional) || !available(trip)) continue;
      // Every local leg has a single directional quota shared across paths.
      const legs = trip.legs.map(({ id, to, minutes, fare, seats: [quota] }) => {
        const key = `${to}/${id}`;
        if (!quota) throw Error("Missing local capacity");
        const copied = seats[key] ?? { ...quota };
        seats[key] = copied;
        return { id, to, minutes, fare, regional: false, seats: [copied] };
      });
      append(paths, Number(key), { fare: trip.fare, time: trip.time, legs });
    }
  }
  return { paths, corridors: routes.corridors };
}

function pathOrder(a: Trip, b: Trip) {
  const delta = a.fare - b.fare || a.time - b.time;
  if (delta) return delta;
  for (const [i, leg] of a.legs.entries()) {
    const other = b.legs[i];
    if (!other) return 1;
    if (leg.id !== other.id) return leg.id < other.id ? -1 : 1;
  }
  return a.legs.length - b.legs.length;
}

function enumerate(graph: Record<number, Edge[]>, corridors: Record<number, boolean>): Routes {
  const paths: Record<number, Trip[]> = {};
  for (const start of Object.keys(graph).map(Number)) {
    function extend(location: number, current: Trip, rail: number, local: number) {
      for (const leg of graph[location] ?? []) {
        const regionalCount = rail + Number(leg.regional);
        const localCount = local + Number(!leg.regional);
        if (regionalCount > 1 || localCount > 2 || current.time + leg.minutes > 45) continue;
        if (leg.to === start || current.legs.some((prev) => prev.to === leg.to)) continue;
        const trip = {
          fare: current.fare + leg.fare,
          time: current.time + leg.minutes,
          legs: [...current.legs, leg],
        };
        append(paths, pair(start, leg.to), trip);
        extend(leg.to, trip, regionalCount, localCount);
      }
    }
    extend(start, walk, 0, 0);
  }
  for (const trips of Object.values(paths)) trips.sort(pathOrder);
  return { paths, corridors };
}

// A mayor can waive the fare on several different lines in one term.
export function waivesFare(city: City, id: string) {
  return city.active.some((o) => o.id === "fare_relief" && o.asset === id);
}

function streetLength(roads: boolean[], a: { x: number; y: number }, b: { x: number; y: number }) {
  if ((a.x === b.x && a.x % 8 === 3) || (a.y === b.y && a.y % 8 === 3)) return distance(a, b);
  return roadPath(roads, a, b).length - 1;
}
export function routes(world: World): Routes {
  const graph: Record<number, Edge[]> = {};
  const corridors: Record<number, boolean> = {};
  const terminal: Record<string, { depart: Seats; arrive: Seats; ward: number; access: number }> =
    {};
  for (const city of world.cities) {
    const streets = connected(city);
    for (const a of city.assets) {
      if (a.kind === "station" && a.slots > 0) {
        terminal[`${city.id}/${a.id}`] = {
          depart: { ...quota(a.slots, a.condition), terminal: a },
          arrive: { ...quota(a.slots, a.condition), terminal: a },
          ward: a.ward,
          access: a.access,
        };
        continue;
      }
      if (!["cycleway", "bus", "metro"].includes(a.kind)) continue;
      const walking = a.kind === "cycleway";
      const fare = walking || waivesFare(city, a.id) ? 0 : a.privateUntil > 0 ? 200 : LOCAL_FARE;
      const home = hub(a.ward);
      const away = hub(a.to);
      const start = a.cell ?? home;
      const end = a.stop ?? away;
      const blocks = streetLength(streets, start, end);
      if (blocks < 0) continue;
      const minutes = localMinutes(a.kind, start, end, blocks);
      for (const reverse of [false, true]) {
        const capacity = reverse ? a.reverseSlots : a.slots;
        if (!capacity) continue;
        const ward = reverse ? a.to : a.ward;
        const from = node(city.id, ward);
        const to = node(city.id, reverse ? a.ward : a.to);
        append(graph, from, {
          id: a.id,
          to,
          minutes,
          fare,
          regional: false,
          seats: [quota(capacity, a.condition)],
          vehicle: walking
            ? undefined
            : {
                origin: required(city.wards[ward]),
                capacity: a.kind === "bus" ? 10 : 40,
                boardings: 0,
              },
          link: a,
        });
        if (!walking && Math.abs(a.to - a.ward) !== 2) corridors[pair(from, to)] = true;
      }
    }
  }
  for (const city of world.cities) {
    for (const a of city.assets) {
      if (a.kind !== "rail_pact" || !a.slots) continue;
      const partner = world.cities[a.partner];
      const other = partner?.assets.find((it) => it.kind === "rail_pact" && it.partner === city.id);
      const start = terminal[`${city.id}/${a.station}`];
      const end = other && terminal[`${a.partner}/${other.station}`];
      if (!start || !end || !other?.slots || !partner) continue;
      const rail = connection(city.location, partner.location);
      append(graph, node(city.id, start.ward), {
        id: a.id,
        to: node(a.partner, end.ward),
        minutes: rail.minutes + start.access + end.access,
        fare: rail.fare,
        regional: true,
        seats: [
          quota(Math.min(a.slots, other.slots), Math.min(a.condition, other.condition)),
          start.depart,
          end.arrive,
        ],
        vehicle: { origin: required(city.wards[start.ward]), capacity: 40, boardings: 0 },
        link: a,
      });
    }
  }
  return enumerate(graph, corridors);
}
