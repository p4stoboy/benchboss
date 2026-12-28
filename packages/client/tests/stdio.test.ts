import { expect, test } from "bun:test";
import { resolve } from "node:path";
import { Client, type ClientOptions, ProtocolErrorCode } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { version } from "../package.json";
import { toolListing } from "../src/metadata";
import { capabilities, submitted, turn } from "./fixtures/envelopes";

for (const era of ["modern", "legacy"] as const) {
  test(`${era} stdio discovers the documented tools and submits only validated actions`, async () => {
    const requests: string[] = [];
    const moves: unknown[] = [];
    const host = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const path = URL.parse(request.url)?.pathname;
        if (!path) return Response.json({}, { status: 400 });
        requests.push(path);
        if (path === "/capabilities") return Response.json(capabilities);
        if (path === "/match/next") return Response.json(turn("d1"));
        if (path === "/match/submit") {
          moves.push(await request.json());
          return Response.json(submitted());
        }
        return Response.json({ error: "unavailable" }, { status: 503 });
      },
    });
    const options: ClientOptions = {
      versionNegotiation: { mode: era === "legacy" ? "legacy" : { pin: "2026-07-28" } },
    };
    const client: Client = Reflect.construct(Client, [
      { name: "test-agent", version: "1.0.0" },
      options,
    ]);
    const transport: StdioClientTransport = Reflect.construct(StdioClientTransport, [
      {
        command: "node",
        args: [resolve(import.meta.dir, "../dist/main.js")],
        env: { BENCHBOSS_URL: host.url.origin },
      },
    ]);
    try {
      await client.connect(transport);
      expect(client.getProtocolEra()).toBe(era);
      expect(client.getServerVersion()).toMatchObject({
        name: "benchboss",
        version,
        title: "BenchBoss",
      });
      expect(client.getInstructions()).toContain("benchboss_next");
      const { tools } = await client.listTools();
      expect<unknown>(tools).toEqual(toolListing());
      expect(tools.every((tool) => tool.inputSchema.additionalProperties === false)).toBe(true);
      expect(tools.find((tool) => tool.name === "benchboss_submit")?.annotations).toMatchObject({
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: false,
        openWorldHint: true,
      });
      await expect(client.callTool({ name: "unknown", arguments: {} })).rejects.toMatchObject({
        code: ProtocolErrorCode.InvalidParams,
      });
      const move = { matchId: "m", tool: "move", input: { to: [2, 4] } };
      for (const args of [
        { ...move, aliasId: "not-on-this-host" },
        { ...move, requestId: "incomplete" },
        { matchId: "m", tool: "move" },
      ]) {
        const invalid = await client.callTool({ name: "benchboss_submit", arguments: args });
        expect(invalid.isError).toBe(true);
        expect(invalid.structuredContent).toBeUndefined();
      }
      expect(requests).toEqual([]);
      const failed = await client.callTool({
        name: "benchboss_enqueue",
        arguments: { gameId: "down" },
      });
      expect(failed.isError).toBe(true);
      expect(failed.structuredContent).toBeUndefined();
      const decision = await client.callTool({ name: "benchboss_next" });
      expect(decision.structuredContent).toEqual(turn("d1"));
      expect(decision.content).toEqual([{ type: "text", text: JSON.stringify(turn("d1")) }]);
      const receipt = await client.callTool({ name: "benchboss_submit", arguments: move });
      expect(receipt.structuredContent).toEqual(submitted());
      expect(receipt.content).toEqual([{ type: "text", text: JSON.stringify(submitted()) }]);
      expect(moves).toEqual([{ ...move, decisionId: "d1", requestId: expect.any(String) }]);
    } finally {
      await client.close();
      host.stop(true);
    }
  }, 20_000);
}
