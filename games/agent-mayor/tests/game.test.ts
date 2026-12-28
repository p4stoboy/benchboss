import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import {
  newSession,
  observe,
  publicFrames,
  sessionLog,
  step,
  verifyPluginReplay,
} from "@benchboss/referee";
import { gameConfig } from "../../tests/config";
import { respond, speak } from "../sim/mayors";
import { simulate } from "../sim/run";
import { strategies, strategy } from "../sim/strategies";
import { checkpoint, restore } from "../src/checkpoint";
import { silence } from "../src/council";
import { required } from "../src/model";
import { plugin } from "../src/plugin";

function session(n = 2, seed = "hidden-seed") {
  const seats = Array.from({ length: n }, (_, i) => mkSeatId(i));
  return newSession({
    game: plugin.makeGame(),
    config: gameConfig(plugin.manifest, "cities", seats),
    seed,
    ...plugin,
    defaultAction: plugin.safeDefault,
  });
}
function planning(s: ReturnType<typeof session>, withCouncil = false) {
  let current = s;
  for (const { seat } of s.state.world.cities.slice().reverse()) {
    const w = s.state.world;
    const c = required(w.cities.find((x) => x.seat === seat));
    const input = withCouncil ? speak(w, c, required(strategies[c.id])) : silence();
    const r = step(current, { kind: "callTool", seat, tool: "match.council", input });
    expect(r.output.ok).toBeTrue();
    current = r.session;
  }
  expect(current.state.phase).toBe("plan");
  return current;
}
const tool = "match.plan";
const mayor = mkSeatId(0);
const other = mkSeatId(1);
const plan = {
  kind: "plan",
  budgets: "auto",
  orders: [{ id: "clinic", ward: "Works" }],
  message: "private until settled",
} as const;
describe("Agent Mayor v1", () => {
  it("settles the rulebook's five orders in one plan after a single council response", async () => {
    const rules = await Bun.file(`${import.meta.dir}/../RULES.md`).text();
    const example = (heading: string): unknown => {
      const section = required(rules.split(`## ${heading}`)[1]).split("\n## ")[0];
      return JSON.parse(required(section?.match(/```json\n([\s\S]*?)\n```/)?.[1]));
    };
    const council = step(session(), {
      kind: "callTool",
      seat: mayor,
      tool: "match.council",
      input: example("Convene the council"),
    });
    expect(council.output.ok).toBeTrue();
    const open = step(council.session, { kind: "commitDefault", seat: other }).session;
    const input = example("Submit a plan");
    const sealed = step(open, { kind: "callTool", seat: mayor, tool, input });
    expect(sealed.output.ok).toBeTrue();
    expect(
      step(sealed.session, { kind: "callTool", seat: mayor, tool, input }).output.ok,
    ).toBeFalse();
    const settled = step(sealed.session, { kind: "commitDefault", seat: other }).session;
    const city = required(settled.state.world.cities[0]);
    expect(settled.state.phase).toBe("council");
    expect(settled.state.world.year).toBe(5);
    expect(city.orders.map((o) => o.id).sort()).toEqual([
      "backup_power",
      "clinic",
      "income_tax",
      "school",
      "study",
    ]);
    expect(city.topics).toContain("Energy");
    expect(city.incomeTax).toBe(12);
    expect(city.diary).toHaveLength(1);
  });
  it("keeps an uncommitted rival's observations identical across different sealed plans", () => {
    const initial = planning(session());
    const submit = (input: unknown) =>
      step(initial, { kind: "callTool", tool, seat: mayor, input }).session;
    const a = submit(plan);
    const b = submit({ kind: "caretaker" });
    expect(observe(a, other)).toEqual(observe(b, other));
    expect(plugin.publicView(a.state)).toEqual(plugin.publicView(b.state));
    expect(plugin.fullView(a.state)).toEqual(plugin.fullView(b.state));
    expect(plugin.makeGame().step(a.state)).toBe(a.state);
    expect(JSON.stringify(observe(a, other))).not.toMatch(
      /private until settled|hidden-seed|"members"|"households"|"census"/,
    );
    expect(step(a, { kind: "callTool", tool, seat: mayor, input: plan }).output.ok).toBeFalse();
    const result = step(a, { kind: "commitDefault", seat: other }).session;
    expect(result.state.world.year).toBe(5);
    expect(result.state.receipts).toHaveLength(10);
    expect(JSON.stringify(plugin.publicView(result.state))).toContain(plan.message);
    expect(initial.state.world.year).toBe(0);
    expect(a.state.world.cities[0]?.message).toBe("");
  });
  it("shows resolved news in Full without exposing sealed choices, mail, or diaries", () => {
    const start = session();
    const council = step(start, {
      kind: "callTool",
      seat: mayor,
      tool: "match.council",
      input: {
        site: "A",
        statement: "published statement",
        letters: [{ to: other, text: "private letter" }],
      },
    }).session;
    const full = (s: ReturnType<typeof session>) => JSON.stringify(plugin.fullView(s.state));
    expect(full(council)).not.toMatch(/published statement|private letter|Chosen/);
    const planning = step(council, { kind: "commitDefault", seat: other }).session;
    expect(full(planning)).toContain("published statement");
    expect(full(planning)).not.toContain("private letter");
    const pending = step(planning, {
      kind: "callTool",
      seat: mayor,
      tool,
      input: { ...plan, diary: "private note" },
    }).session;
    expect(full(pending)).not.toContain(plan.message);
    const settled = step(pending, { kind: "commitDefault", seat: other }).session;
    const next = [mayor, other].reduce(
      (s, seat) => step(s, { kind: "commitDefault", seat }).session,
      settled,
    );
    const news = plugin.fullView(next.state).blocks.find((b) => b.title === "Settlement news");
    if (news?.kind !== "table") throw Error("Missing settlement news");
    expect(news.rows).toContainEqual([5, mayor, "published statement", plan.message, "—"]);
    for (const s of [start, council, planning, pending, settled, next]) {
      expect(full(s)).not.toMatch(
        /private letter|private note|hidden-seed|"members"|"households"|"census"/,
      );
      expect(JSON.stringify(plugin.publicView(s.state))).not.toMatch(
        /Settlement news|Grid changes|Plan history|Annual accounts/,
      );
    }
  });
  it("shows only public standings to rivals and Public spectators while the owner sees their records", () => {
    const game = plugin.makeGame();
    const initial = planning(session());
    const sealed = step(initial, { kind: "callTool", tool, seat: mayor, input: plan }).session;
    const settled = step(sealed, { kind: "commitDefault", seat: other }).session.state;
    const city = required(settled.world.cities[0]);
    const exact = required(game.score(settled)[mayor]);
    const rival = game.observe(settled, other);
    expect(rival.publicState.cities[0]).toEqual({
      seat: mayor,
      score: Number(exact.toFixed(2)),
      message: plan.message,
      contract: null,
    });
    const owner = game.observe(settled, mayor);
    expect(owner.publicState).toEqual(rival.publicState);
    expect(owner.privateState).toMatchObject({
      people: required(settled.census[0]).people,
      cash: city.cash,
      score: exact,
      averageHappiness: city.averageHappiness,
      happinessPoints: city.happinessPoints,
      ratings: city.ratings,
      orders: plan.orders,
      ledger: city.ledger,
    });

    // Vary private details after settlement without changing the public result.
    const altered = structuredClone(settled);
    const hidden = required(altered.world.cities[0]);
    hidden.orders = [];
    hidden.cash++;
    hidden.averageHappiness = 0;
    hidden.happinessPoints.Room = 0;
    hidden.ledger.jobs++;
    hidden.ledger.civic.crimes++;
    hidden.ratings.fill(0);
    hidden.topics.push("Energy");
    required(hidden.wards[0]).rent++;
    required(altered.census[0]).people++;
    expect(game.observe(altered, mayor).privateState).not.toEqual(owner.privateState);
    expect(game.observe(altered, other)).toEqual(rival);
    expect(plugin.publicView(altered)).toEqual(plugin.publicView(settled));
  });
  it("alerts only the owning mayor when multiple crews compete for an empty hiring pool", () => {
    const initial = planning(session());
    const world = restore(initial.state);
    const city = required(world.cities[0]);
    for (const h of city.households) {
      if (h.ward === 1) for (const p of h.members) p.skill = 0;
    }
    const state = { ...initial.state, ...checkpoint(world) };
    if (state.phase !== "plan") throw Error("Expected the opening plan");
    const game = plugin.makeGame();
    const settled = game.step({
      ...state,
      pending: [{ kind: "caretaker" }, { kind: "caretaker" }],
    });
    const { privateState, publicState } = game.observe(settled, mayor);
    if (!("years" in privateState)) throw Error("Missing private receipts");
    const grid = required(city.assets.find((a) => a.ward === 1 && a.kind === "business_grid"));
    const first = required(privateState.years[0]);
    const row = required(first.ledger.staffing.find((g) => g.asset === grid.id));
    expect(row).toMatchObject({
      hiringWard: "Works",
      ward: "Works",
      reason: "no_skills",
      hired: 0,
      eligible: 0,
    });
    expect(row.lost.factory).toBeGreaterThan(0);
    expect(row.contractorCost).toBeGreaterThan(0);
    expect(privateState.assets.find((a) => a.id === grid.id)?.coveragePct).toBeDefined();
    const alert = required(
      privateState.staffingAlerts.find((a) => a.year === first.year && a.hiringWard === "Works"),
    );
    expect(alert.assets).toContain(grid.id);
    expect(alert.assets.length).toBeGreaterThan(1);
    expect(JSON.stringify(publicState)).not.toMatch(/staffing|coveragePct|contractorCost/);
    const rival = game.observe(settled, other);
    const changed = structuredClone(settled);
    required(changed.receipts.find((r) => r.city === city.id)).ledger.staffing = [];
    expect(game.observe(changed, mayor)).not.toEqual(game.observe(settled, mayor));
    expect(game.observe(changed, other)).toEqual(rival);
    expect(plugin.publicView(changed)).toEqual(plugin.publicView(settled));
  });

  it("charges semantic retries, defaults on exhaustion and times out the other seat exactly once", () => {
    let s = planning(step(session(), { kind: "advanceTime", at: 0 }).session);
    const input = { ...plan, orders: [{ id: "study", topic: "Applied science" }] };
    const first = step(s, { kind: "callTool", seat: mayor, tool, input });
    expect(first.output.ok).toBeFalse();
    expect(first.session.state.pending[0]).toBeNull();
    s = step(first.session, { kind: "callTool", seat: mayor, tool, input }).session;
    expect(s.state.pending[0]).toEqual({ kind: "caretaker" });
    s = step(s, { kind: "advanceTime", at: 60000 }).session;
    expect(s.state.world.year).toBe(5);
    expect(s.state.world.cities.every((c) => !c.topics.length)).toBeTrue();
    expect(
      step(planning(s), { kind: "callTool", seat: mayor, tool, input: plan }).output.ok,
    ).toBeTrue();
  });
  it("rejects invalid lobby sizes, alternate revisions and injected rule overrides", () => {
    const cfg = gameConfig(plugin.manifest, "illegal", [mayor, other]);
    expect(cfg.identity.revision).toBe("1.0.0");
    for (const c of [
      { ...cfg, seats: [mayor] },
      { ...cfg, identity: { ...cfg.identity, revision: "other" } },
      { ...cfg, identity: { ...cfg.identity, revision: "1.1.0" } },
      { ...cfg, identity: { ...cfg.identity, revision: "1.2.0" } },
      { ...cfg, identity: { ...cfg.identity, revision: "1.3.0" } },
      { ...cfg, identity: { ...cfg.identity, revision: "1.4.0" } },
      { ...cfg, rules: { years: 5 } },
    ])
      expect(() => plugin.makeGame().newMatch(c, "seed")).toThrow();
  });
  it("ignores earlier leads and shares equal closing placements regardless of population", () => {
    const game = plugin.makeGame();
    const start = session().state;
    const owner = game.observe(start, mayor);
    expect(owner.privateState).toMatchObject({ score: 0, averageHappiness: null, years: [] });
    // Set up two identical final terms, apart from a hypothetical earlier lead.
    const final = planning(session()).state;
    final.world.year = 95;
    if (final.phase !== "plan") throw Error("Expected planning");
    final.pending = final.world.cities.map(() => ({ kind: "caretaker" }));
    const changed = structuredClone(final);
    required(changed.world.cities[0]).score = 2500;
    required(changed.world.cities[1]).score = 1;
    const end = game.step(final);
    const rerun = game.step(changed);
    expect(game.score(rerun)).toEqual(game.score(end));
    expect(plugin.publicView(rerun).result).toEqual(plugin.publicView(end).result);
    // Equal scores can represent very different populations and happiness.
    for (const [i, city] of end.world.cities.entries()) {
      const census = required(end.census[i]);
      census.people = i ? 4000 : 3000;
      city.averageHappiness = i ? 60 : 80;
      city.score = 2400;
    }
    const tied = plugin.publicView(end).result;
    expect(tied?.seats.map((s) => [s.placement, s.outcome])).toEqual([
      [1, "draw"],
      [1, "draw"],
    ]);
    required(end.world.cities[0]).score -= 0.01;
    expect(plugin.publicView(end).result?.seats.map((s) => s.placement)).toEqual([2, 1]);
  });
  it("replays an eight-seat century and agrees with the in-memory simulator despite reverse commitment order", () => {
    const seed = "parity";
    let shipments = 0;
    let idleCost = 0;
    let boardings = 0;
    let s = step(session(8, seed), { kind: "advanceTime", at: 0 }).session;
    for (let turn = 0; turn < 20; turn++) {
      s = planning(s, true);
      const w = s.state.world;
      for (const c of w.cities.slice().reverse()) {
        const policy = required(strategies[c.id]);
        const input = respond(
          w,
          c,
          policy,
          required(s.state.council ?? undefined),
          strategy(w, c, policy),
          false,
        );
        const r = step(s, { kind: "callTool", tool, input, seat: c.seat });
        expect(r.output.ok).toBeTrue();
        s = r.session;
      }
      expect(s.state.world.year).toBe((turn + 1) * 5);
      const published = plugin.publicView(s.state);
      const standings = published.blocks.find((b) => b.kind === "table" && b.title === "Cities");
      if (standings?.kind !== "table") throw Error("Missing standings");
      expect(published.result === null).toBe(turn < 19);
      const scores = plugin.makeGame().score(s.state);
      for (const city of s.state.world.cities) {
        const closing = required(
          s.state.receipts.find((r) => r.city === city.id && r.year === s.state.world.year),
        );
        const expected = (closing.people * closing.averageHappiness) / 100;
        expect(scores[city.seat]).toBeCloseTo(expected, 9);
        expect(standings.rows[city.id]?.[1]).toBe(closing.score);
        expect(s.state.maps.at(-1)?.cities[city.id]?.[5]).toBe(closing.score);
        expect(s.state.maps.at(-1)?.cities[city.id]?.[11]).toBe(
          Number(closing.averageHappiness.toFixed(2)),
        );
        if (turn === 19) {
          expect(published.result?.seats[city.id]?.metrics).toContainEqual({
            label: "Year 100 score",
            value: closing.score,
          });
        }
      }
      for (const city of s.state.world.cities)
        for (const a of city.assets) {
          if (a.site && ["health", "education", "safety"].includes(a.department) && !a.hires)
            idleCost += a.spent;
          if (a.kind === "freight_yard") shipments += a.used;
          if (!a.group && (a.kind === "bus" || a.kind === "metro")) boardings += a.used;
        }
    }
    const log = sessionLog(s);
    const summary = simulate({ seed, lineup: [...strategies] }, true);
    expect(shipments).toBeGreaterThan(0);
    expect(idleCost).toBeGreaterThan(0);
    expect(summary.reduce((n, r) => n + required(r.metrics).unstaffedSpend, 0)).toBe(idleCost);
    expect(boardings).toBeGreaterThan(0);
    expect(summary.reduce((n, r) => n + required(r.metrics).shipped, 0)).toBe(shipments);
    expect(summary.reduce((n, r) => n + required(r.metrics).boardings, 0)).toBe(boardings);
    expect(summary.some((r) => required(r.activity).contracts > 0)).toBeTrue();
    expect(summary.some((r) => required(r.activity).outreachYears > 0)).toBeTrue();
    const result = plugin.publicView(s.state).result;
    for (const c of summary) {
      expect(plugin.makeGame().score(s.state)[mkSeatId(c.city)]).toBe(c.score);
      expect(result?.seats[c.city]?.placement).toBe(c.rank);
      expect(s.state.world.cities[c.city]?.diary.length).toBe(required(c.activity).entries);
      expect(s.state.world.cities[c.city]?.ledger.civic.unsolved).toBe(
        required(c.activity).unsolved,
      );
      expect(s.state.census[c.city]?.people).toBe(c.snapshots.at(-1)?.[1]);
    }
    expect(plugin.makeGame().legalActions(s.state, mayor)).toEqual([]);
    expect(plugin.makeGame().observe(s.state, mayor).publicState.offers).toEqual([]);
    expect(plugin.publicView(s.state).blocks).toContainEqual(
      expect.objectContaining({ title: "Annual accounts", rows: expect.any(Array) }),
    );
    expect(publicFrames(s).length).toBeGreaterThan(20);
    expect(verifyPluginReplay({ plugin, config: s.config, seed, log }).ok).toBeTrue();
    expect(
      verifyPluginReplay({ plugin, config: s.config, seed, log: log.slice(1) }).ok,
    ).toBeFalse();
  }, 60000);
});
