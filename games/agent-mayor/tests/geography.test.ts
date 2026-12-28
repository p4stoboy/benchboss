import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { newSession, observe, publicFrames, step } from "@benchboss/referee";
import { gameConfig } from "../../tests/config";
import { checkpoint, restore } from "../src/checkpoint";
import { silence, validCouncil } from "../src/council";
import { hub, tile, wardAt } from "../src/geometry";
import { connected, gridView } from "../src/grid";
import { asset, exposure } from "../src/infrastructure";
import { migrate } from "../src/migration";
import { type City, type Order, WARDS, type World, required } from "../src/model";
import { quote } from "../src/plans";
import { plugin } from "../src/plugin";
import { type SiteCode, connection, createRegion, found, siteFor } from "../src/region";
import { createWorld, resolve } from "../src/resolve";
import { journey, routes } from "../src/transport";

const seats = [mkSeatId(0), mkSeatId(1)];
const seat = required(seats[0]);
const rival = required(seats[1]);
const start = () => createWorld(seats, "map-test");
const plan = (...orders: Order[]) =>
  ({ kind: "plan", orders, budgets: "auto", message: "" }) as const;
function price(w: World, ...orders: Order[]) {
  return quote(w, required(w.cities[0]), plan(...orders));
}
function build(w: World, ...orders: Order[]) {
  const q = price(w, ...orders);
  if (!q.ok) throw Error(q.reason);
  const receipts = resolve(w, [plan(...q.orders), { kind: "caretaker" }]);
  expect(required(receipts[0]).ledger.capital).toBe(q.capital);
  return required(w.cities[0]);
}
const find = (c: City, kind: string) =>
  required(c.assets.find((a) => a.kind === kind && !a.id.startsWith("legacy-")));

