import { beforeAll, describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { type SpectatorView, foldFrames } from "@benchboss/protocol";
import {
  fullFrames,
  newSession,
  publicFrames,
  sessionLog,
  step,
  verifyPluginReplay,
} from "@benchboss/referee";
import { isSpectatorView } from "@benchboss/viewer";
import { gameConfig } from "../../tests/config";
import {
  type MapSelection,
  agentMayorCanvas,
  cellAt,
  cityCanvas,
  markerAt,
  readCity,
  readRegion,
} from "../src/canvas";
import { connected } from "../src/grid";
import { type Order, required } from "../src/model";
import { plugin } from "../src/plugin";

function draw(view: SpectatorView, selection: MapSelection = {}) {
  const trace: string[] = [];
  const ctx = Object.fromEntries(
    [
      "fillRect",
      "strokeRect",
      "save",
      "beginPath",
      "stroke",
      "closePath",
      "moveTo",
      "lineTo",
      "fill",
      "fillText",
      "setLineDash",
      "restore",
    ].map((k) => [k, (...args: unknown[]) => trace.push([k, ...args].join(" "))]),
  ) as unknown as CanvasRenderingContext2D;
  const ok = cityCanvas(selection).render(ctx, view, { width: 800, height: 640 });
  return { ok, trace };
}
const seats = [mkSeatId(0), mkSeatId(1)];
const seat = required(seats[0]);
const recordedRoads: boolean[][] = [];
let start: SpectatorView;
let after: SpectatorView;
let live: SpectatorView;
let end: SpectatorView;

beforeAll(() => {
  const seed = "atlas";
  let s = step(
    newSession({
      game: plugin.makeGame(),
      config: gameConfig(plugin.manifest, "atlas", seats),
      seed,
      ...plugin,
      defaultAction: plugin.safeDefault,
    }),
    { kind: "advanceTime", at: 0 },
  ).session;
  start = plugin.publicView(s.state);
  recordedRoads.push(connected(required(s.state.world.cities[0])));
  for (let i = 0; i < 20; i++) {
    for (const id of seats) {
      const r = step(s, {
        kind: "callTool",
        seat: id,
        tool: "match.council",
        input: {
          statement: "",
          letters: [],
          ...(i === 0 ? { site: id === seat ? "C" : "A" } : {}),
        },
      });
      expect(r.output.ok).toBeTrue();
      s = r.session;
    }
    const target = s.state.world.cities[0]?.assets.find((a) => a.kind === "clinic" && a.site);
    const orders: Order[] =
      i === 0
        ? [
            { id: "clinic", x: 0, y: 0 },
            { id: "road", x: 2, y: 0 },
          ]
        : i === 1
          ? [{ id: "retire", asset: required(target).id }]
          : [];
    if (i === 19) orders.push({ id: "property_tax", cents: 50 });
    const r = step(s, {
      kind: "callTool",
      seat,
      tool: "match.plan",
      input: { kind: "plan", orders, budgets: "auto", message: "" },
    });
    expect(r.output.ok).toBeTrue();
    s = step(r.session, { kind: "commitDefault", seat: required(seats[1]) }).session;
    recordedRoads.push(connected(required(s.state.world.cities[0])));
    if (i === 0) {
      after = required(foldFrames(publicFrames(s)) ?? undefined);
      live = required(foldFrames(fullFrames(s)) ?? undefined);
    }
    if (i !== 19)
      expect(publicFrames(s).flatMap((f) => f.view.blocks.map((b) => b.title))).not.toContain(
        "Grid changes",
      );
  }
  end = required(foldFrames(publicFrames(s)) ?? undefined);
  const complete = required(foldFrames(fullFrames(s)) ?? undefined);
  expect(complete.result).toEqual(end.result);
  expect(complete.blocks).toEqual(plugin.fullView(s.state).blocks);
  expect(
    verifyPluginReplay({
      plugin,
      config: s.config,
      seed,
      log: sessionLog(s),
      publishedResult: end.result,
    }).ok,
  ).toBeTrue();
}, 30000);

describe("Agent Mayor recorded map playback", () => {
  it("renders the survey live and refuses private layers even if controls request them", () => {
    expect(agentMayorCanvas.identity.revision).toBe(plugin.manifest.revision);
    expect(readRegion(start)?.markers.every((a) => a.state === "Open")).toBeTrue();
    expect(
      readRegion(after)
        ?.markers.filter((a) => a.state === "Chosen")
        .map((a) => a.code),
    ).toEqual(["C", "A"]);
    expect(draw(start).ok).toBeTrue();
    expect(draw(after).ok).toBeTrue();
    expect(draw(after, { layer: "city" })).toEqual({ ok: false, trace: [] });
    expect(readCity({ ...after, blocks: end.blocks }, seat, 5)).toBeUndefined();
  });
  it("renders live Full up to the last settlement, without a terminal result or future maps", () => {
    expect(isSpectatorView(live)).toBeTrue();
    expect(live.result).toBeNull();
    expect(live.progress).toEqual(after.progress);
    for (const layer of ["city", "grid"] as const) {
      expect(draw(live, { layer }).ok).toBeTrue();
      expect(draw(live, { layer })).toEqual(draw(end, { layer, year: 5 }));
      expect(draw(live, { layer, year: 0 })).toEqual(draw(end, { layer, year: 0 }));
      expect(draw(live, { layer, year: 10 }).ok).toBeFalse();
    }
    const blocks = [...end.blocks, ...live.blocks.filter((b) => b.title === "Settlement news")];
    expect(readCity({ ...live, blocks }, seat, 10)).toBeUndefined();
  });
  it("reconstructs commissioning, demolition and roads at arbitrary seek positions from a single terminal view", () => {
    expect(isSpectatorView(end)).toBeTrue();
    const before = structuredClone(end);
    for (const year of [100, 0, 5, 10, 5]) {
      const grid = required(readCity(end, seat, year));
      const clinic = grid.assets.find(
        (a) => a.kind === "clinic" && a.cell.x === 0 && a.cell.y === 0,
      );
      expect(Boolean(clinic)).toBe(year === 5);
      expect(grid.roads).toEqual(required(recordedRoads[year / 5]));
      if (year === 5) expect(grid.roads[2]).toBeTrue();
      expect(grid.wards.reduce((sum, w) => sum + w.people, 0)).toBeGreaterThan(0);
    }
    const plan = draw(end, { layer: "grid", year: 5 });
    expect(plan.ok).toBeTrue();
    expect(plan.trace).toContainEqual(expect.stringMatching(/^fillText \+ /));
    expect(draw(end, { layer: "grid", year: 10 }).trace).not.toEqual(plan.trace);
    const city = draw(end, { layer: "city", year: 5 });
    expect(city.ok).toBeTrue();
    expect(city.trace).not.toEqual(plan.trace);
    expect(draw(end, { layer: "grid", year: 5 }).trace).toEqual(plan.trace);
    expect(end).toEqual(before);
  });
  it("reports the same rent in ward coverage and the map after a property tax change", () => {
    const table = end.blocks.find((b) => b.title === "Ward coverage");
    if (table?.kind !== "table") throw Error("missing ward coverage");
    const rentColumn = table.columns.indexOf("Rent (cents)");
    for (const id of seats) {
      const grid = required(readCity(end, id, 100));
      for (const ward of grid.wards) {
        const row = required(table.rows.find(([who, name]) => who === id && name === ward.name));
        expect(row[rentColumn]).toBe(ward.rent);
      }
    }
  });
  it("keeps the text fallback for missing, ambiguous or out-of-grid records", () => {
    expect(draw({ ...start, blocks: [] }).ok).toBeFalse();
    const terrain = required(start.blocks.find((b) => b.title === "Regional terrain"));
    expect(draw({ ...start, blocks: [...start.blocks, terrain] }).ok).toBeFalse();
    const invalid = structuredClone(end);
    const block = invalid.blocks.find((b) => b.title === "Grid changes");
    if (block?.kind !== "table") throw Error("missing grid data");
    required(block.rows[0])[4] = -1;
    expect(draw(invalid, { layer: "city" })).toEqual({ ok: false, trace: [] });
    expect(draw(end, { layer: "grid", year: 3 }).ok).toBeFalse();
    expect(draw(end, { layer: "city", city: 8 }).ok).toBeFalse();
  });
  it("uses the published map to select a mayor at desktop and mobile sizes", () => {
    const map = required(readRegion(after));
    const chosen = required(map.markers.find((p) => p.seat === seats[1] && p.state === "Chosen"));
    for (const width of [310, 800]) {
      const height = width / 1.25;
      const x = (width - height) / 2 + ((chosen.x + 0.5) * height) / map.terrain.length;
      const y = ((chosen.y + 0.5) * height) / map.terrain.length;
      expect(markerAt(map, width, height, x, y, 0)).toBe(1);
      expect(markerAt(map, width, height, 0, 0, 0)).toBeUndefined();
    }
  });
  it("maps pointer positions to the same ground cell in both projections", () => {
    expect(cellAt("city", 800, 640, 400, 400)).toEqual({ x: 9, y: 9 });
    expect(cellAt("grid", 800, 640, 400, 320)).toEqual({ x: 8, y: 8 });
    for (const layer of ["city", "grid"] as const)
      expect(cellAt(layer, 800, 640, 0, 0)).toBeUndefined();
  });
});
