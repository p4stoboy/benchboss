import { describe, expect, it } from "bun:test";
import { z } from "zod";
import { ObservationEnvelope, SubmitResultEnvelope, toInputSchema } from "../src/index";

const observation = {
  protocolVersion: 1,
  matchId: "m1",
  phase: "discussion",
  phaseId: "m1:0",
  seat: "seat:0",
  publicState: {},
  privateState: {},
  legalTools: [],
  decisionId: "m1:seat:0:0",
  actionOffers: [],
  resources: { fuel: 0 },
  participation: { status: "waiting" },
  clock: {
    sampledAt: 1,
    remainingMs: null,
    running: false,
    deadline: null,
    phaseId: "m1:0",
    phaseDeadline: null,
  },
};

describe("protocol schemas", () => {
  it("accepts observations with explicit lifecycle and disabled clock constraints", () => {
    expect(ObservationEnvelope.safeParse(observation).success).toBe(true);
  });
  it("accepts generated action schemas before and after JSON transport", () => {
    const jsonSchema = toInputSchema(z.strictObject({ move: z.string() }));
    const offer = { tool: "move", description: "Play", phase: "discussion", jsonSchema };
    const view = { ...observation, legalTools: ["move"], actionOffers: [offer] };
    expect(ObservationEnvelope.parse(view)).toEqual(
      ObservationEnvelope.parse(JSON.parse(JSON.stringify(view))),
    );
    const hidden = Object.defineProperty({ ...jsonSchema }, "extra", { value: 1 });
    expect(
      ObservationEnvelope.safeParse({ ...view, actionOffers: [{ ...offer, jsonSchema: hidden }] })
        .success,
    ).toBe(false);
  });
  it("rejects legacy budgets, negative allowances and unknown nested lifecycle metadata", () => {
    for (const value of [
      { ...observation, budgets: {} },
      { ...observation, resources: { fuel: -1 } },
      { ...observation, resources: { constructor: 1 } },
      { ...observation, participation: { status: "waiting", hidden: true } },
      { ...observation, clock: { ...observation.clock, unknown: 1 } },
      { ...observation, clock: { ...observation.clock, phaseId: "other" } },
    ])
      expect(ObservationEnvelope.safeParse(value).success).toBe(false);
  });
  it("accepts versioned submit responses and rejects unversioned submit responses", () => {
    expect(
      SubmitResultEnvelope.safeParse({ protocolVersion: 1, ok: true, reason: "ok", observation })
        .success,
    ).toBe(true);
    expect(SubmitResultEnvelope.safeParse({ accepted: true, reason: "ok" }).success).toBe(false);
  });
});