describe("The opening survey", () => {
  it("generates repeatable dry exclusive sites and the same distance options for every mayor", () => {
    for (let count = 2; count <= 8; count++) {
      for (let i = 0; i < 10; i++) {
        const region = createRegion(`sample${i}`, count);
        expect(createRegion(`sample${i}`, count)).toEqual(region);
        expect(createRegion(`other${i}`, count).terrain).not.toEqual(region.terrain);
        const cells: string[] = [];
        for (const group of region.sites) {
          for (const s of group) {
            const key = `${s.x},${s.y}`;
            expect(cells).not.toContain(key);
            cells.push(key);
            expect([".", "+", "^"]).toContain(required(region.terrain[s.y]?.[s.x]));
          }
        }
        for (const from of [0, 1, 2])
          for (const to of [0, 1, 2]) {
            const budgets = region.sites.map((g) =>
              region.sites
                .filter((other) => other !== g)
                .map((other) => {
                  const a = required(g[from]);
                  const b = required(other[to]);
                  const edge = connection(a, b);
                  expect(edge).toEqual(connection(b, a));
                  return edge.distance;
                })
                .sort((a, b) => a - b),
            );
            expect(budgets.every((b) => b.join() === budgets[0]?.join())).toBeTrue();
          }
      }
    }
  });
  it("lets every mayor choose the same letter without competing for a tile", () => {
    const game = plugin.makeGame();
    for (const count of plugin.manifest.seatCounts) {
      const mayors = Array.from({ length: count }, (_, i) => mkSeatId(i));
      const opening = game.newMatch(gameConfig(plugin.manifest, "shared-code", mayors), "lake");
      for (const code of ["A", "B", "C"] as const) {
        const sealed = mayors.reduce((state, mayor) => {
          // Speech and siting are independent. Omit the site on just one B ballot.
          const ballot =
            code === "B" && mayor === seat
              ? { statement: "Open to trade.", letters: [] }
              : { ...silence(), site: code };
          const result = game.submit(state, mayor, ballot, "match.council");
          expect(result.accepted).toBeTrue();
          return result.state;
        }, opening);
        const revealed = game.observe(game.step(sealed), seat).publicState.region;
        const occupied: string[] = [];
        for (const city of revealed.cities) {
          expect(city.selected).toBe(code);
          const { x, y } = required(city.sites.find((site) => site.code === city.selected));
          expect(occupied).not.toContain(`${x},${y}`);
          occupied.push(`${x},${y}`);
        }
        expect(occupied).toHaveLength(count);
      }
    }
  });
  it("cannot select foreign or malformed coordinates, or move after founding", () => {
    const w = start();
    const own = required(siteFor(w.region, 0, "C"));
    const other = required(siteFor(w.region, 1, "C"));
    const valid = (site: unknown) => validCouncil(w, seat, { ...silence(), site });
    expect(valid({ x: own.x, y: own.y })).toBeTrue();
    for (const value of [
      "D",
      null,
      {},
      { x: other.x, y: other.y },
      { x: own.x, y: own.y, owner: seat },
      { x: own.x + 0.5, y: own.y },
      [own.x, own.y],
    ])
      expect(valid(value)).toBeFalse();
    w.year = 5;
    expect(valid("A")).toBeFalse();
    expect(validCouncil(w, seat, silence())).toBeTrue();
  });
  it("reveals all selected sites together, defaults missing mayors and leaves earlier frames intact", () => {
    const s = step(
      newSession({
        game: plugin.makeGame(),
        config: gameConfig(plugin.manifest, "towns", seats),
        seed: "private-map",
        ...plugin,
        defaultAction: plugin.safeDefault,
      }),
      { kind: "advanceTime", at: 0 },
    ).session;
    const original = structuredClone(s.state);
    const site = required(siteFor(s.state.world.region, 0, "A"));
    const commit = (v: unknown) =>
      step(s, { kind: "callTool", tool: "match.council", seat, input: { ...silence(), site: v } })
        .session;
    const a = commit({ x: site.x, y: site.y });
    const c = commit("C");
    expect(publicFrames(a)).toEqual(publicFrames(c));
    expect(observe(a, rival)).toEqual(observe(c, rival));
    expect(JSON.stringify(observe(a, rival))).not.toContain("private-map");
    const closed = step(a, { kind: "commitDefault", seat: rival }).session;
    const owner = plugin.makeGame().observe(closed.state, seat);
    expect(owner.publicState.region.cities.map((v) => v.selected)).toEqual(["A", "B"]);
    expect(owner.publicState.region.journeys).toHaveLength(1);
    expect(owner.privateState).toMatchObject({
      catalog: { station: { price: site.stationCredits } },
    });
    expect(s.state).toEqual(original);
    expect(
      plugin.publicView(closed.state).blocks.some((b) => b.title === "Grid changes"),
    ).toBeFalse();
    const one = step(closed, {
      kind: "callTool",
      tool: "match.plan",
      seat,
      input: plan({ id: "clinic", x: 0, y: 0 }),
    }).session;
    const two = step(closed, {
      kind: "callTool",
      tool: "match.plan",
      seat,
      input: plan({ id: "clinic", x: 2, y: 0 }),
    }).session;
    expect(observe(one, rival)).toEqual(observe(two, rival));
    expect(publicFrames(one)).toEqual(publicFrames(two));
    const settled = step(one, { kind: "commitDefault", seat: rival }).session;
    expect(plugin.makeGame().observe(settled.state, seat).privateState).toMatchObject({
      grid: { rows: expect.any(Array) },
    });
    expect(
      plugin.publicView(settled.state).blocks.some((b) => b.title === "Grid changes"),
    ).toBeFalse();
    expect(find(required(settled.state.world.cities[0]), "clinic").cell).toEqual({ x: 0, y: 0 });
  });
});

