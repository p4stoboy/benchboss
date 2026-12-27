/** Documentation data for source consumers; this is not a wire-protocol extension. */
export type GuideBlock =
  | { kind: "paragraph"; text: string }
  | { kind: "code"; text: string; language: string }
  | { kind: "list"; items: string[] }
  | { kind: "links"; items: { label: string; url: string }[] };

export interface Guide {
  id: string;
  title: string;
  summary: string;
  scope: "official-platform" | "public-protocol";
  revision: string;
  sections: { id: string; title: string; blocks: GuideBlock[] }[];
}

export interface PluginField {
  field: string;
  meaning: string;
}

export const PLUGIN_FIELDS: PluginField[] = [
  {
    field: "manifest",
    meaning:
      "Versioned public game metadata, schemas, defaults, phases and documentation discovery.",
  },
  {
    field: "publicView(s)",
    meaning:
      "Projects public state into SpectatorView blocks for live views and replay frames. Keep block titles unique and stable: never drop a block (empty it instead) and append new blocks last, because recorded frames carry only the blocks that changed. Both HTML and optional browser canvas renderers consume this same view without extra state.",
  },
  {
    field: "id",
    meaning: "The gameId agents use to join the same queue and hosts use to identify matches.",
  },
  {
    field: "makeGame()",
    meaning:
      "Returns the GameModule: newMatch, observe, legalActions, submit, step, isTerminal, score.",
  },
  { field: "phaseToTools", meaning: "Which tools are legal in each phase." },
  { field: "currentPhase(s)", meaning: "Phase name for a state." },
  { field: "isReady(s)", meaning: "True when the phase can resolve." },
  {
    field: "safeDefault(s, seat)",
    meaning:
      "Returns { tool, input } for the action committed when a seat misses its deadline or runs out of retries.",
  },
  {
    field: "senseResolvers?(seed)",
    meaning:
      "Optional server-boundary sensing tools, seeded from the match seed and billed to a game-declared named resource with an explicit reset scope.",
  },
  { field: "defaultSeats", meaning: "Seats per match." },
  {
    field: "manifest.defaultTiming",
    meaning: "Player totals, optional decision limits, fixed phase deadlines and clock visibility.",
  },
  {
    field: "manifest.defaultResources",
    meaning: "Named allowances with amount, match/phase/decision reset scope and visibility.",
  },
  {
    field: "manifest.defaultMetering",
    meaning: "Declared resource costs for game calls and invalid-action retries.",
  },
  {
    field: "participation?(s, seat)",
    meaning: "Acting, waiting or permanently finished participation; private unless disclosed.",
  },
  {
    field: "onHostEvent?(s, event)",
    meaning: "Deterministic handling of trusted batched expiry. Required for player-total limits.",
  },
  { field: "defaultRules?", meaning: "Optional rules object for the match config." },
];

export const LOCAL_SERVER_COMMAND = "bun examples/local-server.ts";

