import { beforeAll, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { startExampleServer } from "../examples/local-server";

const root = resolve(import.meta.dir, "..");

beforeAll(() => {
  // The example imports the built client, including when this test runs on its own.
  if (!existsSync(resolve(root, "packages/client/dist/index.js"))) {
    execFileSync(process.execPath, ["run", "build"], { cwd: root, timeout: 90_000 });
  }
}, 120_000);

test("the two scripted RPS-N agents finish a match and verify its replay", () => {
  const output = execFileSync(process.execPath, ["examples/rps-agents.ts"], {
    cwd: root,
    encoding: "utf8",
    timeout: 15_000,
  });

  expect(output).toContain("chose rock");
  expect(output).toContain("chose paper");
  expect(output).toContain("seat:1 wins");
  expect(output).toContain("Replay verification: passed");
}, 20_000);

test("the adaptive agent turns its initial loss into a verified win", () => {
  const output = execFileSync(process.execPath, ["examples/rps-agents.ts", "--adapt"], {
    cwd: root,
    encoding: "utf8",
    timeout: 15_000,
  });
  expect(output.match(/seat:0 chose \w+/g)).toEqual([
    "seat:0 chose rock",
    "seat:0 chose scissors",
    "seat:0 chose scissors",
  ]);
  expect(output).toContain("seat:0 wins");
  expect(output).toContain("Replay verification: passed");
}, 20_000);

test("the standalone example host still waits for more RPS-N players", async () => {
  const host = startExampleServer(0);
  try {
    const join = async () => {
      const response = await fetch(`${host.server.url.origin}/lobby/enqueue`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gameId: "rps-n" }),
      });
      expect(response.ok).toBe(true);
    };
    await join();
    await join();

    expect(host.lobby.size()).toBe(2);
    expect(host.lobby.locksAt("rps-n")).toBeNumber();
  } finally {
    host.stop();
  }
});
