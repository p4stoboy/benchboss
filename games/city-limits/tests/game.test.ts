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
import { simulate } from "../sim/run";
import { strategies, strategy } from "../sim/strategies";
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
const tool = "match.plan";
const mayor = mkSeatId(0);
const other = mkSeatId(1);
const plan = {
  kind: "plan",
  budgets: "auto",
  orders: [{ id: "clinic", ward: "Works" }],
  message: "private until settled",
} as const;
describe("City Limits v1", () => {
  it("keeps an uncommitted rival's observations identical across different sealed plans", () => {
    const initial = session();
    const submit = (input: unknown) =>
      step(initial, { kind: "callTool", tool, seat: mayor, input }).session;
    const a = submit(plan);
    const b = submit({ kind: "caretaker" });
    expect(observe(a, other)).toEqual(observe(b, other));
    expect(plugin.publicView(a.state)).toEqual(plugin.publicView(b.state));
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
  it("charges semantic retries, defaults on exhaustion and times out the other seat exactly once", () => {
    let s = step(session(), { kind: "advanceTime", at: 0 }).session;
    const input = { ...plan, orders: [{ id: "study", topic: "Applied science" }] };
    const first = step(s, { kind: "callTool", seat: mayor, tool, input });
    expect(first.output.ok).toBeFalse();
    expect(first.session.state.pending[0]).toBeNull();
    s = step(first.session, { kind: "callTool", seat: mayor, tool, input }).session;
    expect(s.state.pending[0]).toEqual({ kind: "caretaker" });
    s = step(s, { kind: "advanceTime", at: 60000 }).session;
    expect(s.state.world.year).toBe(5);
    expect(s.state.world.cities.every((c) => !c.topics.length)).toBeTrue();
    expect(step(s, { kind: "callTool", seat: mayor, tool, input: plan }).output.ok).toBeTrue();
  });
  it("rejects invalid lobby sizes, alternate revisions and injected rule overrides", () => {
    const cfg = gameConfig(plugin.manifest, "illegal", [mayor, other]);
    for (const c of [
      { ...cfg, seats: [mayor] },
      { ...cfg, identity: { ...cfg.identity, revision: "other" } },
      { ...cfg, identity: { ...cfg.identity, revision: "1.0.0" } },
      { ...cfg, rules: { years: 5 } },
    ])
      expect(() => plugin.makeGame().newMatch(c, "seed")).toThrow();
  });
  it("replays an eight-seat century and agrees with the in-memory simulator despite reverse commitment order", () => {
    const seed = "parity";
    let s = step(session(8, seed), { kind: "advanceTime", at: 0 }).session;
    for (let turn = 0; turn < 20; turn++) {
      const w = s.state.world;
      for (const c of w.cities.slice().reverse()) {
        const input = strategy(w, c, required(strategies[c.id]));
        const r = step(s, { kind: "callTool", tool, input, seat: c.seat });
        expect(r.output.ok).toBeTrue();
        s = r.session;
      }
      expect(s.state.world.year).toBe((turn + 1) * 5);
    }
    const log = sessionLog(s);
    const summary = simulate({ seed, lineup: [...strategies] });
    const result = plugin.publicView(s.state).result;
    for (const c of summary) {
      expect(plugin.makeGame().score(s.state)[mkSeatId(c.city)]).toBe(c.score);
      expect(result?.seats[c.city]?.placement).toBe(c.rank);
      expect(s.state.census[c.city]?.people).toBe(c.snapshots.at(-1)?.[1]);
    }
    expect(plugin.makeGame().legalActions(s.state, mayor)).toEqual([]);
    expect(publicFrames(s).length).toBeGreaterThan(20);
    expect(verifyPluginReplay({ plugin, config: s.config, seed, log }).ok).toBeTrue();
    expect(
      verifyPluginReplay({ plugin, config: s.config, seed, log: log.slice(1) }).ok,
    ).toBeFalse();
  }, 60000);
});
