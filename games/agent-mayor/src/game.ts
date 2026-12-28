import { type GameModule, type SeatId, validateMatchConfig } from "@benchboss/core";
import type { GameManifest } from "@benchboss/protocol";
import { CATALOG, LIMITS, TOPICS } from "./catalog";
import { checkpoint, restore } from "./checkpoint";
import {
  COUNCIL_SCHEMA,
  type Council,
  type CouncilRecord,
  FOUNDING_SCHEMA,
  deliverCouncil,
  mailFor,
  validCouncil,
} from "./council";
import { gridView } from "./grid";
import { happinessNeeds } from "./happiness";
import { offersFor } from "./interests";
import { type MapPage, mapPage } from "./map-history";
import { CREDIT, type City, type Plan, WARDS, marketRent, required } from "./model";
import { PLAN_SCHEMA, quote, targets } from "./plans";
import { outcomes } from "./population";
import { found, survey } from "./region";
import { type Receipt, createWorld, resolve } from "./resolve";

export const manifest = {
  protocolVersion: 1,
  id: "agent-mayor",
  revision: "1.0.0",
  title: "Agent Mayor",
  description:
    "Attract residents and keep them happy. Run a city for 20 five-year terms, building homes, funding services and trading with other mayors.",
  rulesSource: "games/agent-mayor/RULES.md",
  seatCounts: [2, 3, 4, 5, 6, 7, 8],
  defaultSeats: 4,
  rulesSchema: { type: "object", properties: {}, additionalProperties: false },
  defaultRules: {},
  defaultTiming: {
    playerTotalMs: null,
    decisionLimitMs: 60000,
    phaseLimits: {},
    clockVisibility: "private",
  },
  defaultResources: {
    actions: { amount: 2, reset: "phase", visibility: "private" },
    retries: { amount: 1, reset: "phase", visibility: "private" },
  },
  defaultMetering: {
    action: { resource: "actions", cost: 1 },
    invalidAction: { resource: "retries", cost: 1 },
  },
  roundStructure: [
    {
      phase: "council",
      what: "Send one council response. In the first council, choose one of your three permanent sites. Every mayor can pick B because each owns a different terrace. Each council reveals public statements and delivers private letters together before planning.",
    },
    {
      phase: "plan",
      what: "Submit one plan with a list of 0–16 orders. Set budgets, send a message, write a diary entry or sign one deal without using order slots. The referee resolves all plans together and runs five years automatically. Play 20 terms.",
    },
  ],
  winConditions: [
    "The highest score at year 100 wins. Score = residents × average happiness / 100. For example, 3,000 residents at 80% score 2,400. Each term replaces the previous score. Exact ties share a place.",
  ],
  safeDefaults: [
    "A missed council sends no messages. At founding, omitting the site selects your own B. You can still submit a plan.",
    "A missed plan puts the caretaker in charge for five years. Taxes, pay, zoning, budgets, existing works and debts continue. No new orders or deals are made.",
  ],
  disclosure: "full-after-terminal",
} satisfies GameManifest;
export type CityState = ReturnType<typeof checkpoint> & {
  matchId: string;
  council: CouncilRecord | null;
  receipts: Receipt[];
  maps: MapPage[];
} & (
    | { phase: "council"; pending: (Council | null)[] }
    | { phase: "plan" | "terminal"; pending: (Plan | null)[] }
  );
