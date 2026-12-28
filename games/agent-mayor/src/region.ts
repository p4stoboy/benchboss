import { type Point, REGION_SIZE, SITE_CODES, type SiteCode, TERRAIN } from "./geometry";

export type { Point, SiteCode } from "./geometry";

import { createRng } from "@benchboss/core";
import { type World, required } from "./model";

export type SiteChoice = SiteCode | Point;
export interface FoundingSite extends Point {
  code: SiteCode;
  terrain: "wetland" | "terrace" | "bedrock";
  resource: "aquifer" | "junction" | "sun";
  stationCredits: number;
  // Polar coordinates in thousandths of a tile and 1/840000 of a turn.
  // Distance is measured before snapping the display markers to tiles.
  radius: number;
  bearing: number;
}
export interface Region {
  terrain: string[];
  sites: FoundingSite[][];
}
// Divisible by every supported seat count, including seven.
const fullTurn = 840_000;
const radians = (v: number) => (2 * Math.PI * v) / fullTurn;
const centre = (REGION_SIZE - 1) / 2;
// A shared inland lake drains between sectors to a ragged coast. Vary the
// relief without moving a site into water. Only the finished survey is public.
export function createRegion(seed: string, count: number): Region {
  const random = createRng(`agent-mayor/terrain/${seed}`);
  const start = random.int(fullTurn);
  const gap = Math.round(fullTurn / count);
  const radii = [10200 + random.int(1401), 14600 + random.int(801), 21100 + random.int(3001)];
  const swing = Math.min(Math.floor(gap / 7), 24000);
  const offsets = [random.int(swing * 2 + 1) - swing, 0, random.int(swing * 2 + 1) - swing];
  const sites = Array.from({ length: count }, (_, i) =>
    SITE_CODES.map((code, j): FoundingSite => {
      const radius = required(radii[j]);
      const bearing =
        (start + Math.round((i * fullTurn) / count) + required(offsets[j]) + fullTurn) % fullTurn;
      return {
        code,
        x: centre + Math.round((radius * Math.cos(radians(bearing))) / 1000),
        y: centre + Math.round((radius * Math.sin(radians(bearing))) / 1000),
        radius,
        bearing,
        stationCredits: 3.5 - 0.5 * j,
        terrain: code === "A" ? "wetland" : code === "B" ? "terrace" : "bedrock",
        resource: code === "A" ? "aquifer" : code === "B" ? "junction" : "sun",
      };
    }),
  );
  random.shuffle(sites);
  const channel = radians(start + gap / 2);
  const coast = random.nextFloat() * Math.PI * 2;
  const wave = random.nextFloat() * Math.PI * 2;
  const map = Array.from({ length: REGION_SIZE }, (_, y) =>
    Array.from({ length: REGION_SIZE }, (_, x): string => {
      const dx = x - centre;
      const dy = y - centre;
      const d = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const along = dx * Math.cos(channel) + dy * Math.sin(channel);
      const across = dy * Math.cos(channel) - dx * Math.sin(channel);
      const height = d + Math.sin(4 * a + wave) + 0.6 * Math.cos(dx / 2 + dy / 3 + coast);
      const shore = 29 + 2.1 * Math.sin(5 * a + coast) + 1.8 * Math.cos(3 * a + wave);
      if (d > shore || height < 6.7) return "~";
      if (along > 0 && Math.abs(across - 1.4 * Math.sin(along / 4 + wave)) < 1) return "=";
      return height < 13 ? "." : height < 18 ? "+" : height < 24 ? "^" : "#";
    }),
  );
  for (const site of sites.flat())
    required(map[site.y])[site.x] = site.code === "A" ? "." : site.code === "B" ? "+" : "^";
  return { sites, terrain: map.map((row) => row.join("")) };
}

export function siteFor(region: Region, id: number, choice: SiteChoice = "B") {
  return region.sites[id]?.find((p) =>
    typeof choice === "string" ? p.code === choice : p.x === choice.x && p.y === choice.y,
  );
}

export function connection(a: FoundingSite, b: FoundingSite) {
  const delta = Math.abs(a.bearing - b.bearing);
  const arc = Math.min(delta, fullTurn - delta);
  const distance = Math.round(
    Math.sqrt(a.radius ** 2 + b.radius ** 2 - 2 * a.radius * b.radius * Math.cos(radians(arc))) /
      1000,
  );
  const minutes = 5 + Math.round(distance / 3);
  return {
    distance,
    minutes,
    fare: 70 + 2 * minutes,
    movingCost: Math.floor(distance / 10),
    airWeight: Math.max(25, 160 - 2 * distance),
  };
}

export function found(world: World, choices: readonly { site?: SiteChoice }[]): World {
  if (world.year !== 0) return world;
  const cities = world.cities.map((c) => ({
    ...c,
    location: required(siteFor(world.region, c.id, choices[c.id]?.site)),
  }));
  return { ...world, cities };
}

export function survey(world: World, selecting: boolean) {
  const { cities, region } = world;
  return {
    terrain: region.terrain,
    legend: TERRAIN,
    cities: cities.map((c) => ({
      seat: c.seat,
      selected: selecting ? null : c.location.code,
      sites: required(region.sites[c.id]).map(
        ({ x, y, code, terrain, resource, stationCredits }) => ({
          code,
          x,
          y,
          terrain,
          resource,
          stationCredits,
        }),
      ),
    })),
    journeys: selecting
      ? []
      : cities.flatMap((c) =>
          cities.slice(c.id + 1).map((other) => ({
            from: c.seat,
            to: other.seat,
            ...connection(c.location, other.location),
          })),
        ),
  };
}
