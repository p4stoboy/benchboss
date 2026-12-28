import type { SpectatorBlock } from "@benchboss/protocol";
import type { checkpoint } from "./checkpoint";
import type { CouncilRecord } from "./council";
import { hub } from "./geometry";
import { needNames } from "./happiness";
import { type Asset, CREDIT, type City, WARDS, type World, marketRent, required } from "./model";
import { survey } from "./region";
import type { Receipt } from "./resolve";

type Rows = (number | string)[][];
type Snapshot = ReturnType<typeof checkpoint>;

function table(title: string, columns: string[], rows: Rows): SpectatorBlock {
  return { kind: "table", title, columns, rows };
}

export function regionTables(world: World, selecting: boolean): SpectatorBlock[] {
  const region = survey(world, selecting);
  return [
    table(
      "Regional terrain",
      ["Y", "Survey"],
      region.terrain.map((row, y) => [y, row]),
    ),
    table("Terrain key", ["Symbol", "Terrain"], Object.entries(region.legend)),
    table(
      "Founding sites",
      ["Seat", "Site", "X", "Y", "Terrain", "Resource", "Station (cr)", "State"],
      region.cities.flatMap(({ seat, sites, selected }) =>
        sites.map((s) => [
          seat,
          s.code,
          s.x,
          s.y,
          s.terrain,
          s.resource,
          s.stationCredits,
          selected === null ? "Open" : selected === s.code ? "Chosen" : "Unused",
        ]),
      ),
    ),
    table(
      "Regional journeys",
      ["From", "To", "Distance", "Rail (min)", "Fare (¢)", "Move cost", "Air weight (%)"],
      region.journeys.map((j) => [
        j.from,
        j.to,
        j.distance,
        j.minutes,
        j.fare,
        j.movingCost,
        j.airWeight,
      ]),
    ),
  ];
}

export interface MapPage {
  parcels: Rows;
  wards: Rows;
  cities: Rows;
  moves: Rows;
  factors: Rows;
  plans: Rows;
  news: Rows;
}

export function contractText(contract: City["contract"]) {
  return contract
    ? `${contract.name} (${contract.start}–${contract.end}) · ${contract.terms}`
    : "—";
}
function operating(a: Asset, year: number) {
  if (!a.condition) return false;
  if (!year) return true;
  if (a.to >= 0) return a.slots > 0 || a.reverseSlots > 0;
  return a.kind !== "road" || a.slots > 0;
}

function changed(a: Asset, old: Asset, year: number) {
  return (
    operating(a, year) !== operating(old, year - 5) ||
    a.condition !== old.condition ||
    a.capacity !== old.capacity ||
    a.access !== old.access ||
    a.frontage !== old.frontage ||
    a.retrofit !== old.retrofit ||
    a.infill !== old.infill ||
    a.slots !== old.slots ||
    a.reverseSlots !== old.reverseSlots
  );
}