describe("Parcel reservations and projects", () => {
  it("rejects contradictory or overlapping plans before charging and reserves explicit lots before automatic ones", () => {
    const w = start();
    const c = required(w.cities[0]);
    const original = structuredClone(w);
    const home = required(c.assets.find((a) => a.kind === "flats")?.cell);
    for (const v of [
      { x: 0 },
      { y: 0 },
      { x: 16, y: 0 },
      { x: 1.5, y: 0 },
      { x: 0, y: -1 },
      { x: "0", y: 0 },
      home,
      hub(0),
      { x: 0, y: 0, ward: "Works" },
    ]) {
      expect(quote(w, c, { ...plan(), orders: [{ id: "factory", ...v }] }).ok).toBeFalse();
    }
    const a = { id: "clinic", x: 0, y: 0 };
    expect(price(w, a, { ...a, id: "park" }).ok).toBeFalse();
    expect(
      price(w, { id: "zone", ward: "Centre", use: "residential" }, { ...a, id: "factory" }).ok,
    ).toBeFalse();
    const first = price(w, { id: "clinic", ward: "Centre" });
    if (!first.ok) throw Error(first.reason);
    const explicit = { ...required(first.orders[0]), id: "park" };
    const automatic = { id: "clinic", ward: "Centre" };
    const forward = price(w, explicit, automatic);
    expect(forward).toEqual(price(w, automatic, explicit));
    if (!forward.ok) throw Error(forward.reason);
    expect(forward.orders[0]).not.toMatchObject({ x: explicit.x, y: explicit.y });
    expect(w).toEqual(original);
  });
  it("keeps the same cell through conversion, holds it until retirement, and reuses it exactly once", () => {
    const w = start();
    const p = { x: 12, y: 8 };
    const c = build(w, { id: "office", ...p });
    c.topics.push("Planning");
    const ward = required(c.wards[wardAt(p)]);
    expect(find(c, "office").cell).toEqual(p);
    const permits = ward.sites;
    expect(
      price(w, { id: "retire", asset: find(c, "office").id }, { id: "park", ...p }).ok,
    ).toBeFalse();
    build(w, { id: "convert", asset: find(c, "office").id });
    expect(find(c, "flats").cell).toEqual(p);
    expect(ward.sites).toBe(permits);
    build(w, { id: "infill", asset: find(c, "flats").id });
    expect(find(c, "flats").cell).toEqual(p);
    expect(price(w, { id: "park", ...p }).ok).toBeFalse();
    build(w, { id: "retire", asset: find(c, "flats").id });
    expect(ward.sites).toBe(permits + 1);
    build(w, { id: "park", ...p });
    expect(ward.sites).toBe(permits);
    const restored = restore(checkpoint(w));
    expect(gridView(required(restored.cities[0]))).toEqual(gridView(c));
    expect(find(required(restored.cities[0]), "park").cell).toEqual(p);
  });
  it("connects roads independently of order and disables routes whose stops lose street access", () => {
    const w = start();
    const stop = { x: 1, y: 0 };
    const branch = { id: "road", ...stop };
    const link = { id: "road", x: 2, y: 0 };
    const route = { id: "bus", from: "Centre", to: "Works", start: stop, end: hub(1) };
    expect(price(w, branch).ok).toBeFalse();
    expect(price(w, route).ok).toBeFalse();
    expect(price(w, { ...route, start: hub(1) }).ok).toBeFalse();
    expect(price(w, { ...route, end: undefined }).ok).toBeFalse();
    expect(price(w, route, branch, link)).toEqual(
      price(w, link, branch, { ...route, from: "Works", to: "Centre", start: hub(1), end: stop }),
    );
    const c = build(w, route, branch, link);
    const line = find(c, "bus");
    expect(line.cell).toEqual(stop);
    expect(connected(c)[tile(stop)]).toBeTrue();
    expect(required(c.wards[0]).sites).toBe(6);
    const ride = () => routes(w).paths[1]?.find((t) => t.legs[0]?.id === line.id);
    const extended = required(ride());
    const inherited = required(
      routes(w).paths[1]?.find((t) => t.legs[0]?.id.startsWith("legacy-")),
    );
    expect(extended.time).toBeGreaterThan(inherited.time);
    expect(extended.fare).toEqual(inherited.fare);
    const trunk = required(c.assets.find((a) => a.kind === "road" && a.cell?.x === 2));
    trunk.condition = 0;
    expect(connected(c)[tile(stop)]).toBeFalse();
    expect(ride()).toBeUndefined();
    expect(journey(routes(w), 0, 0, 0, 1)).toBeDefined();
  });
});

