import type { SpectatorBlock, SpectatorView } from "@benchboss/protocol";
import type { GamePlugin } from "@benchboss/referee";
import { silence } from "./council";
import { type CityState, makeAgentMayor, manifest, overview, phase, ready } from "./game";
import { offersFor } from "./interests";
import { contractText, mapTables, regionTables } from "./map-history";
import { CREDIT, WARDS, marketRent, required } from "./model";
import { outcomes } from "./population";

const display = (x: number) => Number(x.toFixed(2));
export function publicView(s: CityState): SpectatorView {
  return project(s, "public");
}

function project(s: CityState, mode: "public" | "full"): SpectatorView {
  const { cities, year, pool } = s.world;
  const { council } = s;
  const top = Math.max(...cities.map((c) => c.score));
  const leaders = cities.filter((c) => c.score === top);
  const end = phase(s) === "terminal";
  return {
    version: 1,
    progress: {
      phase: phase(s),
      label: `Year ${year} of 100 · ${pool} people outside`,
      current: year,
      total: 100,
    },
    blocks: [
      {
        kind: "participants",
        title: "Mayors",
        seats: cities.map((c) => ({
          seat: c.seat,
          status: end ? "finished" : s.pending[c.id] ? "committed" : "deciding",
        })),
      },
      {
        kind: "table",
        title: "Cities",
        columns: ["Seat", "Score", "Contract", "Public message"],
        rows: cities.map((city) => {
          const { seat, score, contract, message } = overview(city);
          return [seat, score, contractText(contract), message || "—"];
        }),
      },
      {
        kind: "table",
        title: "Company offers",
        columns: ["Offer ID", "Company", "Years", "Research required", "Terms"],
        rows: offersFor(s.world).map((o) => [
          o.id,
          o.name,
          `${o.start}–${o.end}`,
          o.requires ?? "None",
          o.terms,
        ]),
      },
      {
        kind: "table",
        title: "Council statements",
        columns: ["Year", "Seat", "Statement"],
        rows: council?.statements.map(({ from, text }) => [council.year, from, text || "—"]) ?? [],
      },
      ...regionTables(s.world, year === 0 && s.phase === "council"),
      // The same titles must stay in the same order for every delta in a stream.
      ...(mode === "full"
        ? [
            ...mapTables(s.maps),
            {
              kind: "table" as const,
              title: "Settlement news",
              columns: ["Year", "Seat", "Statement", "Announcement", "Contract"],
              rows: s.maps.flatMap((page) => page.news),
            },
          ]
        : []),
      ...(end || (mode === "full" && year > 0) ? settlementTables(s) : []),
      ...(mode === "public" && end ? mapTables(s.maps) : []),
    ],
    result: !end
      ? null
      : {
          cause: { kind: "rounds_complete" },
          summary: leaders.length === 1 ? `${required(leaders[0]).seat} wins` : "Tie for best city",
          seats: cities.map((c) => ({
            seat: c.seat,
            placement: 1 + cities.filter((b) => b.score > c.score).length,
            outcome: c.score === top ? (leaders.length > 1 ? "draw" : "win") : "loss",
            metrics: [
              { label: "Year 100 score", value: c.score },
              {
                label: "Average happiness (%)",
                value: display(required(c.averageHappiness ?? undefined)),
              },
              { label: "Residents", value: required(s.census[c.id]).people },
            ],
          })),
        },
  };
}

// Only settled years have measured happiness and annual accounts.
function settlementTables(s: CityState): SpectatorBlock[] {
  const { cities } = s.world;
  return [
    {
      kind: "table",
      title: "City accounts",
      columns: [
        "Seat",
        "Score",
        "Population",
        "Happiness (%)",
        "Jobs",
        "Credits",
        "Arrears",
        "Research",
      ],
      rows: cities.map((c) => [
        c.seat,
        c.score,
        required(s.census[c.id]).people,
        display(required(c.averageHappiness ?? undefined)),
        c.ledger.jobs,
        display(c.cash / CREDIT),
        display(c.arrears / CREDIT),
        c.topics.join(", ") || "—",
      ]),
    },
    {
      kind: "table",
      title: "Annual outcomes (%)",
      columns: ["Seat", ...outcomes],
      rows: cities.map((c) => [c.seat, ...c.ratings.map((x) => x / 100)]),
    },
    {
      kind: "table",
      title: "Annual civic services",
      columns: [
        "Year",
        "Seat",
        "Patrol coverage",
        "Fire coverage",
        "Crimes",
        "Solved",
        "Open",
        "Fires",
        "Contained",
        "Lost demand (cents)",
      ],
      rows: s.receipts.map(({ year, city, ledger: { civic } }) => [
        year,
        required(cities[city]).seat,
        civic.patrolCovered,
        civic.fireCovered,
        civic.crimes,
        civic.solved,
        civic.unsolved,
        civic.fires,
        civic.contained,
        civic.losses,
      ]),
    },
    {
      kind: "table",
      title: "Annual accounts",
      columns: [
        "Year",
        "Seat",
        "People",
        "Births",
        "Deaths",
        "Net moves",
        "Outside net",
        "Jobs",
        "Commuters",
        "Power",
        "Demand",
        "Revenue",
        "Bills",
        "Cash",
        "Happiness (%)",
        "Score",
      ],
      rows: s.receipts.map((r) => {
        const l = r.ledger;
        return [
          r.year,
          required(cities[r.city]).seat,
          r.people,
          l.births,
          l.deaths,
          l.incoming - l.outgoing,
          l.arrivals - l.departures,
          l.jobs,
          l.commuters,
          l.power,
          l.demand,
          display(l.recurring / CREDIT),
          display(l.obligations / CREDIT),
          display(r.cash / CREDIT),
          display(r.averageHappiness),
          r.score,
        ];
      }),
    },
    {
      kind: "table",
      title: "Ward coverage",
      columns: [
        "Seat",
        "Ward",
        "Homes",
        "Rent (cents)",
        "Utilities %",
        "Health %",
        "Air load",
        "Noise",
        "Free sites",
      ],
      rows: cities.flatMap((c) =>
        c.wards.map((w) => [
          c.seat,
          required(WARDS[w.id]),
          w.market + w.supported,
          marketRent(c, w),
          w.utilityPct < 0 ? "—" : w.utilityPct,
          w.healthPct < 0 ? "—" : w.healthPct,
          w.air,
          w.noise,
          w.sites,
        ]),
      ),
    },
    {
      kind: "table",
      title: "Last settled plan",
      columns: ["Seat", "Orders", "Contract", "Public message"],
      rows: cities.map((c) => [
        c.seat,
        c.orders
          .map((o) =>
            Object.values(o)
              .map((v) => (typeof v === "object" ? JSON.stringify(v) : v))
              .join(" "),
          )
          .join(", ") || "—",
        c.contract ? `${c.contract.name} (${c.contract.start}–${c.contract.end})` : "—",
        c.message || "—",
      ]),
    },
  ];
}

export const plugin = {
  id: manifest.id,
  manifest,
  makeGame: makeAgentMayor,
  publicView,
  fullView: (s) => project(s, "full"),
  phaseToTools: { council: ["match.council"], plan: ["match.plan"], terminal: [] },
  currentPhase: phase,
  isReady: ready,
  safeDefault: (s) =>
    s.phase === "council"
      ? { tool: "match.council", input: silence() }
      : { tool: "match.plan", input: { kind: "caretaker" } },
  defaultSeats: manifest.defaultSeats,
  defaultRules: manifest.defaultRules,
} satisfies GamePlugin<CityState>;
