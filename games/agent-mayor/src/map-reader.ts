import type { SpectatorView } from "@benchboss/protocol";
import {
  type Point,
  REGION_SIZE,
  SITE_CODES,
  SIZE,
  TERRAIN,
  hub,
  localMinutes,
  roadNetwork,
  roadPath,
  street,
  tile,
  wardAt,
} from "./geometry";
import { WARDS } from "./model";

export interface RegionMarker extends Point {
  code: string;
  seat: string;
  terrain: string;
  resource: string;
  price: number;
  state: "Open" | "Chosen" | "Unused";
}
export interface RegionMap {
  terrain: string[];
  seats: string[];
  markers: RegionMarker[];
  links: {
    from: string;
    to: string;
    distance: number;
    minutes: number;
    fare: number;
    movingCost: number;
    airWeight: number;
  }[];
}
export interface GridAsset {
  id: string;
  kind: string;
  cell: Point;
  stop?: Point;
  active: boolean;
  capacity: number;
  slots: number;
  reverseSlots: number;
  condition: number;
  access: number;
  frontage: number;
  upgrade: "Retrofit" | "Infill" | "—";
}
export interface WardInfo {
  name: string;
  people: number;
  occupied: number;
  homes: number;
  permits: number;
  zone: string;
  rent: number;
  landValue: number;
  health: number;
  utilities: number;
  air: number;
  noise: number;
  traffic: number;
}
export interface CityMap {
  seat: string;
  year: number;
  wards: WardInfo[];
  assets: GridAsset[];
  roads: boolean[];
  routes: { asset: GridAsset; path: Point[]; minutes: number }[];
}
function rows(view: SpectatorView, title: string, fields: number, limit: number) {
  const all = view.blocks.filter((b) => b.title === title);
  const block = all[0];
  if (
    all.length !== 1 ||
    block?.kind !== "table" ||
    block.columns.length !== fields ||
    block.rows.length > limit ||
    block.rows.some((r) => r.length !== fields)
  )
    return;
  return block.rows;
}
const coordinate = (v: unknown, size: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v < size;
const numeric = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// Treat even archived tables as untrusted. Old presentations with no map
// use the ordinary HTML view and never invoke a terrain generator.
export function readRegion(view: SpectatorView): RegionMap | undefined {
  const survey = rows(view, "Regional terrain", 2, REGION_SIZE);
  const sites = rows(view, "Founding sites", 8, 24);
  const pairs = rows(view, "Regional journeys", 7, 28);
  if (!survey || survey.length !== REGION_SIZE || !sites || !pairs) return;
  const terrain: string[] = [];
  for (const [y, row] of survey) {
    if (
      y !== terrain.length ||
      typeof row !== "string" ||
      row.length !== REGION_SIZE ||
      [...row].some((ch) => !Object.hasOwn(TERRAIN, ch))
    )
      return;
    terrain.push(row);
  }
  const seats: string[] = [];
  const markers: RegionMarker[] = [];
  const links: RegionMap["links"] = [];
  for (const [seat, code, x, y, kind, resource, price, state] of sites) {
    if (
      typeof seat !== "string" ||
      !seat ||
      typeof code !== "string" ||
      !SITE_CODES.some((s) => s === code) ||
      !coordinate(x, REGION_SIZE) ||
      !coordinate(y, REGION_SIZE) ||
      typeof kind !== "string" ||
      typeof resource !== "string" ||
      !numeric(price) ||
      !(state === "Open" || state === "Chosen" || state === "Unused") ||
      markers.some((p) => (p.seat === seat && p.code === code) || (p.x === x && p.y === y))
    )
      return;
    if (!seats.includes(seat)) seats.push(seat);
    markers.push({ seat, code, x, y, terrain: kind, resource, price, state });
  }
  if (seats.length < 2 || seats.length > 8 || markers.length !== 3 * seats.length) return;
  const open = markers[0]?.state === "Open";
  if (markers.some((m) => (m.state === "Open") !== open)) return;
  if (
    !open &&
    seats.some((s) => markers.filter((m) => m.seat === s && m.state === "Chosen").length !== 1)
  )
    return;
  if (pairs.length !== (open ? 0 : (seats.length * (seats.length - 1)) / 2)) return;
  for (const [from, to, distance, minutes, fare, movingCost, airWeight] of pairs) {
    if (
      typeof from !== "string" ||
      typeof to !== "string" ||
      !seats.includes(from) ||
      seats.indexOf(to) <= seats.indexOf(from) ||
      !numeric(distance) ||
      !numeric(minutes) ||
      !numeric(fare) ||
      !numeric(movingCost) ||
      !numeric(airWeight) ||
      links.some((p) => p.from === from && p.to === to)
    )
      return;
    links.push({ from, to, distance, minutes, fare, movingCost, airWeight });
  }
  return { terrain, seats, markers, links };
}

export function readCity(view: SpectatorView, seat: string, year: number): CityMap | undefined {
  if (!coordinate(year, 101) || year % 5 !== 0) return;
  const { phase, current } = view.progress;
  if (phase === "terminal") {
    if (!view.result?.seats.some((s) => s.seat === seat)) return;
  } else if (
    view.result ||
    (phase !== "council" && phase !== "plan") ||
    typeof current !== "number" ||
    !coordinate(current, 100) ||
    current % 5 !== 0 ||
    year > current ||
    !rows(view, "Settlement news", 5, 20 * 8) ||
    !readRegion(view)?.seats.includes(seat)
  )
    return;
  const areas = rows(view, "Ward history", 17, 21 * 8 * 4);
  const changes = rows(view, "Grid changes", 16, 50000);
  if (!areas || !changes) return;
  const wards: WardInfo[] = [];
  const assets: GridAsset[] = [];
  for (const [
    t,
    s,
    name,
    hx,
    hy,
    people,
    occupied,
    homes,
    permits,
    zone,
    rent,
    landValue,
    health,
    utilities,
    air,
    noise,
    traffic,
  ] of areas) {
    if (t !== year || s !== seat) continue;
    const i = wards.length;
    if (
      !name ||
      typeof name !== "string" ||
      name !== WARDS[i] ||
      hx !== hub(i).x ||
      hy !== hub(i).y ||
      typeof zone !== "string" ||
      !numeric(people) ||
      !numeric(occupied) ||
      !numeric(homes) ||
      !numeric(permits) ||
      !numeric(rent) ||
      !numeric(landValue) ||
      !numeric(health) ||
      !numeric(utilities) ||
      !numeric(air) ||
      !numeric(noise) ||
      !numeric(traffic)
    )
      return;
    wards.push({
      name,
      people,
      occupied,
      homes,
      permits,
      zone,
      rent,
      landValue,
      health,
      utilities,
      air,
      noise,
      traffic,
    });
  }
  if (wards.length !== 4) return;
  let last = -1;
  for (const [
    t,
    s,
    id,
    kind,
    x,
    y,
    u,
    v,
    state,
    capacity,
    slots,
    reverseSlots,
    condition,
    access,
    frontage,
    upgrade,
  ] of changes) {
    if (s !== seat) continue;
    if (!coordinate(t, 101) || t % 5 || t < last) return;
    if (t > year) break;
    last = t;
    if (
      typeof id !== "string" ||
      typeof kind !== "string" ||
      !coordinate(x, SIZE) ||
      !coordinate(y, SIZE)
    )
      return;
    const cell = { x, y };
    const stop = coordinate(u, SIZE) && coordinate(v, SIZE) ? { x: u, y: v } : undefined;
    if (!stop && (u !== "—" || v !== "—")) return;
    if (!!stop !== ["bus", "metro", "cycleway"].includes(kind)) return;
    if (stop ? wardAt(cell) === wardAt(stop) : street(cell)) return;
    const existing = assets.findIndex((a) => a.id === id);
    const old = assets[existing];
    if (
      old &&
      (old.kind !== kind ||
        tile(old.cell) !== tile(cell) ||
        old.stop?.x !== stop?.x ||
        old.stop?.y !== stop?.y)
    )
      return;
    if (!old && assets.length >= SIZE * SIZE + 32) return;
    if (state === "Removed") {
      if (existing < 0) return;
      assets.splice(existing, 1);
      continue;
    }
    if (state !== "Active" && state !== "Closed") return;
    if (
      !numeric(capacity) ||
      !numeric(slots) ||
      !numeric(reverseSlots) ||
      !numeric(condition) ||
      !numeric(access) ||
      !numeric(frontage) ||
      !(upgrade === "Retrofit" || upgrade === "Infill" || upgrade === "—")
    )
      return;
    const item: GridAsset = {
      id,
      kind,
      cell,
      stop,
      active: state === "Active",
      capacity,
      slots,
      reverseSlots,
      condition,
      access,
      frontage,
      upgrade,
    };
    if (existing >= 0) assets[existing] = item;
    else assets.push(item);
  }
  const parcels = assets.filter((a) => !a.stop);
  if (
    !parcels.length ||
    assets.length > SIZE * SIZE + 32 ||
    parcels.some((a, i) => parcels.findIndex((b) => tile(b.cell) === tile(a.cell)) !== i)
  )
    return;
  const roads = roadNetwork(
    parcels.flatMap((a) => (a.active && a.kind === "road" ? [a.cell] : [])),
  );
  const routes = assets.flatMap((asset) => {
    if (!asset.stop || !asset.active) return [];
    const path = roadPath(roads, asset.cell, asset.stop);
    if (!path.length) return [];
    return [
      {
        asset,
        minutes: localMinutes(asset.kind, asset.cell, asset.stop, path.length - 1),
        path: asset.kind === "metro" ? [asset.cell, asset.stop] : path,
      },
    ];
  });
  return { seat, year, assets, wards, roads, routes };
}