// The journal belongs to the referee, outside observations and the working
// copy restored for simulation. A parcel only repeats when its state changes.
export function mapPage(
  { world, census }: Snapshot,
  previous?: World,
  receipts: Receipt[] = [],
  statements: CouncilRecord["statements"] = [],
): MapPage {
  const page: MapPage = {
    parcels: [],
    wards: [],
    cities: [],
    moves: [],
    factors: [],
    plans: [],
    news: [],
  };
  const { year } = world;
  for (const city of world.cities) {
    const { id, seat, assets } = city;
    const prior = previous?.cities[id]?.assets ?? [];
    const add = (a: Asset, state: string) => {
      if (!a.cell || a.kind === "rail_pact") return;
      const stop = a.stop;
      page.parcels.push([
        year,
        seat,
        a.id,
        a.kind,
        a.cell.x,
        a.cell.y,
        stop?.x ?? "—",
        stop?.y ?? "—",
        state,
        a.capacity,
        a.slots,
        a.reverseSlots,
        a.condition,
        a.access,
        a.frontage,
        a.retrofit ? "Retrofit" : a.infill ? "Infill" : "—",
      ]);
    };
    for (const a of prior) if (!assets.some((b) => a.id === b.id)) add(a, "Removed");
    for (const a of assets) {
      const old = prior.find((b) => b.id === a.id);
      if (!old || changed(a, old, year)) add(a, operating(a, year) ? "Active" : "Closed");
    }
    const pop = required(census[id]);
    for (const w of city.wards) {
      const area = required(pop.wards[w.id]);
      const { x, y } = hub(w.id);
      page.wards.push([
        year,
        seat,
        required(WARDS[w.id]),
        x,
        y,
        area.people,
        area.occupied,
        w.market + w.supported,
        w.sites,
        w.zone,
        marketRent(city, w),
        w.landValue,
        w.healthPct,
        w.utilityPct,
        w.air,
        w.noise,
        w.traffic,
      ]);
    }
    const rows = receipts.filter((r) => r.city === id);
    const total = (key: "arrivals" | "departures" | "births" | "deaths") =>
      rows.reduce((n, r) => n + r.ledger[key], 0);
    page.cities.push([
      year,
      seat,
      pop.people,
      city.ledger.jobs,
      Number((city.cash / CREDIT).toFixed(2)),
      year ? city.score : "—",
      total("births"),
      total("deaths"),
      total("arrivals"),
      total("departures"),
      world.pool,
      city.averageHappiness === null ? "—" : Number(city.averageHappiness.toFixed(2)),
    ]);
    if (!year) continue;
    page.news.push([
      year,
      seat,
      statements.find((m) => m.from === seat)?.text ?? "",
      city.message,
      contractText(city.contract),
    ]);
    page.factors.push([year, seat, ...needNames.map((need) => city.happinessPoints[need] / 100)]);
    for (const other of world.cities) {
      if (other.id === id) continue;
      const moved = rows.reduce((sum, r) => sum + required(r.ledger.direct[other.id]), 0);
      const line = assets.find((a) => a.kind === "rail_pact" && a.partner === other.id);
      page.moves.push([year, seat, other.seat, moved, line?.used ?? "—"]);
    }
    for (const o of city.orders) {
      const target =
        o.x !== undefined
          ? `(${o.x},${o.y})`
          : o.from
            ? `${o.from} → ${o.to}`
            : (o.ward ?? o.asset ?? o.partner ?? o.topic ?? o.pct ?? o.cents ?? "—");
      page.plans.push([year, seat, o.id, target, o.use ?? o.service ?? "—"]);
    }
  }
  return page;
}

export function mapTables(pages: MapPage[]): SpectatorBlock[] {
  return [
    table(
      "Grid changes",
      [
        "Year",
        "Seat",
        "Asset",
        "Kind",
        "X",
        "Y",
        "End X",
        "End Y",
        "State",
        "Capacity",
        "Slots",
        "Reverse slots",
        "Condition %",
        "Access (min)",
        "Frontage",
        "Upgrade",
      ],
      pages.flatMap((p) => p.parcels),
    ),
    table(
      "Ward history",
      [
        "Year",
        "Seat",
        "Ward",
        "Hub X",
        "Hub Y",
        "People",
        "Occupied",
        "Homes",
        "Free permits",
        "Zone",
        "Rent (¢)",
        "Location (¢)",
        "Health %",
        "Utilities %",
        "Air",
        "Noise",
        "Traffic",
      ],
      pages.flatMap((p) => p.wards),
    ),
    table(
      "City history",
      [
        "Year",
        "Seat",
        "People",
        "Jobs",
        "Credits",
        "Score",
        "Births",
        "Deaths",
        "From outside",
        "To outside",
        "Pool",
        "Happiness (%)",
      ],
      pages.flatMap((p) => p.cities),
    ),
    table(
      "Regional movement",
      ["Year", "From", "To", "Moves in term", "Rail commuters at close"],
      pages.flatMap((p) => p.moves),
    ),
    table(
      "Score by need",
      ["Year", "Seat", ...needNames],
      pages.flatMap((p) => p.factors),
    ),
    table(
      "Plan history",
      ["Year", "Seat", "Order", "Target", "Detail"],
      pages.flatMap((p) => p.plans),
    ),
  ];
}
