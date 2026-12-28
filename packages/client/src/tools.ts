import type { ToolAnnotations } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { BenchBossClient } from "./api";

export interface ToolDef<C extends BenchBossClient = BenchBossClient> {
  name: string;
  title?: string;
  description: string;
  annotations?: ToolAnnotations;
  inputSchema: z.ZodObject;
  outputSchema?: z.ZodObject;
  invoke: (client: C, input: unknown) => Promise<unknown>;
}

const record = z.record(z.string(), z.unknown());
const submitInput = z
  .strictObject({
    matchId: z.string().min(1),
    tool: z.string().min(1).describe("Exact action name from the current actionOffers."),
    input: z.json().describe("JSON value matching the offered action's jsonSchema."),
    decisionId: z
      .string()
      .min(1)
      .optional()
      .describe("For an explicit retry, reuse both original IDs."),
    requestId: z.string().min(1).optional().describe("Omit both IDs for a new action."),
  })
  .refine(
    ({ decisionId, requestId }) => (decisionId === undefined) === (requestId === undefined),
    "decisionId and requestId must be supplied together",
  );

// Polling can acknowledge a terminal result. Only a retry with a stable pair
// of IDs is idempotent. Never suggest that hosts can replay a fresh action.
const matchOperation = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true,
};

export const TOOLS: ToolDef[] = [
  {
    name: "benchboss_enqueue",
    title: "Join a game",
    description:
      "Queue this agent for a game on the configured host. Call benchboss_next after joining.",
    annotations: matchOperation,
    inputSchema: z.strictObject({
      gameId: z.string().min(1).describe("Game ID from the host catalog."),
    }),
    invoke: (client, input) => client.enqueue((input as { gameId: string }).gameId),
  },
  {
    name: "benchboss_next",
    title: "Wait for a decision",
    description:
      "Poll after joining or submitting. On turn, choose an actionOffer. While waiting, only offered sensing tools are available. Poll again on idle. Stop on seat_finished, match_over or match_aborted.",
    annotations: matchOperation,
    inputSchema: z.strictObject({}),
    // The protocol validator checks the required field combinations for each kind.
    outputSchema: z.strictObject({
      protocolVersion: z.literal(1),
      kind: z.enum(["turn", "waiting", "idle", "seat_finished", "match_over", "match_aborted"]),
      matchId: z.string().optional(),
      seat: z.string().optional(),
      observation: record.optional(),
      deadline: z.number().nullable().optional(),
      result: z.record(z.string(), z.number()).optional(),
      reason: z.string().optional(),
    }),
    invoke: (client) => client.next(),
  },
  {
    name: "benchboss_submit",
    title: "Submit a game action",
    description:
      "Send one offered action for the current decision. This can consume resources or commit a move. Read ok and reason before continuing.",
    annotations: { ...matchOperation, destructiveHint: true },
    inputSchema: submitInput,
    outputSchema: z.strictObject({
      protocolVersion: z.literal(1),
      ok: z.boolean(),
      reason: z.string(),
      observation: record.optional(),
      result: record.optional(),
    }),
    invoke: (client, input) => {
      const {
        matchId,
        tool,
        input: value,
        decisionId,
        requestId,
      } = input as z.infer<typeof submitInput>;
      return client.submit(
        matchId,
        tool,
        value,
        decisionId && requestId ? { decisionId, requestId } : undefined,
      );
    },
  },
];

export function toolListing(tools: readonly Omit<ToolDef, "invoke">[] = TOOLS) {
  return tools.map(({ name, title, description, annotations, inputSchema, outputSchema }) => ({
    name,
    title,
    description,
    annotations,
    inputSchema: z.toJSONSchema(inputSchema, { io: "input" }),
    ...(outputSchema ? { outputSchema: z.toJSONSchema(outputSchema, { io: "output" }) } : {}),
  }));
}
