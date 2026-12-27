import { required } from "./model";
export const REGION_SIZE = 65;
export const SITE_CODES = ["A", "B", "C"] as const;
export type SiteCode = (typeof SITE_CODES)[number];
export interface Point {
  x: number;
  y: number;
}
export const TERRAIN = {
  "~": "Sea / lake",
  "=": "River",
  ".": "Wetland",
  "+": "Terrace",
  "^": "Bedrock",
  "#": "Ridge",
} as const;

export const SIZE = 16;
export const WARD_SIZE = SIZE / 2;
export const PERMITS = 6;
export const tile = (p: Point) => p.y * SIZE + p.x;
export const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const wardAt = ({ x, y }: Point) =>
  y < WARD_SIZE ? (x < WARD_SIZE ? 0 : 1) : x < WARD_SIZE ? 3 : 2;
export const hub = (w: number): Point => ({ x: w === 1 || w === 2 ? 11 : 3, y: w < 2 ? 3 : 11 });
export const street = ({ x, y }: Point) => x % WARD_SIZE === 3 || y % WARD_SIZE === 3;
export const cells = Array.from({ length: SIZE * SIZE }, (_, i) => ({
  x: i % SIZE,
  y: Math.floor(i / SIZE),
}));
const spine = cells.filter(street).map(tile);
export const neighbours = cells.map(({ x, y }, i) =>
  [
    x > 0 ? i - 1 : -1,
    x < SIZE - 1 ? i + 1 : -1,
    y > 0 ? i - SIZE : -1,
    y < SIZE - 1 ? i + SIZE : -1,
  ].filter((j) => j >= 0),
);
export function flood(starts: readonly number[], allowed?: readonly boolean[]) {
  const hops = Array<number>(cells.length).fill(-1);
  const open = [...starts];
  for (const i of starts) hops[i] = 0;
  for (let k = 0; k < open.length; k++) {
    const i = required(open[k]);
    for (const j of required(neighbours[i])) {
      if (hops[j] !== -1 || (allowed && !allowed[j])) continue;
      hops[j] = required(hops[i]) + 1;
      open.push(j);
    }
  }
  return hops;
}

export function roadNetwork(additions: Point[]) {
  const allowed = cells.map(street);
  if (!additions.length) return allowed;
  for (const p of additions) allowed[tile(p)] = true;
  return flood(spine, allowed).map((hops) => hops !== -1);
}

// Both the journey planner and the map inspector include the two walks.
// Surface services follow streets, while metro uses a direct tunnel.
export function localMinutes(kind: string, start: Point, end: Point, blocks: number) {
  const approach = distance(start, hub(wardAt(start))) + distance(end, hub(wardAt(end)));
  return (
    approach +
    (kind === "metro"
      ? 6 + Math.ceil(distance(start, end) / 2)
      : Math.ceil((blocks * (kind === "cycleway" ? 20 : 15)) / 8))
  );
}

export function roadPath(roads: readonly boolean[], a: Point, b: Point) {
  if (!roads[tile(a)] || !roads[tile(b)]) return [];
  const hops = flood([tile(b)], roads);
  let i = tile(a);
  if (hops[i] === -1) return [];
  const path = [a];
  while (i !== tile(b)) {
    const next = required(hops[i]) - 1;
    i = required(required(neighbours[i]).find((j) => hops[j] === next));
    path.push(required(cells[i]));
  }
  return path;
}
