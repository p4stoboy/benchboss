import type { CanvasTheme } from "@benchboss/viewer/canvas";
import { type Point, SIZE, street, tile, wardAt } from "./geometry";
import type { CityMap, GridAsset } from "./map-reader";

export type Perspective = "grid" | "city";
const index = (x: number, y: number) => y * SIZE + x;
const scale = (width: number, height: number) =>
  Math.min(width / (SIZE * 2 + 2), height / (SIZE + 5));
const planSize = (w: number, h: number) => Math.min(w, h) / (SIZE + 1.9);

// Screen-to-ground inverse for the host's pointer inspector. Drawing stays
// independent of mouse state, DOM listeners and earlier positions.
export function cellAt(
  layer: Perspective,
  width: number,
  height: number,
  u: number,
  v: number,
): Point | undefined {
  if (!(width > 0 && height > 0)) return;
  const s = layer === "city" ? scale(width, height) : planSize(width, height);
  const a = (u - width / 2) / s;
  const b = (v - height / 2) / s;
  const x = Math.floor(layer === "city" ? b + a / 2 + SIZE / 2 - 1.5 : a + SIZE / 2);
  const y = Math.floor(layer === "city" ? b - a / 2 + SIZE / 2 - 1.5 : b + SIZE / 2);
  if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) return { x, y };
}