describe("Real geography effects", () => {
  it("changes station invoices, resource output, fares, travel time, and air exposure without changing the seed", () => {
    function measure(site: SiteCode) {
      const w = found(start(), [{ site }, { site: "B" }]);
      const a = required(w.cities[0]);
      const b = required(w.cities[1]);
      a.topics.push("Transit", "Energy");
      a.cash *= 3;
      const q = price(w, { id: "station", x: 0, y: 0 });
      if (!q.ok) throw Error(q.reason);
      build(
        w,
        { id: "station", x: 0, y: 0 },
        { id: "waterworks", x: 2, y: 0 },
        { id: "solar", x: 4, y: 0 },
      );
      const water = find(a, "waterworks").potential;
      const solar = find(a, "solar").potential;
      for (const c of [a, b]) {
        const t = asset("station", "station", 0);
        const r = asset("line", "rail_pact", 0);
        r.station = t.id;
        r.partner = 1 - c.id;
        t.slots = 80;
        r.slots = 80;
        c.assets = [t, r];
      }
      const trip = required(journey(routes(w), 0, 0, 1, 0));
      const f = asset("works", "factory", 0);
      f.filled = 2000;
      a.assets = [f];
      b.assets = [];
      exposure(w);
      return {
        cost: q.capital,
        water,
        solar,
        time: trip.time,
        fare: trip.fare,
        air: required(b.wards[0]).air,
      };
    }
    const inner = measure("A");
    const outer = measure("C");
    expect(inner.cost).toBeGreaterThan(outer.cost);
    expect(inner.water).toBeGreaterThan(outer.water);
    expect(inner.solar).toBeLessThan(outer.solar);
    expect(inner.time).toBeLessThan(outer.time);
    expect(inner.fare).toBeLessThan(outer.fare);
    expect(inner.air).toBeGreaterThan(outer.air);
  });
  it("makes an otherwise identical offer reachable for a nearby household but too costly farther away", () => {
    function move(site: SiteCode) {
      const w = found(start(), [{ site }, { site }]);
      w.pool = 0;
      w.year = 1;
      const c = required(w.cities[0]);
      const b = required(w.cities[1]);
      b.households = [];
      c.households = c.households.slice(0, 1);
      const home = required(c.households[0]);
      home.tenure = 1;
      home.income = 1000;
      home.serviced = true;
      home.home = "market";
      for (const p of home.members) {
        p.age = 40;
        p.job = c.id;
      }
      required(c.wards[home.ward]).accessible = true;
      migrate(
        w,
        [60, 75].map((value) => WARDS.map(() => Array(12).fill(value))),
        routes(w),
      );
      return c.ledger.outgoing;
    }
    expect(move("A")).toBeGreaterThan(0);
    expect(move("C")).toBe(0);
  });
  it("makes local distance affect staffed service delivery and actual accounts", () => {
    const local = (x: number, road: boolean) => {
      const w = start();
      const c = build(
        w,
        { id: "clinic", x, y: 0 },
        ...(road
          ? [
              { id: "road", x: 2, y: 0 },
              { id: "road", x: 1, y: 0 },
            ]
          : []),
      );
      const clinic = find(c, "clinic");
      return {
        slots: clinic.slots,
        access: clinic.access,
        used: clinic.used,
        cash: c.cash,
        score: c.score,
      };
    };
    const near = local(2, false);
    const far = local(0, false);
    const extended = local(0, true);
    expect(near.access).toBeLessThan(far.access);
    expect(near.slots).toBeGreaterThan(far.slots);
    expect(extended.slots).toBeGreaterThan(far.slots);
    expect(near.used).toBeGreaterThan(far.used);
    expect(near.score).not.toBe(far.score);
    expect(near.cash).not.toBe(far.cash);
  });
  it("spreads industrial emissions and amenity effects to real housing lots", () => {
    function locate(x: number, y: number) {
      const w = start();
      const c = build(w, { id: "factory", x, y });
      const f = find(c, "factory");
      const rent = required(c.wards[0]).landValue;
      for (const city of w.cities)
        for (const a of city.assets) {
          a.used = 0;
          a.filled = 0;
        }
      f.filled = 150;
      exposure(w);
      return { rent, air: required(c.wards[0]).air, traffic: required(c.wards[0]).traffic };
    }
    const near = locate(2, 0);
    const far = locate(7, 7);
    expect(near.rent).toBeLessThan(far.rent);
    expect(near.air).toBeGreaterThan(far.air);
    expect(near.traffic).not.toBe(far.traffic);
  });
});
