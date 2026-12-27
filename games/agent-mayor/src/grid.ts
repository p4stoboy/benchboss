import { CATALOG } from "./catalog";
import {
  PERMITS,
  SIZE,
  cells,
  distance,
  flood,
  hub,
  neighbours,
  roadNetwork,
  street,
  tile,
  wardAt,
} from "./geometry";
import { type Asset, type City, type Order, WARDS, required } from "./model";
import type { Point } from "./region";

export const point = (o: Order): Point | undefined =>
  o.x === undefined || o.y === undefined ? undefined : { x: o.x, y: o.y };
const parcels = WARDS.map((_, w) =>
  cells
    .filter((p) => !street(p) && wardAt(p) === w)
    .sort((a, b) => distance(a, hub(w)) - distance(b, hub(w)) || tile(a) - tile(b)),
);

// The inherited centre is fixed and does not consume expansion permits.
// Leave frontage for new businesses, plus a clear cross-ward connector.
const inherited: Record<string, [number, number]> = {
  flats: [2, 2],
  public_homes: [4, 2],
  shops: [2, 4],
  factory: [6, 6],
  office: [4, 4],
  business_grid: [1, 4],
  freight_yard: [6, 5],
  clinic: [2, 1],
  childcare: [4, 1],
  elder_care: [1, 2],
  school: [5, 2],
  arts_hall: [4, 5],
  fire_station: [2, 5],
  police_station: [5, 4],
  waterworks: [6, 1],
  sewers: [6, 2],
  gas_plant: [6, 7],
  grid: [1, 5],
};
export function originalCell(kind: string, ward: number) {
  if (kind === "bus") return hub(ward);
  const [x, y] = required(inherited[kind]);
  const origin = hub(ward);
  return { x: origin.x + x - 3, y: origin.y + y - 3 };
}

export function connected(city: City, additions: Point[] = [], retired: readonly string[] = []) {
  const existing = city.assets.flatMap((a) =>
    a.kind === "road" && a.cell && a.slots > 0 && a.condition > 0 && !retired.includes(a.id)
      ? [a.cell]
      : [],
  );
  return roadNetwork([...existing, ...additions]);
}

export function gridIndex(city: City) {
  const occupied = Array<boolean>(SIZE * SIZE).fill(false);
  for (const a of city.assets)
    if (a.cell && a.to < 0 && a.kind !== "rail_pact") occupied[tile(a.cell)] = true;
  for (const p of city.projects) {
    const cell = point(p.order);
    if (cell) occupied[tile(cell)] = true;
  }
  return { occupied, roads: connected(city) };
}
export function gridView(city: City) {
  const { occupied, roads } = gridIndex(city);
  const rows = Array.from({ length: SIZE }, (_, y) =>
    cells
      .slice(y * SIZE, (y + 1) * SIZE)
      .map((p) => (roads[tile(p)] ? "=" : occupied[tile(p)] ? "#" : "."))
      .join(""),
  );
  return {
    rows,
    legend: { ".": "free parcel", "#": "occupied or reserved", "=": "connected street" },
    hubs: WARDS.map((ward, i) => ({ ward, ...hub(i) })),
    permitsPerWard: PERMITS,
  };
}