const symbols: Record<string, string> = {
  flats: "FL",
  tower: "TW",
  public_homes: "PH",
  factory: "FX",
  research_park: "RP",
  office: "OF",
  shops: "SH",
  freight_yard: "FY",
  gas_plant: "GP",
  grid: "G",
  business_grid: "BG",
  waterworks: "W",
  sewers: "SE",
  substation: "SS",
  solar: "PV",
  fire_station: "FS",
  police_station: "PS",
  dispatch: "D",
  clinic: "+",
  hospital: "H",
  school: "SC",
  college: "CO",
  childcare: "CC",
  elder_care: "EC",
  park: "P",
  library: "L",
  arena: "AR",
  arts_hall: "AH",
  station: "ST",
};
export function drawCity(
  c: CanvasRenderingContext2D,
  map: CityMap,
  width: number,
  height: number,
  t: Readonly<CanvasTheme>,
  layer: Perspective,
  ward: number,
  focus?: Point,
) {
  const iso = layer === "city";
  const s = iso ? scale(width, height) : planSize(width, height);
  const ink = t.background === t.dark ? t.light : t.dark;
  const bg = t.background;
  const xy = (x: number, y: number, z = 0) => ({
    x: width / 2 + s * (iso ? x - y : x - SIZE / 2),
    y: height / 2 + s * (iso ? (x + y - SIZE) * 0.5 + 1.5 - z : y - SIZE / 2),
  });
  const color = (tone: string, alpha = 1) => {
    c.fillStyle = tone;
    c.strokeStyle = tone;
    c.globalAlpha = alpha;
  };
  function path(points: Point[], stroke: string, lineWidth: number, alpha = 1, fill?: string) {
    c.beginPath();
    for (const [i, p] of points.entries())
      if (i) c.lineTo(p.x, p.y);
      else c.moveTo(p.x, p.y);
    if (fill) {
      c.closePath();
      color(bg);
      c.fill();
      color(fill, alpha);
      c.fill();
    }
    color(stroke, fill ? 0.85 : alpha);
    c.lineWidth = lineWidth;
    c.stroke();
  }
  function roof(
    x: number,
    y: number,
    w: number,
    d: number,
    z: number,
    fill: string,
    alpha: number,
    edge = bg,
  ) {
    path(
      [xy(x, y, z), xy(x + w, y, z), xy(x + w, y + d, z), xy(x, y + d, z)],
      edge,
      0.6,
      alpha,
      fill,
    );
  }
  function box(
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    top: string,
    left = 0.36,
    right = 0.16,
    z = 0,
  ) {
    path(
      [xy(x, y + d, z), xy(x + w, y + d, z), xy(x + w, y + d, z + h), xy(x, y + d, z + h)],
      bg,
      0.55,
      left,
      ink,
    );
    path(
      [xy(x + w, y, z), xy(x + w, y + d, z), xy(x + w, y + d, z + h), xy(x + w, y, z + h)],
      bg,
      0.55,
      right,
      ink,
    );
    roof(x, y, w, d, z + h, top, 0.96);
  }
  function building(a: GridAsset) {
    const { cell, kind } = a;
    const { x, y } = cell;
    const i = wardAt(cell);
    const district = map.wards[i];
    const tone = i === ward ? t.accent : ink;
    const left = x + 0.105;
    const back = y + 0.105;
    if (!a.active) {
      roof(left, back, 0.79, 0.79, 0, ink, 0.24, ink);
      path([xy(left, back), xy(left + 0.79, back + 0.79)], ink, 1);
      return;
    }
    if (kind === "park") {
      for (const k of [0, 1, 2]) {
        const u = x + (k === 1 ? 0.73 : 0.27);
        const v = y + (k === 2 ? 0.74 : 0.24);
        const h = 0.72 + 0.09 * k;
        path([xy(u, v), xy(u, v, 0.4)], ink, 1.6);
        path(
          [xy(u - 0.23, v + 0.22, 0.22), xy(u + 0.23, v + 0.22, 0.22), xy(u, v, h)],
          bg,
          0.7,
          1,
          tone,
        );
        path(
          [xy(u + 0.23, v + 0.22, 0.22), xy(u + 0.23, v - 0.22, 0.22), xy(u, v, h)],
          bg,
          0.7,
          0.48,
          tone,
        );
      }
      return;
    }
    if (kind === "solar") {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++)
          roof(x + 0.06 + i * 0.3, y + 0.06 + j * 0.3, 0.27, 0.27, 0.06, tone, 0.28, tone);
      return;
    }
    if (kind === "waterworks" || kind === "sewers") {
      for (const side of [-1, 1]) {
        const u = x + 0.5 + 0.223 * side;
        const v = y + 0.48;
        box(u - 0.18, v - 0.31, 0.36, 0.62, 0.46, tone);
        roof(u - 0.1, v - 0.19, 0.2, 0.38, 0.465, bg, 0.84);
      }
      return;
    }
    if (kind === "factory" || kind === "gas_plant") {
      box(left, back, 0.8, 0.8, 0.61, tone);
      for (const j of [0, 1])
        box(left + 0.11 + j * 0.32, back + 0.14, 0.16, 0.16, 0.86 - 0.2 * j, ink, 0.63, 0.36, 0.61);
      for (const j of [0, 1, 2])
        box(left + 0.08 + j * 0.235, back + 0.44, 0.13, 0.28, 0.09, ink, 0.45, 0.31, 0.61);
      return;
    }
    const homes = ["flats", "public_homes", "tower"].includes(kind);
    const care = kind === "hospital" || kind === "clinic";
    const floors: Record<string, number> = {
      tower: 13,
      flats: a.upgrade === "Infill" ? 10 : 8,
      public_homes: 5,
      office: 9,
      research_park: 6,
      clinic: 3,
      hospital: 5,
      college: 4,
    };
    const levels = floors[kind] ?? 2;
    const h = 0.12 + 0.274 * levels;
    box(left, back, 0.79, 0.79, h, tone);
    const occupancy = homes && district?.homes ? district.occupied / district.homes : 0.4;
    for (let k = 0; k < levels; k++)
      for (let j = 0; j < 3; j++) {
        const z = 0.225 + 0.274 * k;
        const lit = (k * 37 + j * 19 + x * 13 + y * 7) % 100 < occupancy * 100;
        const shade = lit ? (homes ? tone : ink) : bg;
        const offset = 0.072 + j * 0.235;
        path(
          [xy(left + offset, back + 0.79, z), xy(left + offset + 0.14, back + 0.79, z)],
          shade,
          Math.max(1, s * 0.1),
          lit && !homes ? 0.6 : 1,
        );
        path(
          [xy(left + 0.79, back + offset, z), xy(left + 0.79, back + offset + 0.14, z)],
          shade,
          Math.max(1, s * 0.093),
          lit ? 0.76 : 1,
        );
      }
    if (care) {
      roof(left + 0.1, back + 0.32, 0.6, 0.145, h + 0.01, bg, 1);
      roof(left + 0.32, back + 0.1, 0.145, 0.6, h + 0.01, bg, 1);
    } else if (kind === "station") {
      for (const k of [0, 1, 2])
        roof(left + 0.08 + k * 0.23, back + 0.1, 0.14, 0.59, h + 0.01, bg, 0.84);
    } else if (levels > 3) {
      roof(left + 0.09, back + 0.09, 0.61, 0.61, h + 0.01, bg, 0.76);
      box(left + 0.2, back + 0.22, 0.27, 0.31, 0.12, ink, 0.52, 0.28, h + 0.02);
      if (kind === "office" || kind === "tower")
        path([xy(x + 0.4, y + 0.46, h + 0.12), xy(x + 0.4, y + 0.46, h + 0.73)], tone, 1.2);
    }
  }
  c.save();
  c.lineJoin = "round";
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (iso) {
    for (const [a, b, u, v, shade] of [
      [0, SIZE, SIZE, SIZE, 0.12],
      [SIZE, 0, SIZE, SIZE, 0.21],
    ] as const) {
      path([xy(a, b), xy(u, v), xy(u, v, -0.43), xy(a, b, -0.43)], bg, 0.65, shade, ink);
    }
    for (let i = 1; i < 32; i++) {
      const p = i < SIZE ? xy(i, SIZE, -0.2) : xy(SIZE, 2 * SIZE - i, -0.2);
      color(ink, 0.34);
      c.fillRect(p.x, p.y, 1.4, 1.4);
    }
  }
  const parcels = map.assets.filter((a) => !a.stop);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const p = { x, y };
      const active = wardAt(p) === ward;
      const road = map.roads[index(x, y)];
      const shade = active ? t.accent : ink;
      roof(x, y, 1, 1, 0, road ? ink : shade, road ? 0.19 : active ? 0.12 : 0.065);
      if (road && street(p)) {
        if (x % 8 === 3) path([xy(x + 0.5, y + 0.25), xy(x + 0.5, y + 0.75)], ink, 1, 0.53);
        if (y % 8 === 3) path([xy(x + 0.25, y + 0.5), xy(x + 0.75, y + 0.5)], ink, 1, 0.53);
      }
    }
  for (const { asset, path: points } of map.routes) {
    const line = points.map((p) => xy(p.x + 0.5, p.y + 0.5));
    const tone = asset.id.startsWith("legacy-") ? ink : t.accent;
    if (asset.kind === "metro") c.setLineDash([5, 3]);
    path(line, tone, asset.kind === "metro" ? 2.6 : 1.5, tone === ink ? 0.46 : 0.89);
    c.setLineDash([]);
    for (const p of [line[0], line.at(-1)])
      if (p) {
        color(tone);
        c.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
  }
  if (iso) {
    for (const a of parcels.sort(
      (a, b) => a.cell.x + a.cell.y - b.cell.x - b.cell.y || a.cell.x - b.cell.x,
    )) {
      if (a.kind === "road") {
        if (!a.active || !map.roads[tile(a.cell)])
          roof(a.cell.x + 0.1, a.cell.y + 0.1, 0.8, 0.8, 0, ink, 0.37);
        continue;
      }
      building(a);
    }
    // Keep labels outside the footprint. Ward positions follow the four
    // quadrants of the survey even when the player selects another city.
    for (const [i, d] of map.wards.entries()) {
      const right = i === 1 || i === 2;
      const bottom = i >= 2;
      const x = right ? width - 6 : 6;
      const text = Math.max(11, Math.min(17, width / 42));
      const y = bottom ? height - text * 2.3 : text * 1.25;
      const edge =
        i === 0
          ? xy(0, 4, 1.65)
          : i === 1
            ? xy(12, 0, 1.75)
            : i === 2
              ? xy(SIZE, 12, -0.86)
              : xy(4, SIZE, -0.88);
      const start = { x: x + (right ? -1 : 1) * text * 5.25, y };
      const bend = { x: edge.x + (right ? 1 : -1) * s * 1.55, y };
      const line = i === ward ? t.accent : ink;
      path([start, bend, edge], line, 0.85, i === ward ? 0.85 : 0.44);
      color(line);
      c.fillRect(edge.x - 2, edge.y - 2, 4, 4);
      c.textAlign = right ? "right" : "left";
      color(i === ward ? t.accent : ink);
      c.font = `bold ${text}px ${t.fontFamily}`;
      c.fillText(d.name.toUpperCase(), x, y);
      c.font = `${text * 1.4}px ${t.fontFamily}`;
      c.fillText(String(d.people), x, y + text * 1.4);
    }
  } else {
    c.font = `${Math.max(9, Math.min(s * 0.44, 15))}px ${t.fontFamily}`;
    for (let k = 0; k < SIZE; k++) {
      color(ink, 0.78);
      const x = xy(k + 0.5, -0.49);
      const y = xy(-0.5, k + 0.5);
      c.fillText(String(k), x.x, x.y);
      c.fillText(String(k), y.x, y.y);
    }
    for (const a of parcels) {
      const { x, y } = a.cell;
      if (a.kind === "road" && map.roads[tile(a.cell)]) continue;
      const shade = wardAt(a.cell) === ward ? t.accent : ink;
      roof(x + 0.05, y + 0.05, 0.9, 0.9, 0, shade, a.active ? 0.26 : 0.08);
      const point = xy(x + 0.5, y + 0.5);
      color(shade);
      c.fillText(a.active ? (symbols[a.kind] ?? "·") : "×", point.x, point.y);
    }
  }
  if (focus) {
    const x = focus.x;
    const y = focus.y;
    path([xy(x, y), xy(x + 1, y), xy(x + 1, y + 1), xy(x, y + 1), xy(x, y)], t.accent, 2.5);
  }
  c.restore();
}
