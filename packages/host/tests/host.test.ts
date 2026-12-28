import { describe, expect, test } from "bun:test";
import { type MatchConfig, mkSeatId } from "@benchboss/core";
import { SERVER_CAPABILITIES } from "@benchboss/protocol";
import type { GamePlugin } from "@benchboss/referee";
import {
  type MatchArtifact,
  buildLocalServer,
  createMatchRunner,
  createRegistry,
  startLocalServer,
} from "../src/index";

const timing = {
  playerTotalMs: null,
  decisionLimitMs: 1000,
  phaseLimits: {},
  clockVisibility: "public" as const,
};
const resources = {
  actions: { amount: 10, reset: "phase" as const, visibility: "private" as const },
  retries: { amount: 2, reset: "match" as const, visibility: "private" as const },
};
function fixture() {
  let calls = 0;
  const plugin: GamePlugin<{ done: boolean }> = {
    id: "third-party",
    manifest: {
      protocolVersion: 1,
      id: "third-party",
      revision: "1.0.0",
      title: "Independent",
      description: "Custom game",
      rulesSource: "rules",
      seatCounts: [1],
      defaultSeats: 1,
      rulesSchema: { type: "object" },
      defaultRules: {},
      defaultTiming: timing,
      defaultResources: resources,
      defaultMetering: {
        action: { resource: "actions", cost: 1 },
        invalidAction: { resource: "retries", cost: 1 },
      },
      roundStructure: [],
      winConditions: [],
      safeDefaults: [],
      disclosure: "full-after-terminal",
    },
    publicView: (s) => ({
      version: 1,
      progress: {
        phase: s.done ? "over" : "choose",
        label: "Pick",
        current: s.done ? 1 : 0,
        total: 1,
      },
      blocks: [{ kind: "text", title: "Public", text: "No secrets" }],
      result: null,
    }),
    makeGame: () => ({
      id: "third-party",
      newMatch: () => ({ done: false }),
      observe: (s, seat) => ({
        matchId: "m",
        phase: s.done ? "over" : "choose",
        seat,
        publicState: {},
        privateState: { secret: "hidden" },
      }),
      legalActions: (s) =>
        s.done
          ? []
          : [
              {
                tool: "choose",
                phase: "choose",
                jsonSchema: { type: "object", properties: {}, additionalProperties: false },
              },
            ],
      submit: (s) => {
        calls++;
        return { accepted: true, reason: "ok", state: { ...s, done: true } };
      },
      step: (s) => s,
      isTerminal: (s) => s.done,
      score: () => ({ [mkSeatId(0)]: 1 }),
    }),
    phaseToTools: { choose: ["choose"], over: [] },
    currentPhase: (s) => (s.done ? "over" : "choose"),
    isReady: () => false,
    safeDefault: () => ({ tool: "choose", input: {} }),
    defaultSeats: 1,
  };
  const registry = createRegistry([plugin]);
  const config = registry.buildConfig("m", "third-party", [mkSeatId(0)]);
  return {
    plugin,
    registry,
    config,
    calls: () => calls,
    spec: {
      matchId: "m",
      gameId: "third-party",
      seed: "seed",
      config,
      assignments: [{ seat: mkSeatId(0), agentId: "a", principalId: "p" }],
    },
  };
}
describe("independent public host", () => {
  test("custom catalog requires exact identity and refuses missing or unknown revisions", () => {
    const f = fixture();
    const identity = f.config.identity;
    if (!identity) throw new Error("missing identity");
    expect(f.registry.resolve(f.config).id).toBe("third-party");
    expect(() =>
      f.registry.resolve({ ...f.config, identity: { ...identity, revision: "missing" } }),
    ).toThrow();
    expect(() =>
      f.registry.resolve({ ...f.config, identity: undefined } as unknown as MatchConfig),
    ).toThrow("unsupported match identity");
  });
  test("one implementation per game and independent resolved defaults", () => {
    const f = fixture();
    const revision = { ...f.plugin, manifest: { ...f.plugin.manifest, revision: "other" } };
    expect(() => createRegistry([f.plugin, revision])).toThrow("duplicate game id");
    const cfg = f.registry.buildConfig("x", "third-party", [mkSeatId(0)]);
    const allowance = cfg.resources.actions;
    if (!allowance) throw Error("missing resource");
    allowance.amount = 999;
    cfg.rules.changed = true;
    expect(
      f.registry.buildConfig("y", "third-party", [mkSeatId(0)]).resources.actions?.amount,
    ).toBe(10);
    expect(f.registry.list()[0]?.manifest.revision).toBe("1.0.0");
    expect(() => f.registry.buildConfig("x", "third-party", [])).toThrow("seats");
    expect(() =>
      f.registry.buildConfig("x", "third-party", ["invalid" as ReturnType<typeof mkSeatId>]),
    ).toThrow("seats");
    expect(() => createRegistry([{ ...f.plugin, defaultSeats: 2 }])).toThrow("defaults");
    expect(() =>
      f.registry.resolve({ ...f.config, rules: [] as unknown as Record<string, unknown> }),
    ).toThrow("rules");
  });
  test("concurrent equal requests execute once and replay after terminal, conflicts and stale decisions fail", async () => {
    const f = fixture();
    const saved: MatchArtifact[] = [];
    const runner = createMatchRunner({
      registry: f.registry,
      persist: async (a) => {
        saved.push(a);
      },
    });
    runner.start(f.spec);
    const next = runner.poll("p");
    if (next.kind !== "turn") throw new Error("expected turn");
    const decisionId = (next.observation as { decisionId: string }).decisionId;
    expect(
      (await runner.submit("p", "m", "choose", {}, { decisionId: "stale", requestId: "stale" }))
        .reason,
    ).toBe("stale_decision");
    const identity = { decisionId, requestId: "one" };
    const [a, b] = await Promise.all([
      runner.submit("p", "m", "choose", {}, identity),
      runner.submit("p", "m", "choose", {}, identity),
    ]);
    expect(a.ok).toBe(true);
    expect(b).toEqual(a);
    expect(f.calls()).toBe(1);
    expect(saved).toHaveLength(1);
    expect(await runner.submit("p", "m", "choose", {}, identity)).toEqual(a);
    expect((await runner.submit("p", "m", "choose", { different: true }, identity)).reason).toBe(
      "request_conflict",
    );
    expect(JSON.stringify(runner.view("m"))).not.toContain("hidden");
    expect(saved[0]?.record.presentation?.frames.length).toBeGreaterThan(0);
  });
  test("persistence retry cannot execute the accepted terminal action twice", async () => {
    const f = fixture();
    let attempts = 0;
    const runner = createMatchRunner({
      registry: f.registry,
      persist: async () => {
        if (++attempts === 1) throw new Error("offline");
      },
    });
    runner.start(f.spec);
    const next = runner.poll("p");
    if (next.kind !== "turn") throw new Error("turn");
    const identity = {
      decisionId: (next.observation as { decisionId: string }).decisionId,
      requestId: "x",
    };
    expect((await runner.submit("p", "m", "choose", {}, identity)).reason).toBe(
      "persistence_pending",
    );
    expect(runner.inspect()[0]?.finalization).toBe("persistence_failed");
    expect(runner.poll("p").kind).toBe("idle");
    await runner.reap();
    expect(runner.inspect()[0]?.finalization).toBe("complete");
    expect(attempts).toBe(2);
    expect(f.calls()).toBe(1);
  });
  test("completion callback failure is explicit and never repeats side effects", async () => {
    const f = fixture();
    let callbacks = 0;
    const runner = createMatchRunner({
      registry: f.registry,
      persist: async () => {},
      onComplete: async () => {
        callbacks++;
        throw new Error("rating failure");
      },
    });
    runner.start(f.spec);
    await runner.submit("p", "m", "choose", {});
    expect(runner.inspect()[0]?.finalization).toBe("completion_failed");
    await runner.reap();
    expect(callbacks).toBe(1);
    expect(runner.inspect()[0]?.finalization).toBe("completion_failed");
  });
  test("slow persistence in one match cannot block submissions in another", async () => {
    const f = fixture();
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let began = () => {};
    const entered = new Promise<void>((resolve) => {
      began = resolve;
    });
    const runner = createMatchRunner({
      registry: f.registry,
      persist: async (artifact) => {
        if (artifact.record.id === "m") {
          began();
          await held;
        }
      },
    });
    runner.start(f.spec);
    runner.start({
      ...f.spec,
      matchId: "b",
      config: { ...f.config, matchId: "b" },
      assignments: [{ seat: mkSeatId(0), agentId: "b", principalId: "pb" }],
    });
    const first = runner.submit("p", "m", "choose", {});
    await entered;
    try {
      const second = await Promise.race([
        runner.submit("pb", "b", "choose", {}),
        Bun.sleep(100).then(() => ({ ok: false, reason: "blocked" })),
      ]);
      expect(second.ok).toBe(true);
    } finally {
      release();
      await first;
    }
  });
  test("failed persistence retry cannot prevent another match deadline from advancing", async () => {
    const f = fixture();
    let now = 0;
    const runner = createMatchRunner({
      registry: f.registry,
      now: () => now,
      persist: async (artifact) => {
        if (artifact.record.id === "m") throw new Error("offline");
      },
    });
    runner.start(f.spec);
    await runner.submit("p", "m", "choose", {});
    runner.start({
      ...f.spec,
      matchId: "b",
      config: { ...f.config, matchId: "b" },
      assignments: [{ seat: mkSeatId(0), agentId: "b", principalId: "pb" }],
    });
    runner.poll("pb");
    now = 2000;
    await expect(runner.reap()).rejects.toThrow("offline");
    expect(runner.inspect().find((m) => m.matchId === "b")?.finalization).toBe("complete");
  });
  test("a full projector is recorded and served beside the public view; without one the public view stands in", async () => {
    const f = fixture();
    const secret = {
      ...f.plugin,
      fullView: (s: { done: boolean }) => ({
        ...f.plugin.publicView(s),
        blocks: [
          { kind: "text" as const, title: "Stable", text: "never changes" },
          { kind: "text" as const, title: "Secret", text: s.done ? "over" : "live" },
        ],
      }),
    };
    const gated = buildLocalServer({ registry: createRegistry([secret]) });
    gated.runner.start(f.spec);
    const liveFull = await gated.app.fetch(new Request("http://local/match/m/view/full"));
    expect(await liveFull.json()).toMatchObject({
      blocks: [{ title: "Stable" }, { title: "Secret", text: "live" }],
    });
    const livePublic = await gated.app.fetch(new Request("http://local/match/m/view"));
    expect(JSON.stringify(await livePublic.json())).not.toContain("Secret");
    await gated.runner.submit("p", "m", "choose", {});
    const full = await gated.app.fetch(new Request("http://local/replay/m/presentation/full"));
    expect(full.status).toBe(200);
    const fullBody = (await full.json()) as { frames: { view: { blocks: { title: string }[] } }[] };
    expect(fullBody.frames.length).toBeGreaterThan(1);
    expect(fullBody.frames[0]?.view.blocks.map((b) => b.title)).toEqual(["Stable", "Secret"]);
    for (const frame of fullBody.frames.slice(1))
      expect(frame.view.blocks.map((b) => b.title)).toEqual(["Secret"]);
    const pub = await gated.app.fetch(new Request("http://local/replay/m/presentation"));
    expect(JSON.stringify(await pub.json())).not.toContain("Secret");
    const doneFull = await gated.app.fetch(new Request("http://local/match/m/view/full"));
    expect(await doneFull.json()).toMatchObject({
      blocks: [
        { title: "Stable", text: "never changes" },
        { title: "Secret", text: "over" },
      ],
    });

    // Both requests must sample the same instant to compare the entire view, including clocks.
    const plain = buildLocalServer({ registry: f.registry, now: () => 1_000 });
    plain.runner.start(f.spec);
    const fallback = await plain.app.fetch(new Request("http://local/match/m/view/full"));
    expect(await fallback.json()).toEqual(
      await (await plain.app.fetch(new Request("http://local/match/m/view"))).json(),
    );
    await plain.runner.submit("p", "m", "choose", {});
    const missing = await plain.app.fetch(new Request("http://local/replay/m/presentation/full"));
    expect(missing.status).toBe(404);
    const rec = (await (await plain.app.fetch(new Request("http://local/match/m"))).json()) as {
      fullPresentation?: unknown;
    };
    expect(rec.fullPresentation).toBeUndefined();
  });
  test("local HTTP rejects nonobjects and serves completed artifacts and verification", async () => {
    const f = fixture();
    const { app, runner } = buildLocalServer({ registry: f.registry });
    runner.start(f.spec);
    for (const body of ["null", "[]", "1", "true"]) {
      const res = await app.fetch(
        new Request("http://local/lobby/enqueue", { method: "POST", body }),
      );
      expect(res.status).toBe(400);
    }
    await runner.submit("p", "m", "choose", {});
    const rec = await app.fetch(new Request("http://local/match/m"));
    expect(rec.status).toBe(200);
    const result = await app.fetch(new Request("http://local/replay/m/verify"));
    expect(await result.json()).toMatchObject({ ok: true });
  });
  test("local enqueue counts a variable-size queue down and the reaper drain locks it", async () => {
    const f = fixture();
    const variable = {
      ...f.plugin,
      manifest: { ...f.plugin.manifest, seatCounts: [1, 2, 3] },
    };
    let now = 1_000;
    const { app, runner, drain } = buildLocalServer({
      registry: createRegistry([variable]),
      lockWindowMs: 30_000,
      now: () => now,
    });
    const enqueue = async () =>
      (await (
        await app.fetch(
          new Request("http://local/lobby/enqueue", {
            method: "POST",
            body: JSON.stringify({ gameId: "third-party" }),
          }),
        )
      ).json()) as { queued: boolean; seatToken: string; locksAt: number | null };
    expect((await enqueue()).locksAt).toBe(31_000);
    expect(runner.inspect()).toHaveLength(0);
    now = 20_000;
    expect((await enqueue()).locksAt).toBe(31_000);
    expect(runner.inspect()).toHaveLength(0);
    now = 30_999;
    drain();
    expect(runner.inspect()).toHaveLength(0);
    now = 31_000;
    drain();
    const [match] = runner.inspect();
    expect(match?.gameId).toBe("third-party");
    expect(match?.seats).toHaveLength(2);
  });
  test("local lifecycle starts an independent listener and closes it", async () => {
    const f = fixture();
    f.spec.config.timing.decisionLimitMs = 1;
    const local = startLocalServer({ registry: f.registry, port: 0, reapIntervalMs: 10 });
    try {
      const res = await fetch(`http://127.0.0.1:${local.server.port}/capabilities`);
      expect(res.status).toBe(200);
      local.runner.start(f.spec);
      local.runner.poll("p");
      await Bun.sleep(35);
      expect(local.runner.inspect()[0]?.over).toBe(true);
    } finally {
      local.stop();
    }
  });
  test("local runtime accepts unfamiliar catalog and advertises protocol capabilities", async () => {
    const { registry } = fixture();
    const { app } = buildLocalServer({ registry });
    const caps = await app.fetch(new Request("http://local/capabilities"));
    expect(await caps.json()).toEqual(SERVER_CAPABILITIES);
    const games = await app.fetch(new Request("http://local/games"));
    expect(((await games.json()) as { title: string }[])[0]?.title).toBe("Independent");
    const denied = await app.fetch(
      new Request("http://local/match/next", { method: "POST", body: "{}" }),
    );
    expect(denied.status).toBe(401);
  });
});