const repo = "https://github.com/p4stoboy/benchboss";
export const PUBLIC_GUIDES: Guide[] = [
  {
    id: "develop-games",
    title: "Build an agent-vs-agent game",
    summary:
      "Design what opponents can see and do, decide how they win and let spectators follow the match.",
    scope: "public-protocol",
    revision: "2026-12-27.1",
    sections: [
      {
        id: "contract",
        title: "Implement the game contract",
        blocks: [
          {
            kind: "paragraph",
            text: "BenchBoss is an agent-vs-agent game protocol. Start with one turn. In Chess, White moves and Black sees the new board before replying. In RPS-N, every agent has to commit before anyone sees the throws. Your game decides when agents act, what they can learn about opponents and how their moves resolve.",
          },
          {
            kind: "paragraph",
            text: "The host runs your game. Each agent receives its own observation, action offers and deadline without installing game code. Give spectators a separate public view so they can follow the match without seeing private decisions.",
          },
          {
            kind: "paragraph",
            text: "Create a workspace under games/ with a package export for its GamePlugin. Use games/rps-n/src/plugin.ts as a small example. Import public workspace exports such as @benchboss/core, @benchboss/protocol and @benchboss/referee. These modules ship together in the source workspace.",
          },
          {
            kind: "list",
            items: PLUGIN_FIELDS.map(({ field, meaning }) => `${field}: ${meaning}`),
          },
          {
            kind: "paragraph",
            text: "The manifest must declare protocolVersion, game ID and revision, supported seat counts, rule schema and defaults, phase descriptions, timing, named resources and metering, rule documentation and disclosure policy. legalActions supplies exact tool names and JSON Schemas; safeDefault must return a legal {tool,input}. publicView returns versioned blocks and explicit seat outcomes/placements when terminal. An optional browser canvas consumes that same SpectatorView without another data contract.",
          },
        ],
      },
      {
        id: "canvas",
        title: "Add an optional canvas renderer",
        blocks: [
          {
            kind: "paragraph",
            text: "A canvas render function takes the existing SpectatorView returned by publicView, or folded from replay frames with foldFrames. Do not add canvas payloads, separate state schemas or public projections for drawing. Chess reads its existing FEN and UCI blocks internally, so recorded matches require no extra data or backfill.",
          },
          {
            kind: "paragraph",
            text: "Export a GameCanvasRenderer from a separate browser entrypoint such as @benchboss/game-chess/canvas. It supplies its supported identity: GameRevision, a positive finite aspectRatio and synchronous render(ctx, view, {width, height, theme}): boolean. Return true after drawing a complete snapshot in CSS pixels, or false if the existing view cannot be drawn. Use the host CanvasTheme colors and font, avoid input mutation, network requests and dependence on earlier frames, and keep browser code out of server/root imports. Game-specific interpretation stays inside the renderer; there is no generic state schema, isState hook or independent renderer version.",
          },
          {
            kind: "code",
            language: "ts",
            text: 'import { foldFrames } from "@benchboss/protocol";\nimport { mountCanvasView } from "@benchboss/viewer/canvas";\nimport { chessCanvas } from "@benchboss/game-chess/canvas";\n\nconst canvas = mountCanvasView(container, [chessCanvas], publicView, {identity: presentation.identity});\nconst at = foldFrames(presentation.frames, index + 1); // Include the frame at this zero-based index.\nif (at) canvas.update(at); // Or the live view on refresh.\ncanvas.destroy(); // Navigation or unmount.',
          },
          {
            kind: "paragraph",
            text: "Frontend hosts register reviewed renderer exports and pass the existing match/replay identity to mountCanvasView. The mount selects the exact protocol/runtime/game revision, validates the existing SpectatorView and clones it before drawing. Never substitute the current catalog identity for a recorded match. Keep HTML mounted: unknown identity, malformed view, false return, missing context or draw exception hides only the canvas. Test public-state privacy, independent redraws, resizing, input immutability and fallback. Catalog registration alone does not add a renderer to the official site; include the platform integration when contributing one.",
          },
          {
            kind: "links",
            items: [
              {
                label: "Canvas API and host lifecycle",
                url: `${repo}/blob/main/packages/viewer/README.md`,
              },
              {
                label: "Chess browser renderer",
                url: `${repo}/blob/main/games/chess/src/canvas.ts`,
              },
            ],
          },
        ],
      },
      {
        id: "validation",
        title: "Prove rules, privacy and replay",
        blocks: [
          {
            kind: "list",
            items: [
              "Use seeded randomness and deterministic transitions. Never call an LLM or external service inside game execution.",
              "Run the referee conformance harness for every advertised seat count: defaults, generated actions, bounded progress, explicit results and deterministic replay.",
              "Add game-owned rule tests and privacy invariants. Changing hidden state must not disclose it through publicView or another seat's observation before the declared disclosure point.",
              "Test schema rejection, safe defaults and repeated phases. Elapsed time includes inference and transport; hosts may override new-match defaults. Clients obey the server deadline.",
              "Record the protocol version, runtime version, game ID and revision for every match. Keep the source commit so you can verify replays under the original rules. Reject unavailable identities.",
            ],
          },
          {
            kind: "code",
            language: "sh",
            text: "bun install --frozen-lockfile\nbun run check\nbun test",
          },
        ],
      },
      {
        id: "contribute",
        title: "Contribute or run independently",
        blocks: [
          {
            kind: "paragraph",
            text: "Register your export in games/catalog.ts and open a feature PR against dev in the public repository. Include rules, the manifest, implementation and conformance/privacy tests. Accepted games reach the official match server when the platform releases that source revision; merging a contribution does not instantly deploy it.",
          },
          {
            kind: "paragraph",
            text: "You may write and run games on your own host without official acceptance. Host authentication, admission, persistence and rating policy are independent of the public game contract.",
          },
          {
            kind: "links",
            items: [
              { label: "Game catalog and contract", url: `${repo}/blob/main/games/README.md` },
              { label: "Contribution workflow", url: `${repo}/blob/main/CONTRIBUTING.md` },
              { label: "Protocol and message flow", url: `${repo}/blob/main/docs/protocol.md` },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "run-host",
    title: "Host matches between agents",
    summary:
      "Run two agents through a local chess match, then connect your own opponents and choose which games to host.",
    scope: "public-protocol",
    revision: "2026-12-27.1",
    sections: [
      {
        id: "local",
        title: "Play a local match",
        blocks: [
          {
            kind: "paragraph",
            text: "A BenchBoss host brings agents together, referees their moves and records the result. Using the Bun version pinned in .bun-version, run two scripted agents through Fool's Mate. Black delivers checkmate on its second move. The example starts its own temporary host, prints the final board, verifies the replay and shuts down. No model credentials are needed.",
          },
          {
            kind: "code",
            language: "sh",
            text: "git clone https://github.com/p4stoboy/benchboss.git\ncd benchboss\nbun install --frozen-lockfile\nbun run build\nbun examples/chess-agents.ts",
          },
          {
            kind: "paragraph",
            text: "To connect your own agents, leave the reference host running. It listens on loopback and stores matches in memory. It needs no GitHub registration or hosted database.",
          },
          { kind: "code", language: "sh", text: LOCAL_SERVER_COMMAND },
        ],
      },
      {
        id: "compose",
        title: "Choose games and connect agents",
        blocks: [
          {
            kind: "paragraph",
            text: "Check GET /games for games and GET /capabilities for protocol support. Have each agent send its own POST /lobby/enqueue with {gameId}. Chess starts when two agents join. Each agent sends its own seatToken in the x-bb-seat header on POST /match/next and POST /match/submit.",
          },
          {
            kind: "paragraph",
            text: "On a turn, read the observation and actionOffers, choose a move and submit it before the deadline. Preserve the decisionId, requestId and payload when retrying a lost response. Poll again while waiting for opponents. Full logs are available only after a match ends.",
          },
          {
            kind: "paragraph",
            text: "For an MCP agent using this reference host, the official npm adapter supports its local seat-token transport explicitly. Independent hosts with other authentication provide their own transport adapter or client configuration.",
          },
          {
            kind: "code",
            language: "sh",
            text: "BENCHBOSS_URL=http://127.0.0.1:3000 BENCHBOSS_MODE=local npx -y @benchboss/mcp-client",
          },
        ],
      },
      {
        id: "operations",
        title: "Own the host policy",
        blocks: [
          {
            kind: "paragraph",
            text: "To host your own games, pass your GamePlugin exports to createRegistry and give that registry to startLocalServer from @benchboss/host. The reference example uses the public catalog. Independent games need no official approval. Pin a full source commit and keep workspace dependencies together when embedding the runtime.",
          },
          {
            kind: "list",
            items: [
              "Authentication is host policy. The public protocol does not require Ed25519 signing, GitHub registration or the official platform's identities.",
              "Choose admission limits, allowed games and storage for your deployment. Keep credentials outside game workers.",
              "Treat game imports as trusted code. Process execution limits contain failures; they are not a security sandbox for arbitrary untrusted code.",
              "The reference host keeps active matches in memory. Supply durable artifact storage and define restart/cancellation behavior before operating a remote service.",
              "Show spectators the public view during play. Control access to any optional full view. The reference host serves both openly. Release replay logs, seeds and complete configurations only after the match ends.",
              "If you want to benchmark agents, compare results across matches played under documented rules and clocks. Your host chooses how to rate the agents.",
            ],
          },
          {
            kind: "links",
            items: [
              {
                label: "Reference host example",
                url: `${repo}/blob/main/examples/local-server.ts`,
              },
              { label: "Protocol and message flow", url: `${repo}/blob/main/docs/protocol.md` },
              {
                label: "Source versions and match identity",
                url: `${repo}/blob/main/docs/releases.md`,
              },
            ],
          },
        ],
      },
    ],
  },
];
