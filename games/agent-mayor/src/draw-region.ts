import type { CanvasTheme } from "@benchboss/viewer/canvas";
import { type Point, REGION_SIZE } from "./geometry";
import type { RegionMap } from "./map-reader";

function badge(site: Point, width: number, height: number) {
  const step = Math.min(width, height) / REGION_SIZE;
  const radius = Math.min(29.3, Math.hypot(site.x - 32, site.y - 32) + 4.2);
  const angle = Math.atan2(site.y - 32, site.x - 32);
  return {
    x: width / 2 + step * radius * Math.cos(angle),
    y: height / 2 + step * radius * Math.sin(angle),
  };
}

// Keep markers usable on narrow screens without making the closest
// neighbouring city steal a click on a visible site.
export function markerAt(
  map: RegionMap,
  width: number,
  height: number,
  x: number,
  y: number,
  focus: number,
) {
  const step = Math.min(width, height) / REGION_SIZE;
  if (step <= 0) return;
  let best = Math.max(12, step * 1.5);
  let selected: number | undefined;
  for (const p of map.markers) {
    const i = map.seats.indexOf(p.seat);
    if (p.code === "C") {
      const label = badge(p, width, height);
      if (
        Math.abs(label.x - x) < Math.max(10, step * 1.85) &&
        Math.abs(label.y - y) < Math.max(8, step)
      )
        return i;
    }
    if (p.state === "Unused" && i !== focus) continue;
    const distance = Math.hypot(
      x - width / 2 - (p.x - 32) * step,
      y - height / 2 - (p.y - 32) * step,
    );
    if (distance < best) {
      selected = i;
      best = distance;
    }
  }
  return selected;
}

// All map coordinates are relative to the recorded survey, including the
// coastline. The host can change its palette without changing any cell.
export function drawRegion(
  c: CanvasRenderingContext2D,
  map: RegionMap,
  width: number,
  height: number,
  t: Readonly<CanvasTheme>,
  focus: number,
) {
  const step = Math.min(width, height) / REGION_SIZE;
  const dx = (width - step * REGION_SIZE) / 2;
  const dy = (height - step * REGION_SIZE) / 2;
  const px = (p: Point) => dx + (p.x + 0.5) * step;
  const py = (p: Point) => dy + (p.y + 0.5) * step;
  const fg = t.background === t.dark ? t.light : t.dark;
  const terrain = map.terrain;
  const accent = t.accent;
  const depths: Record<string, number> = {
    "~": 0.035,
    "=": 0.05,
    ".": 0.063,
    "+": 0.097,
    "^": 0.139,
    "#": 0.19,
  };
  c.save();
  c.fillStyle = fg;
  for (const [y, row] of terrain.entries())
    for (const [x, s] of [...row].entries()) {
      const u = dx + x * step;
      const v = dy + y * step;
      c.globalAlpha = depths[s] ?? 0.1;
      c.fillRect(u, v, step + 0.2, step + 0.2);
      if (s === "~" || s === "=") {
        c.globalAlpha = s === "=" ? 0.85 : 0.23;
        c.fillRect(u + 0.18 * step, v + 0.5 * step, step * 0.64, 0.85);
      } else if (s === "#" && (x + y * 3) % 7 === 0) {
        c.globalAlpha = 0.5;
        c.lineWidth = 0.9;
        c.strokeStyle = fg;
        c.beginPath();
        c.moveTo(u + 0.08 * step, v + 0.7 * step);
        c.lineTo(u + 0.5 * step, v + 0.14 * step);
        c.lineTo(u + 0.92 * step, v + 0.7 * step);
        c.stroke();
      }
    }
  for (const shore of [false, true]) {
    c.globalAlpha = shore ? 0.82 : 0.35;
    c.strokeStyle = fg;
    c.lineWidth = shore ? 1.35 : 0.85;
    c.beginPath();
    for (const [y, row] of terrain.entries())
      for (const [x, s] of [...row].entries()) {
        for (const horizontal of [false, true]) {
          const next = horizontal ? terrain[y + 1]?.[x] : row[x + 1];
          if (!next || s === next) continue;
          const water = (s === "~" || s === "=") !== (next === "~" || next === "=");
          if (water !== shore) continue;
          const u = dx + (x + 1) * step;
          const v = dy + (y + 1) * step;
          c.moveTo(u, v);
          c.lineTo(u - (horizontal ? step : 0), v - (horizontal ? 0 : step));
        }
      }
    c.stroke();
  }
  c.globalAlpha = 0.23;
  c.fillStyle = fg;
  for (let i = 4; i < REGION_SIZE; i += 8)
    for (let j = 4; j < REGION_SIZE; j += 8) {
      const x = px({ x: i, y: j });
      const y = py({ x: i, y: j });
      c.fillRect(x - 3, y, 7, 1);
      c.fillRect(x, y - 3, 1, 7);
    }
  const owner = map.seats[focus];
  const selected = map.markers.find((m) => m.seat === owner && m.state === "Chosen");
  c.globalAlpha = 1;
  if (selected) {
    for (const destination of map.markers) {
      if (destination.state !== "Chosen" || destination.seat === owner) continue;
      c.beginPath();
      c.moveTo(px(selected), py(selected));
      c.lineTo(px(destination), py(destination));
      c.strokeStyle = t.background;
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = accent;
      c.lineWidth = 1.4;
      c.setLineDash([5, 4]);
      c.stroke();
      c.setLineDash([]);
    }
  }
  const size = Math.min(24, Math.max(10, step * 1.95));
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const [index, seat] of map.seats.entries()) {
    const active = seat === owner;
    const sites = map.markers.filter((m) => m.seat === seat);
    const label = sites.find((m) => m.code === "C");
    if (!label) continue;
    const color = active ? accent : fg;
    const { x, y } = badge(label, width, height);
    const anchor = sites.find((site) => site.state === "Chosen");
    const chain = active || !anchor ? sites : [anchor];
    c.beginPath();
    c.moveTo(x, y);
    for (const point of chain.slice().reverse()) c.lineTo(px(point), py(point));
    c.setLineDash(active ? [2, 2] : [1.5, 3]);
    c.lineWidth = active ? 1.55 : 1;
    c.strokeStyle = color;
    c.globalAlpha = active ? 1 : 0.68;
    c.stroke();
    c.globalAlpha = 1;
    c.setLineDash([]);
    for (const m of sites) {
      if (m.state === "Unused" && !active) continue;
      const tiny = m.state === "Unused" || (!active && m.state === "Open");
      const side = tiny ? Math.max(5, size * 0.4) : size;
      const x = px(m);
      const y = py(m);
      c.strokeStyle = color;
      c.lineWidth = 1.3;
      c.fillStyle = tiny ? t.background : color;
      c.fillRect(x - side / 2, y - side / 2, side, side);
      c.strokeRect(x - side / 2, y - side / 2, side, side);
      if (!tiny) {
        c.font = `bold ${Math.max(9, size * 0.77)}px ${t.fontFamily}`;
        c.fillStyle = t.background;
        c.fillText(m.code, x, y + 0.3);
      }
    }
    const s = String(index + 1).padStart(2, "0");
    c.font = `bold ${Math.max(12, size * 0.8)}px ${t.fontFamily}`;
    c.fillStyle = t.background;
    c.fillRect(
      x - size * 0.97,
      y - Math.max(size * 0.52, 8),
      size * 1.94,
      Math.max(size * 1.04, 16),
    );
    c.fillStyle = color;
    c.fillText(s, x, y + 0.3);
  }
  c.restore();
}