// Work on the caller's private canonical copies. Reserve named coordinates
// before automatic siting so the order of submissions cannot win a parcel.
export function placeOrders(
  city: City,
  orders: Order[],
  index?: ReturnType<typeof gridIndex>,
): string | undefined {
  const projects = orders.filter((o) => CATALOG[o.id]?.target === "site");
  const routes = orders.filter((o) => CATALOG[o.id]?.target === "route");
  if (!projects.length && !routes.length) return;
  const grid = index ?? gridIndex(city);
  const occupied = grid.occupied.slice();
  const deferred: Order[] = [];
  for (const o of projects) {
    const p = point(o);
    if (!p) {
      if (deferred.some((other) => other.ward === o.ward && other.id === o.id))
        return "duplicate automatic site";
      deferred.push(o);
      continue;
    }
    const name = required(WARDS[wardAt(p)]);
    if (o.ward !== undefined && name !== o.ward) return "coordinate is outside the named ward";
    if (street(p) || occupied[tile(p)]) return "parcel is occupied, reserved or a street";
    occupied[tile(p)] = true;
    o.ward = name;
  }
  for (const o of deferred) {
    const ward = WARDS.findIndex((w) => w === o.ward);
    const available = parcels[ward]?.find(
      (p) =>
        !occupied[tile(p)] &&
        (o.id !== "road" || required(neighbours[tile(p)]).some((j) => grid.roads[j])),
    );
    if (!available) return `no available parcel in ${o.ward}`;
    occupied[tile(available)] = true;
    o.x = available.x;
    o.y = available.y;
  }
  const streets = projects.filter((o) => o.id === "road").map((o) => required(point(o)));
  const retired = orders.flatMap((o) => (o.id === "retire" && o.asset ? [o.asset] : []));
  const network = streets.length || retired.length ? connected(city, streets, retired) : grid.roads;
  if (streets.some((p) => !network[tile(p)])) return "road must connect to a working street";
  for (const o of routes) {
    const from = WARDS.findIndex((w) => w === o.from);
    const to = WARDS.findIndex((w) => w === o.to);
    const a = o.start ?? hub(from);
    const b = o.end ?? hub(to);
    if (wardAt(a) !== from || wardAt(b) !== to || !network[tile(a)] || !network[tile(b)])
      return "each stop must be on a connected street in its named ward";
  }
}

// Reach is re-evaluated annually after street funding, before utility
// dispatch. An off-street block costs a walk to reach a usable road.
export function locate(city: City) {
  const roads = connected(city);
  const hops = flood(cells.map(tile).filter((i) => roads[i]));
  for (const a of city.assets) {
    if (!a.cell || a.to >= 0 || a.kind === "road" || !a.site) continue;
    a.frontage = required(hops[tile(a.cell)]);
    a.access = Math.max(0, distance(a.cell, hub(a.ward)) - 2) + 2 * Math.max(0, a.frontage - 1);
    const loss = Math.min(45, 3 * a.access);
    if (a.department !== "housing") {
      a.potential = Math.floor((a.potential * (100 - loss)) / 100);
      a.secondary = Math.floor((a.secondary * (100 - loss)) / 100);
    }
    if (a.kind === "station" && city.location.resource === "junction")
      a.potential = Math.floor((a.potential * 110) / 100);
    if (
      (a.kind === "solar" && city.location.resource === "sun") ||
      (a.kind === "waterworks" && city.location.resource === "aquifer")
    ) {
      a.potential = Math.floor((a.potential * 110) / 100);
    }
    a.slots = a.potential;
  }
}

// Weighted by standing homes, including public housing. Cross-boundary
// neighbours count within walking distance even if they are in another ward.
export function neighbourhood(city: City) {
  const houses = city.assets.filter((a) => a.cell && a.potential > 0 && a.department === "housing");
  const effects = city.assets.filter((a) => a.site && a.cell && a.slots > 0);
  for (const ward of city.wards) {
    let homes = 0;
    let land = 0;
    for (const h of houses) {
      if (!h.cell || h.ward !== ward.id) continue;
      let value = -3 * h.access;
      for (const a of effects) {
        if (!a.cell) continue;
        const near = Math.max(0, 5 - distance(h.cell, a.cell));
        if (["park", "school", "station", "clinic", "library", "shops"].includes(a.kind))
          value += near * 3;
        if (["gas_plant", "factory", "arena", "freight_yard"].includes(a.kind)) value -= near * 4;
      }
      land += value * h.potential;
      homes += h.potential;
    }
    ward.landValue = homes ? Math.max(-100, Math.min(100, Math.round(land / homes))) : 0;
  }
}
export function housingDistance(city: City, a: Asset) {
  if (!a.cell) return 0;
  let nearest = 8;
  for (const h of city.assets) {
    if (h.cell && h.department === "housing" && h.potential > 0)
      nearest = Math.min(nearest, distance(h.cell, a.cell));
  }
  return nearest;
}
