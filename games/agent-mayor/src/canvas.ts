import { DEFAULT_CANVAS_THEME, type GameCanvasRenderer } from "@benchboss/viewer/canvas";
import { type Perspective, drawCity } from "./draw-city";
import { drawRegion } from "./draw-region";
import type { Point } from "./geometry";
import { readCity, readRegion } from "./map-reader";

export { markerAt } from "./draw-region";
export { cellAt, type Perspective } from "./draw-city";
export {
  readCity,
  readRegion,
  type GridAsset,
  type WardInfo,
  type CityMap,
  type RegionMap,
} from "./map-reader";
export { type Point, SIZE, PERMITS, wardAt, street, tile, hub } from "./geometry";
export interface MapSelection {
  layer?: "region" | Perspective;
  city?: number;
  year?: number;
  ward?: number;
  focus?: Point;
}
export function cityCanvas(selection: Readonly<MapSelection> = {}): GameCanvasRenderer {
  return {
    identity: {
      protocolVersion: 1,
      runtimeVersion: "0.1.0",
      gameId: "agent-mayor",
      revision: "1.0.0",
    },
    aspectRatio: 1.25,
    render(c, view, { width, height, theme = DEFAULT_CANVAS_THEME }) {
      const region = readRegion(view);
      if (!region) return false;
      const { city = 0, year = 100, ward = 0, focus } = selection;
      const seat = region.seats[city];
      if (!seat) return false;
      const layer = selection.layer ?? (view.result ? "city" : "region");
      const details = layer === "region" ? undefined : readCity(view, seat, year);
      if (layer !== "region" && !details) return false;
      c.fillStyle = theme.background;
      c.fillRect(0, 0, width, height);
      if (layer === "region") drawRegion(c, region, width, height, theme, city);
      else if (details) drawCity(c, details, width, height, theme, layer, ward, focus);
      return true;
    },
  };
}
export const agentMayorCanvas = cityCanvas();