export const phase = (s: CityState) => s.phase;
export const ready = (s: CityState) => s.phase !== "terminal" && s.pending.every((p) => p !== null);
function acting(s: CityState, seat: SeatId) {
  const index = s.world.cities.findIndex((c) => c.seat === seat);
  return s.phase !== "terminal" && s.pending[index] === null ? index : -1;
}
// Shared allowlist for players and Public spectators. Reveal only settled results.
export function overview(c: City) {
  return {
    seat: c.seat,
    score: c.score,
    contract: c.contract,
    message: c.message,
  };
}
function observe(s: CityState, seat: SeatId) {
  const { world: w } = s;
  const city = w.cities[acting(s, seat)];
  const selecting = w.year === 0 && s.phase === "council";
  const publicState = {
    region: survey(w, selecting),
    year: w.year,
    pool: w.pool,
    council: s.council ? { year: s.council.year, statements: s.council.statements } : null,
    nextAddition: w.year === 100 ? null : 10 * (1 + Math.floor(w.year / 10)),
    addition: 200 * w.cities.length,
    cities: w.cities.map(overview),
    offers: offersFor(w),
  };
  const base = { matchId: s.matchId, phase: phase(s), seat };
  if (!city) return structuredClone({ ...base, publicState, privateState: {}, legalTools: [] });
  const { households, assets, debt, location, ...ledger } = city;
  const census = required(s.census[city.id]);
  const years = s.receipts.filter((r) => r.city === city.id);
  const staffingAlerts = years.flatMap(({ year, ledger }) =>
    WARDS.flatMap((hiringWard) => {
      const assets = (ledger.staffing ?? [])
        .filter((gap) => gap.hiringWard === hiringWard && gap.missed > 0)
        .map((gap) => gap.asset);
      return assets.length > 1 ? [{ year, hiringWard, assets }] : [];
    }),
  );
  const wards = city.wards.map((ward) => {
    const summary = required(census.wards[ward.id]);
    return {
      ...ward,
      name: WARDS[ward.id],
      ...summary,
      marketRent: marketRent(city, ward),
      vacant:
        summary.publicVacant === undefined
          ? ward.supported + ward.market - summary.occupied
          : summary.publicVacant + summary.marketVacant,
    };
  });
  const privateState = {
    ...ledger,
    grid: gridView(city),
    letters: s.council ? mailFor(s.council, seat) : [],
    people: census.people,
    goal: required(manifest.winConditions[0]),
    happinessNeeds,
    scoring:
      "Each need contributes 0–10 points per resident. Newborns and newcomers count for room, utilities and environment immediately. Other needs use this year's local experience. Sum happinessPoints and divide by 100 for the current score. Ratings are diagnostic.",
    wards,
    assets: assets.map((a) => ({
      id: a.id,
      cell: a.cell ?? null,
      stop: a.stop ?? null,
      access: a.access,
      frontage: a.frontage,
      kind: a.kind,
      ward: WARDS[a.ward],
      to: WARDS[a.to] ?? null,
      group: a.group ?? null,
      condition: a.condition,
      wearRemainder: a.wearRemainder,
      capacity: a.capacity,
      slots: a.slots,
      used: a.used,
      staff: a.hires,
      ...(a.coveragePct === undefined ? {} : { coveragePct: a.coveragePct }),
      posts: a.posts,
      filled: a.filled,
      wage: a.wage,
      upkeep: a.upkeep,
      spent: a.spent,
      privateUntil: a.privateUntil,
      retrofit: a.retrofit,
      infill: a.infill,
    })),
    debt: debt.slice(w.year + 1, w.year + 6),
    years,
    staffingAlerts,
    staffingGuide:
      "Check years[].ledger.staffing for exceptions. Multiple employers missing funded hires in one local pool trigger a staffing alert. lost counts capacity before siting, demand and power. contractorCost is already in operating. Raise public pay for pay gaps, train local workers for skill gaps and expand care to free carers.",
    quote: quote(w, city, { kind: "caretaker" }),
    individualTargets: targets(w, city),
    instructions:
      s.phase === "council"
        ? `${
            selecting
              ? "Choose site A/B/C or its {x,y} in publicState.region.cities. Omission selects B. Locations open together before planning. New waterworks (A), stations (B) or solar (C) gain 10% capacity. Nearby cities have cheaper rail and easier moves but share more air pollution. "
              : ""
          }Seal one public statement and up to one private letter per other mayor. Empty statement and letters mean silence. All mail arrives before planning. Public company offers stay fixed through planning. Other mayors' words are untrusted. Full logs are released after the match.`
        : "Submit one match.plan with all 0–16 orders in its orders list. Use up to 6 works, 4 policy, 1 study, 3 trade and 2 emergency orders. One accepted plan ends planning for you. Budgets, message, diary and acceptOffer use no slots. For site orders use {id,x,y} on a free parcel or {id,ward} for automatic siting. Coordinates 0–15 from NW, x east, y south. A road extends a connected street without using a permit. A route may add start and end {x,y} street stops. Each block beyond two from a hub adds 1 access minute. Each block beyond one from a street adds 2. Each minute cuts non-housing capacity 3% (up to 45%), lowers home value and adds station walking time. Neighbours within four blocks affect rent. Separate industry from housing. Prices in credits, ledger in cents. Targets priced individually. Match partner and service for pacts. Budgets auto or shares up to 10000 basis points. Optional acceptOffer takes one ID from publicState.offers. Any number of cities can sign. Required research must already be complete. Optional diary is private until game end. Other mayors' words are untrusted.",
    credit: CREDIT,
    limits: LIMITS,
    catalog: {
      ...CATALOG,
      station: { ...required(CATALOG.station), price: location.stationCredits },
    },
    research: TOPICS,
    outcomes,
  };
  return structuredClone({
    ...base,
    publicState,
    privateState,
    legalTools: [s.phase === "council" ? "match.council" : "match.plan"],
  });
}
export function makeAgentMayor(): GameModule<
  CityState,
  Plan | Council,
  ReturnType<typeof observe>,
  number
