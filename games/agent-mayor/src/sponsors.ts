// Annual terms. Quantities are physical units, amounts are cents.
// Keep the stable key independent of the company name shown to mayors.
type Employer = "shops" | "factory" | "office" | "research_park";

const demand = (site: Employer, units: number, cost: number) =>
  ({ type: "demand", site, units, cost }) as const;
const expand = (site: string, divisor: number, cap: number, cost: number) =>
  ({ type: "expand", site, divisor, cap, cost }) as const;
const lease = (site: string, divisor: number, cap: number, price: number) =>
  ({ type: "lease", site, divisor, cap, price, cost: 0 }) as const;
const delivery = (site: string, cap: number, price: number, cost: number) =>
  ({ type: "delivery", site, cap, price, cost }) as const;
const compute = (units: number, price: number) =>
  ({ type: "compute", units, price, cost: 0 }) as const;

type Terms = ReturnType<
  typeof demand | typeof expand | typeof lease | typeof delivery | typeof compute
>;
function proposal(
  kind: string,
  name: string,
  first: number,
  last: number,
  requires: string | null,
  terms: Terms,
) {
  return { kind, name, first, last, requires, terms };
}

export const sponsors = [
  // Open to any mayor. The city carries the risk of insufficient capacity.
  proposal("market", "Traders' Guild", 1, 40, null, demand("shops", 60, 6000)),
  proposal("freight", "Foundry Freight", 1, 65, null, delivery("factory", 300, 60, 9600)),
  proposal("clinic", "Meridian Health", 16, 100, null, lease("clinic", 20, 120, 100)),
  proposal("grid", "Reserve Power", 36, 100, null, lease("gas_plant", 10, 250, 50)),
  proposal("records", "Civic Records", 1, 55, null, demand("office", 50, 5200)),
  proposal("textiles", "Harbour Textiles", 1, 35, null, demand("factory", 80, 6800)),
  proposal("nightbus", "Night Owl Travel", 1, 60, null, lease("bus", 8, 80, 120)),
  proposal("canteen", "Common Table", 1, 80, null, delivery("school", 350, 35, 8400)),
  proposal("mutual", "Family Mutual", 1, 65, null, expand("childcare", 3, 100, 7200)),
  proposal("matinee", "Matinee Touring", 1, 55, null, lease("arts_hall", 5, 240, 42)),
  proposal("pumps", "Clearwell Pumps", 1, 60, null, expand("waterworks", 6, 240, 7500)),
  proposal("sanitation", "Delta Sanitation", 1, 75, null, expand("sewers", 5, 260, 6900)),
  proposal("fire", "Port Fire Watch", 6, 70, null, lease("fire_station", 12, 200, 65)),
  proposal("nurses", "Neighbourhood Nursing", 11, 85, null, expand("clinic", 8, 300, 14500)),
  proposal("grocer", "Cooperative Grocers", 21, 100, null, delivery("shops", 480, 32, 10200)),
  proposal("courier", "Parcel Loop", 21, 100, null, delivery("cycleway", 180, 85, 7400)),
  proposal("inspection", "Safe Streets", 26, 90, null, lease("police_station", 10, 240, 62)),
  proposal("homecare", "Silver Birch Care", 31, 100, null, expand("elder_care", 4, 150, 9600)),
  proposal("desk", "Ledger House", 36, 100, null, delivery("office", 400, 45, 10600)),
  proposal("festival", "Lantern Festival", 41, 100, null, delivery("arts_hall", 600, 24, 9200)),
  proposal("campus", "Evening Academy", 46, 100, null, lease("school", 8, 80, 150)),
  proposal("fleet", "Crossway Motors", 51, 100, null, expand("bus", 4, 160, 8800)),
  proposal("turbine", "Peak Turbines", 56, 100, null, expand("gas_plant", 8, 360, 13700)),
  proposal("retail", "Last Mile Stores", 61, 100, null, demand("shops", 140, 15500)),

  // Two alternatives for each research topic. Qualification is checked at opening.
  proposal("gardens", "Botanic Trust", 6, 75, "Planning", delivery("park", 240, 70, 8800)),
  proposal("greenway", "Greenway Works", 21, 100, "Planning", expand("cycleway", 2, 140, 6500)),
  proposal("bursary", "First Degree", 6, 70, "Skills", delivery("college", 100, 175, 6200)),
  proposal("tutors", "After School Network", 16, 100, "Skills", expand("school", 4, 135, 8900)),
  proposal("battery", "Volt Battery Works", 6, 65, "Logistics", demand("factory", 180, 11200)),
  proposal(
    "dock",
    "Freeport Shipping",
    31,
    100,
    "Logistics",
    delivery("freight_yard", 160, 95, 9800),
  ),
  proposal("relay", "Relay Systems", 6, 75, "Energy", expand("substation", 2, 200, 6900)),
  proposal("solar", "Solstice Storage", 51, 100, "Energy", expand("solar", 4, 120, 5000)),
  proposal("express", "Express Link", 11, 100, "Transit", delivery("metro", 380, 55, 9200)),
  proposal("platform", "Continental Rail", 21, 100, "Transit", lease("station", 4, 90, 240)),
  proposal("wards", "Teaching Hospitals", 11, 95, "Medicine", expand("hospital", 3, 200, 11900)),
  proposal("surgeons", "Surgical Exchange", 36, 100, "Medicine", lease("hospital", 4, 160, 160)),
  proposal(
    "pressure",
    "High Pressure Water",
    16,
    100,
    "High rise",
    expand("waterworks", 3, 450, 14200),
  ),
  proposal("lifts", "Vertical Transit", 31, 100, "High rise", delivery("bus", 520, 38, 11200)),
  proposal(
    "labs",
    "Materials Laboratory",
    16,
    100,
    "Applied science",
    demand("research_park", 95, 12300),
  ),
  proposal("compute", "Horizon Data Centre", 36, 100, "Applied science", compute(260, 80)),
  proposal("response", "Regional Response", 11, 90, "Coordination", lease("dispatch", 3, 110, 180)),
  proposal("triage", "Rapid Triage", 21, 100, "Coordination", expand("dispatch", 2, 180, 9100)),
  proposal("recovery", "Heat Recovery", 16, 85, "Efficiency", expand("gas_plant", 12, 220, 6400)),
  proposal("buffers", "Long Day Storage", 41, 100, "Efficiency", expand("solar", 2, 320, 12900)),
  proposal("league", "Regional League", 16, 100, "Events", delivery("arena", 420, 60, 12000)),
  proposal("tour", "Touring Company", 26, 100, "Events", expand("arts_hall", 3, 420, 9700)),
  proposal(
    "trainees",
    "Trade School Union",
    16,
    100,
    "Apprenticeships",
    expand("college", 2, 120, 8500),
  ),
  proposal(
    "vocational",
    "Industrial College",
    21,
    100,
    "Apprenticeships",
    lease("college", 4, 60, 320),
  ),
];
export type Sponsor = (typeof sponsors)[number];
