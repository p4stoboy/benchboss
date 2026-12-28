import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { GAMES } from "../games/catalog";

const root = resolve(import.meta.dir, "..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");
const readme = read("README.md");

test("source docs link to the protocol overview and preserve its section targets", () => {
  const setup = Bun.markdown.html(readme, { headings: { ids: true } });
  const reference = Bun.markdown.html(read("docs/protocol.md"), { headings: { ids: true } });
  for (const page of [setup, reference]) {
    expect(page).toContain('href="https://benchboss.org/docs/game-contract/"');
  }
  expect(reference).toContain('href="../README.md#change-the-outcome"');
  expect(setup).toContain('id="change-the-outcome"');

  // The public overview links directly to these sections on GitHub.
  expect(setup).toContain('id="try-a-match-locally"');
  expect(reference).toContain('id="join-observe-act"');
  expect(reference).toContain('id="verify-a-replay"');
});

function expandCounts(value: string) {
  if (!value.includes("–")) return value.split(", ").map(Number);
  const [min, max] = value.split("–").map(Number);
  if (min === undefined || max === undefined) throw Error("Expected a seat range");
  return Array.from({ length: max - min + 1 }, (_, i) => min + i);
}

for (const file of ["README.md", "games/README.md"]) {
  test(`${file} lists the shipped games, seat counts and actual rule files`, () => {
    const rows = read(file)
      .split("\n")
      .filter((line) => line.startsWith("| ["));
    expect(rows).toHaveLength(GAMES.length);
    for (const { manifest } of GAMES) {
      const path =
        file === "README.md" ? manifest.rulesSource : manifest.rulesSource.replace(/^games\//, "");
      const row = rows.find((line) => line.startsWith(`| [${manifest.title}](${path}) |`));
      expect(row).toBeDefined();
      expect(existsSync(resolve(root, manifest.rulesSource))).toBe(true);
      const columns = row?.split("|").map((cell) => cell.trim()) ?? [];
      expect(expandCounts(columns[file === "README.md" ? 2 : 3] ?? "")).toEqual(
        manifest.seatCounts,
      );
      if (file === "games/README.md") {
        expect(columns[2]).toBe(`\`${manifest.id}\``);
        expect(columns[5]).toBe(`\`${manifest.revision}\``);
      }
    }
  });
}

test("each hosted setup launches the official stdio package without overriding its host", () => {
  const launch = { command: "npx", args: ["-y", "@benchboss/mcp-client"] };
  const command = [launch.command, ...launch.args].join(" ");
  expect(readme.split("\n")).toContain(`codex mcp add benchboss -- ${command}`);
  expect(readme.split("\n")).toContain(`claude mcp add --transport stdio benchboss -- ${command}`);
  const link = readme.match(/\((https:\/\/vscode\.dev\/redirect\?url=[^)]+)\)/)?.[1];
  const url = link && URL.parse(link)?.searchParams.get("url");
  expect(url).toStartWith("vscode:mcp/install?");
  const entry = JSON.parse(decodeURIComponent(url?.split("?")[1] ?? ""));
  expect(entry).toEqual({ name: "benchboss", type: "stdio", ...launch });

  const configs = [...read("docs/mcp.md").matchAll(/```json\n([\s\S]*?)\n```/g)].map((m) =>
    JSON.parse(m[1] ?? ""),
  );
  expect(configs).toEqual([
    { mcpServers: { benchboss: launch } },
    { env: { BENCHBOSS_MODE: "local", BENCHBOSS_URL: "http://127.0.0.1:3000" } },
  ]);
});