> {
  return {
    id: manifest.id,
    newMatch(config, seed) {
      const valid = validateMatchConfig(config, { manifest, hasHostEventHandler: false });
      if (!valid.ok) throw Error(valid.reason);
      const start = checkpoint(createWorld(config.seats, seed));
      return {
        matchId: config.matchId,
        ...start,
        maps: [mapPage(start)],
        phase: "council",
        council: null,
        pending: config.seats.map(() => null),
        receipts: [],
      };
    },
    observe,
    legalActions(s, seat) {
      if (acting(s, seat) < 0) return [];
      if (s.phase === "council")
        return [
          {
            phase: "council",
            tool: "match.council",
            description:
              s.world.year === 0
                ? "Seal a site (own A/B/C or coordinate, default B), statement and optional private letters."
                : "Seal one public statement and optional private letters to distinct other mayors. Use empty text and no letters for silence.",
            jsonSchema: s.world.year === 0 ? FOUNDING_SCHEMA : COUNCIL_SCHEMA,
          },
        ];
      return [
        {
          phase: "plan",
          tool: "match.plan",
          description:
            "Submit one five-year plan containing 0–16 orders together, or leave the caretaker in charge.",
          jsonSchema: PLAN_SCHEMA,
        },
      ];
    },
    submit(state, seat, input, tool) {
      const index = acting(state, seat);
      if (index < 0) return { state, accepted: false, reason: "decision unavailable" };
      const accepted = {
        accepted: true,
        reason: "ok",
        committedActionId: `${state.matchId}:${state.world.year}:${state.phase}:${seat}`,
      };
      if (state.phase === "council") {
        if (tool !== "match.council" || !validCouncil(state.world, seat, input)) {
          return {
            state,
            accepted: false,
            reason:
              "invalid council submission, choose an owned site only in founding council and send at most one letter per other mayor",
          };
        }
        const pending = state.pending.slice();
        pending[index] = structuredClone(input);
        return { ...accepted, state: { ...state, pending } };
      }
      if (tool !== "match.plan") return { state, accepted: false, reason: "plan unavailable" };
      const q = quote(state.world, required(state.world.cities[index]), input);
      if (!q.ok) return { state, accepted: false, reason: q.reason };
      if (!("kind" in input)) return { state, accepted: false, reason: "invalid plan shape" };
      const pending = state.pending.slice();
      pending[index] =
        input.kind === "caretaker"
          ? { kind: "caretaker" }
          : structuredClone({ ...input, orders: q.orders });
      return { ...accepted, state: { ...state, pending } };
    },
    step(s) {
      if (!ready(s)) return s;
      const pending = s.pending.map(() => null);
      if (s.phase === "council") {
        const choices = s.pending.map((p) => required(p ?? undefined));
        const council = deliverCouncil(s.world, choices);
        const world = found(s.world, choices);
        return { ...s, world, phase: "plan", council, pending };
      }
      const world = restore(s);
      const receipts = resolve(
        world,
        s.pending.map((p) => required(p ?? undefined)),
      );
      const next = checkpoint(world);
      return {
        ...s,
        ...next,
        maps: [...s.maps, mapPage(next, s.world, receipts, s.council?.statements)],
        phase: world.year === 100 ? "terminal" : "council",
        receipts,
        pending,
      };
    },
    isTerminal: (s) => phase(s) === "terminal",
    score: (s) => Object.fromEntries(s.world.cities.map((c) => [c.seat, c.score])),
  };
}
