import { CATALOG } from "./catalog";
import { hub } from "./geometry";
import { housingDistance, locate, neighbourhood, originalCell } from "./grid";
import { activeTerms } from "./interests";
import {
  type Asset,
  CREDIT,
  type City,
  type Department,
  type Household,
  type Person,
  WARDS,
  type Ward,
  type World,
  draw,
  required,
  split,
} from "./model";
import { connection } from "./region";
import {
  type Operation,
  coverShift,
  fundedLimit,
  hiringWard,
  recordLoss,
  staffedCapacity,
} from "./staffing";

const BASE_PAY = 1400;
const LEGACY_BILL = CREDIT / 8;

export function asset(id: string, kind: string, ward: number, to = -1): Asset {
  const def = CATALOG[kind];
  if (!def) throw Error(`Unknown asset ${kind}`);
  return {
    id,
    kind,
    access: 0,
    frontage: 1,
    ward,
    to,
    department: def.department,
    capacity: def.capacity,
    upkeep: def.upkeep * CREDIT,
    condition: 100,
    site: def.target === "site" && kind !== "road",
    retrofit: false,
    infill: false,
    sales: 0,
    surplus: 0,
    reverseSlots: 0,
    secondary: def.secondary ?? 0,
    wear: 0,
    wearRemainder: 0,
    privateUntil: 0,
    balance: 0,
    partner: -1,
    station: "",
    allocated: 0,
    spent: 0,
    crew: def.upkeep * 10,
    hires: 0,
    potential: 0,
    slots: 0,
    used: 0,
    power: 0,
    wage: 0,
    orders: 0,
    posts: 0,
    filled: 0,
    unmatched: false,
  };
}

const startingCapacity = [
  // Shops, factories, offices, clinics, schools, culture, fire and police, bus.
  [160, 0, 200, 700, 90, 500, 600, 160],
  [60, 260, 40, 400, 70, 300, 500, 80],
  [100, 0, 60, 600, 65, 450, 600, 80],
  [120, 100, 40, 500, 110, 400, 500, 120],
] as const;

// One maintained primary per ward and department. Each dependent uses its
// primary's staffing and condition, with a separate load and booking ledger.
export function initialAssets(): Asset[] {
  const list: Asset[] = [];
  for (const [
    ward,
    [shops, factory, office, clinic, school, culture, coverage, bus],
  ] of startingCapacity.entries()) {
    const groups: Partial<Record<Department, string>> = {};
    const add = (kind: string, capacity: number, municipal = true, to = -1) => {
      if (!capacity) return;
      const def = kind === "grid" ? "substation" : kind === "business_grid" ? "shops" : kind;
      const a = asset(`legacy-${ward}-${kind}`, def, ward, to);
      a.kind = kind;
      a.cell = originalCell(kind, ward);
      if (to !== -1) a.stop = hub(to);
      a.capacity = capacity;
      a.site = false;
      if (municipal) {
        groups[a.department] ??= a.id;
        a.group = groups[a.department];
      }
      a.upkeep = a.group === a.id ? LEGACY_BILL : 0;
      a.crew = Number(a.group === a.id);
      if (kind === "business_grid" || kind === "public_homes") a.coveragePct = 100;
      list.push(a);
    };
    add("flats", 220, false);
    add("public_homes", 50);
    add("shops", shops, false);
    add("factory", factory, false);
    add("office", office, false);
    add("business_grid", 600);
    if (ward === 3) add("freight_yard", 160);
    add("clinic", clinic);
    add("childcare", 35);
    add("elder_care", 100);
    add("school", school);
    add("arts_hall", culture);
    add("fire_station", coverage);
    add("police_station", coverage);
    add("bus", bus, true, (ward + 1) % 4);
    add("waterworks", 300);
    add("sewers", 300);
    add("gas_plant", 650);
    add("grid", 300);
  }
  return list;
}

// Quotes and funding already exclude private concessions that are still
// active at opening. Returned lines use the operator's last boardings.
function municipalSchedule(a: Asset, payPct: number) {
  let crew = a.crew;
  let cost = a.upkeep;
  if (!a.group && (a.kind === "bus" || a.kind === "metro")) {
    // Allow 25% headroom even if every rider travels in one direction.
    const needed = Math.ceil((5 * a.used * a.crew) / (4 * a.capacity));
    crew = Math.min(a.crew, Math.max(1, needed));
    const fixed = Math.floor(a.upkeep / 4);
    cost = fixed + Math.floor(((a.upkeep - fixed) * crew) / a.crew);
  }
  return { crew, cost: cost + (crew * BASE_PAY * (payPct - 100)) / 100 };
}

export function bill(a: Asset, payPct: number) {
  return municipalSchedule(a, payPct).cost;
}

const priority: Record<Department, number> = {
  utilities: 0,
  transport: 1,
  health: 2,
  education: 3,
  safety: 4,
  housing: 5,
  economy: 6,
  culture: 7,
};
const byId = (a: Asset, b: Asset) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const pay = (a: Asset, city: City) => (a.privateUntil > 0 ? BASE_PAY : (BASE_PAY * city.pay) / 100);

interface Applicant {
  person: Person;
  rank: number;
  minimum: number;
}
interface Labour {
  skilled: number;
  available: number;
  applicants: Applicant[];
}

function localLabour(world: World, city: City) {
  const wards: Labour[] = city.wards.map((w) => {
    w.traffic = 0;
    return { skilled: 0, available: 0, applicants: [] };
  });
  for (const h of city.households) {
    const pool = required(wards[h.ward]);
    for (const p of h.members) {
      p.job = -1;
      p.workplace = -1;
      p.wage = 0;
      p.tax = 0;
      p.fare = 0;
      p.commuteFare = 0;
      p.trained = false;
      p.educated = false;
      p.treated = false;
      p.mobile = false;
      p.safe = false;
      p.culture = false;
      p.cared = false;
      if (p.age < 18 || p.age >= 65 || !p.skill) continue;
      pool.skilled++;
      if (p.absent) continue;
      pool.available++;
      const threshold = draw(world.seed, 0, 1, p.id) % 100;
      pool.applicants.push({
        person: p,
        rank: draw(world.seed, world.year, 2, p.id),
        minimum: threshold < 60 ? 1260 : threshold < 90 ? 1400 : 1540,
      });
    }
  }
  for (const pool of wards)
    pool.applicants.sort((a, b) => a.rank - b.rank || a.person.id - b.person.id);
  return wards;
}

function operate(city: City, a: Asset, year: number, pool: Labour): Operation {
  const salary = pay(a, city);
  const schedule =
    a.privateUntil > 0 ? { crew: a.crew, cost: a.upkeep } : municipalSchedule(a, city.pay);
  const { crew, cost: full } = schedule;
  const shift = { ...schedule, salary };
  const target = salary * crew;
  if (a.privateUntil > 0) {
    const afterLevy = a.balance - city.levy * a.crew;
    a.allocated = Math.max(0, Math.min(full, afterLevy));
    if (a.allocated < full) a.privateUntil = year;
  }
  if (!a.condition) return coverShift(city, a, pool, shift);
  const maintenance = Math.floor(a.upkeep / 4);
  const inputs = full - maintenance - target;
  const maintained = Math.floor((maintenance * a.allocated) / full);
  const supplied = Math.floor((inputs * a.allocated) / full);
  // Keep partial wear in maintenance cents across years and pay changes.
  const damage = a.wearRemainder + 10 * (maintenance - maintained);
  a.wear = Math.floor(damage / maintenance);
  a.wearRemainder = damage % maintenance;
  const available = a.allocated - maintained - supplied;
  const limit = Math.min(crew, Math.ceil(available / salary));
  const ward = hiringWard(a);
  let payroll = 0;
  for (let i = pool.applicants.length - 1; i >= 0 && a.hires < limit; i--) {
    const candidate = required(pool.applicants[i]);
    if (candidate.minimum > salary) continue;
    pool.applicants.splice(i, 1);
    const p = candidate.person;
    p.job = city.id;
    p.workplace = ward;
    p.mobile = true;
    p.wage = Math.min(salary, available - payroll);
    payroll += p.wage;
    a.hires++;
  }
  if (a.privateUntil > 0) {
    const levies = city.levy * a.hires;
    city.ledger.levies += levies;
    a.balance -= maintained + supplied + payroll + levies;
  } else a.spent = maintained + supplied + payroll;
  return coverShift(city, a, pool, shift, available, payroll);
}

function houses(city: City, ward: Ward, operating: Record<string, Operation>) {
  ward.supported = 0;
  ward.market = 0;
  ward.protectedMarket = 0;
  ward.protectedPublic = 0;
  for (const a of city.assets) {
    if (a.ward !== ward.id) continue;
    if (a.kind === "public_homes") ward.supported += a.potential;
    else if (a.kind === "flats" || a.kind === "tower") ward.market += a.potential;
  }
  const tenants: { public: Household[]; market: Household[]; none: Household[] } = {
    public: [],
    market: [],
    none: [],
  };
  for (const h of city.households) if (h.ward === ward.id) tenants[h.home].push(h);
  const longest = (a: Household, b: Household) => b.tenure - a.tenure || a.id - b.id;
  // Maintain leases before admitting anyone new. Restore only occupied
  // units in this ward and tenure class, never damaged or unfunded units.
  for (const a of city.assets) {
    if (a.ward !== ward.id || (a.kind !== "public_homes" && a.kind !== "tower")) continue;
    const op = operating[a.id];
    if (!op?.gap) continue;
    const shortfall =
      a.kind === "tower"
        ? tenants.market.length - ward.market
        : tenants.public.length - ward.supported;
    const keep = Math.min(Math.max(0, shortfall), fundedLimit(a.capacity, a, op) - a.potential);
    a.potential += keep;
    a.slots = a.potential;
    if (a.kind === "tower") {
      ward.market += keep;
      ward.protectedMarket += keep;
    } else {
      ward.supported += keep;
      ward.protectedPublic += keep;
    }
    recordLoss(op, a.kind, a.capacity - a.potential);
  }
  for (const category of ["public", "market"] as const) {
    const max = category === "public" ? ward.supported : ward.market;
    const list = tenants[category];
    if (list.length <= max) continue;
    for (const h of list.sort(longest).splice(max)) {
      h.home = "none";
      h.tenure = 0;
      tenants.none.push(h);
    }
  }
  for (const h of tenants.none.sort(longest)) {
    if (tenants.public.length < ward.supported) h.home = "public";
    else if (tenants.market.length < ward.market) h.home = "market";
    else break;
    h.tenure = 0;
    tenants[h.home].push(h);
  }
}

export function staff(world: World) {
  for (const city of world.cities) {
    city.ledger.staffing = [];
    city.ledger.contractorCost = 0;
    const labour = localLabour(world, city);
    const operating: Record<string, Operation> = {};
    const primary: Record<string, Asset> = {};
    for (const a of city.assets) {
      a.hires = 0;
      a.spent = 0;
      a.wear = 0;
      a.power = 0;
      a.reverseSlots = 0;
    }
    const works = city.assets.filter((a) => a.upkeep > 0);
    works.sort(
      (a, b) =>
        Number(!a.group) - Number(!b.group) ||
        pay(b, city) - pay(a, city) ||
        priority[a.department] - priority[b.department] ||
        byId(a, b),
    );
    for (const a of works) {
      primary[a.id] = a;
      const ward = hiringWard(a);
      operating[a.id] = operate(city, a, world.year, required(labour[ward]));
    }
    for (const a of city.assets) {
      const owner = a.group ? required(primary[a.group]) : a;
      a.condition = owner.condition;
      const op = operating[owner.id];
      // All crews have been scheduled from the previous year's demand.
      a.used = 0;
      const capacity =
        op && op.crew !== owner.crew ? Math.floor((a.capacity * op.crew) / owner.crew) : a.capacity;
      const overtime =
        a.kind === "clinic" && city.active.some((o) => o.id === "overtime" && o.asset === a.id);
      const offered = capacity + (overtime ? required(CATALOG.overtime).capacity : 0);
      a.potential = staffedCapacity(offered, owner, op, a.kind);
      a.slots = a.potential;
      a.secondary = staffedCapacity(CATALOG[a.kind]?.secondary ?? 0, owner, op, a.kind);
      if (a.kind !== "business_grid" && a.kind !== "public_homes" && a.kind !== "tower")
        recordLoss(op, a.kind, offered - a.potential);
    }
    locate(city);
    for (const ward of city.wards) {
      const connections = city.assets.find((a) => a.ward === ward.id && a.kind === "business_grid");
      if (connections) {
        const firms = city.assets.filter(
          (a) => !a.site && a.ward === ward.id && ["shops", "factory", "office"].includes(a.kind),
        );
        const jobs = firms.reduce((n, a) => n + a.potential, 0);
        // Spare grid nameplate is not spare staff. Service a fraction
        // of the actual connected positions even in a small district.
        const op = required(operating[connections.id]);
        const served = Math.min(
          connections.potential,
          Math.floor((jobs * (connections.coveragePct ?? 100)) / 100),
          Math.floor((jobs * connections.allocated) / op.bill),
        );
        if (jobs > served) {
          const caps = split(
            served,
            firms.map((a) => a.potential),
          );
          for (const [i, firm] of firms.entries()) {
            recordLoss(op, firm.kind, firm.potential - required(caps[i]));
            firm.potential = required(caps[i]);
            firm.slots = firm.potential;
          }
        }
      }
      houses(city, ward, operating);
    }
  }
}

interface Load {
  quantity: number;
  weight: number;
  received: number;
  deliver: (units: number) => void;
}
interface Address {
  occupiedPublic: number;
  occupiedMarket: number;
  poweredPublic: number;
  poweredMarket: number;
  water: number;
  delivery: number;
  sewers: number;
}
interface Grid {
  city: City;
  tiers: Load[][][];
  vacancies: Load[][];
  backupLeft: number[];
  addresses: Address[];
  gas: Asset[];
  solar: Asset[];
  available: number;
  requested: number;
  backup: number;
  imported: number;
  sold: number;
  intertie: number;
  rank: number;
}

function emergency(city: City, ward: number, kind: string) {
  return city.emergency.some((o) => o.id === kind && o.ward === WARDS[ward])
    ? required(CATALOG[kind]).capacity
    : 0;
}

// Insert occupied homes before vacancies. Each residential class has stable
// address order shared by grid, generation, clean water and sanitation.
function prepareGrid(world: World, city: City): Grid {
  // Only occupied addresses request power, trade it or run generators.
  // Vacancies reserve spare connections after metered loads. Drinking water
  // goes to households before any powered, sewer-connected vacancy can claim it.
  const tierLoads = () => city.wards.map((): Load[] => []);
  const tiers = Array.from({ length: 7 }, tierLoads);
  const vacancies = tierLoads();
  const addresses = city.wards.map(
    (w): Address => ({
      occupiedPublic: 0,
      occupiedMarket: 0,
      poweredPublic: 0,
      poweredMarket: 0,
      water: 0,
      delivery: emergency(city, w.id, "water_delivery"),
      sewers: 0,
    }),
  );
  const backup = city.wards.map((w) => emergency(city, w.id, "backup_power"));
  const grid: Grid = {
    city,
    tiers,
    vacancies,
    backupLeft: backup,
    addresses,
    gas: [],
    solar: [],
    available: 0,
    requested: 0,
    backup: 0,
    imported: 0,
    sold: 0,
    intertie: 0,
    rank: draw(world.seed, world.year, 3, city.id),
  };
  function request(
    tier: number | "vacant",
    ward: number,
    count: number,
    weight: number,
    deliver: Load["deliver"],
  ) {
    if (!count) return;
    const loads = tier === "vacant" ? vacancies : required(tiers[tier]);
    required(loads[ward]).push({ quantity: count, received: 0, weight, deliver });
  }
  const connectors = [0, 0, 0, 0];
  const flats = [0, 0, 0, 0];
  for (const a of [...city.assets].sort(byId)) {
    const { ward, kind, potential } = a;
    function load(
      tier: number,
      output: "slots" | "reverseSlots" | "secondary",
      count: number,
      perPower = 10,
      origin = ward,
    ) {
      a[output] = 0;
      request(tier, origin, Math.ceil(count / perPower), 1, (units) => {
        a.power += units;
        a[output] = Math.min(count, units * perPower);
      });
    }
    switch (kind) {
      case "solar":
      case "gas_plant":
        grid.available += potential;
        (kind === "solar" ? grid.solar : grid.gas).push(a);
        break;
      case "grid":
      case "substation":
        connectors[ward] = required(connectors[ward]) + potential;
        if (kind === "substation") grid.intertie += potential;
        break;
      case "flats":
        flats[ward] = required(flats[ward]) + potential;
        break;
      case "public_homes":
      case "tower":
      case "park":
      case "road":
      case "business_grid":
        break;
      case "waterworks":
      case "sewers":
        load(0, "slots", potential);
        break;
      case "school":
      case "college":
        load(3, "slots", potential);
        break;
      case "library":
        load(3, "secondary", a.secondary);
        load(5, "slots", potential);
        break;
      case "cycleway":
        a.reverseSlots = potential;
        break;
      case "bus":
      case "metro":
        load(4, "slots", potential);
        load(4, "reverseSlots", potential, 10, a.to);
        break;
      case "factory":
      case "shops":
      case "office":
      case "research_park":
        load(6, "slots", Math.min(potential, a.orders), kind === "factory" ? 5 : 10);
        break;
      default:
        load(
          a.department === "health" || a.department === "safety"
            ? 1
            : a.department === "transport"
              ? 4
              : 5,
          "slots",
          potential,
        );
    }
  }
  for (const h of city.households) {
    h.serviced = false;
    h.water = false;
    if (h.home === "public") required(addresses[h.ward]).occupiedPublic++;
    else if (h.home === "market") required(addresses[h.ward]).occupiedMarket++;
  }
  for (const w of city.wards) {
    const at = required(addresses[w.id]);
    let remaining = required(connectors[w.id]);
    let ordinary = required(flats[w.id]);
    function homes(tier: number | "vacant", supported: number, market: number) {
      const supply = Math.min(supported, remaining);
      remaining -= supply;
      request(tier, w.id, supply, 1, (n) => {
        at.poweredPublic += n;
      });
      const connected = Math.min(remaining, market);
      remaining -= connected;
      const single = Math.min(ordinary, connected);
      ordinary -= single;
      request(tier, w.id, single, 1, (n) => {
        at.poweredMarket += n;
      });
      request(tier, w.id, connected - single, 2, (n) => {
        at.poweredMarket += n;
      });
    }
    homes(2, at.occupiedPublic, at.occupiedMarket);
    homes("vacant", w.supported - at.occupiedPublic, w.market - at.occupiedMarket);
  }
  for (const tier of tiers) {
    for (const [ward, loads] of tier.entries()) {
      for (const load of loads) {
        load.received = Math.min(load.quantity, Math.floor(required(backup[ward]) / load.weight));
        const local = load.received * load.weight;
        backup[ward] = required(backup[ward]) - local;
        grid.backup += local;
        grid.requested += load.quantity * load.weight - local;
      }
    }
  }
  // The commercial customer can trigger imports but never consume ward
  // emergency backup. Give it a separate priority between school and transit.
  const contract = activeTerms(city, world.year);
  if (contract?.type === "compute") {
    grid.tiers.splice(4, 0, tierLoads());
    grid.requested += contract.units;
    request(4, 0, contract.units, 1, (delivered) => {
      city.ledger.privateRevenue = delivered * contract.price;
    });
  }
  return grid;
}

const BLOCK = 40;
function trade(grids: Grid[]) {
  const buyers = grids.filter((g) => g.city.active.some((o) => o.id === "power_order"));
  const sellers = grids.filter((g) => g.city.active.some((o) => o.id === "power_offer"));
  const shortage = (g: Grid) => g.requested - g.available - g.imported;
  const surplus = (g: Grid) => g.available - g.requested - g.sold;
  const tie = (a: Grid, b: Grid) => a.rank - b.rank || a.city.id - b.city.id;
  for (let round = 0; round < 3; round++) {
    buyers.sort((a, b) => shortage(b) - shortage(a) || tie(a, b));
    for (const buyer of buyers) {
      if (shortage(buyer) < BLOCK || buyer.imported + BLOCK > buyer.intertie) continue;
      sellers.sort((a, b) => surplus(b) - surplus(a) || tie(a, b));
      const seller = sellers.find(
        (s) => surplus(s) >= BLOCK && s.sold + BLOCK <= Math.min(s.intertie, 3 * BLOCK),
      );
      if (!seller) return;
      buyer.imported += BLOCK;
      seller.sold += BLOCK;
      buyer.city.ledger.imports += CREDIT;
      seller.city.ledger.exports += CREDIT;
    }
  }
}

function allocate(tier: Load[][], year: number, supply: number, full: boolean) {
  let left = supply;
  if (full) {
    for (const loads of tier)
      for (const load of loads) {
        left -= (load.quantity - load.received) * load.weight;
        load.received = load.quantity;
      }
  } else {
    const cursor = [0, 0, 0, 0];
    let changed = true;
    while (left > 0 && changed) {
      changed = false;
      for (let i = 0; i < 4 && left; i++) {
        const ward = (year + i) % 4;
        const loads = required(tier[ward]);
        while (required(cursor[ward]) < loads.length) {
          const load = required(loads[required(cursor[ward])]);
          if (load.received < load.quantity && left >= load.weight) {
            load.received++;
            left -= load.weight;
            changed = true;
            break;
          }
          cursor[ward] = required(cursor[ward]) + 1;
        }
      }
    }
  }
  for (const loads of tier) for (const load of loads) load.deliver(load.received);
  return left;
}

function power(grid: Grid, year: number) {
  const { city, requested, backup, available, sold, imported } = grid;
  let left = available + imported - sold;
  const full = left >= requested;
  for (const tier of grid.tiers) left = allocate(tier, year, left, full);
  city.ledger.demand = requested + backup;
  city.ledger.power = available + imported - sold - left + backup;
  // A stranded import left over after tower pairing cannot reduce local generation below zero.
  let generated = Math.max(0, available - left);
  for (const plant of [...grid.solar, ...grid.gas]) {
    plant.used = Math.min(plant.potential, generated);
    generated -= plant.used;
  }
  for (const a of city.assets) {
    const at = required(grid.addresses[a.ward]);
    if (a.kind === "waterworks") at.water += a.slots;
    if (a.kind === "sewers") at.sewers += a.slots;
  }

  // Check spare generation separately, so a promise to a future tenant
  // cannot trigger imports or create fuel consumption this year.
  let standby = 0;
  for (const [ward, loads] of grid.vacancies.entries()) {
    const at = required(grid.addresses[ward]);
    const occupied = at.occupiedPublic + at.occupiedMarket;
    let rooms = Math.max(0, Math.min(at.water + at.delivery, at.sewers) - occupied);
    let spare = required(grid.backupLeft[ward]);
    for (const load of loads) {
      load.quantity = Math.min(load.quantity, rooms);
      rooms -= load.quantity;
      load.received = Math.min(load.quantity, Math.floor(spare / load.weight));
      spare -= load.received * load.weight;
      standby += (load.quantity - load.received) * load.weight;
    }
  }
  allocate(grid.vacancies, year, left, left >= standby);
}

function connect(grid: Grid, w: Ward, water: number) {
  const at = required(grid.addresses[w.id]);
  grid.city.ledger.water += water;
  let sanitary = Math.min(at.sewers, water);
  w.servicedPublic = 0;
  w.servicedMarket = 0;
  const serve = (key: "Public" | "Market", count: number) => {
    const seats = Math.min(count, sanitary);
    const served = Math.min(seats, at[`powered${key}`]);
    w[`serviced${key}`] += served;
    at[`powered${key}`] -= served;
    sanitary -= seats;
  };
  serve("Public", at.occupiedPublic);
  serve("Market", at.occupiedMarket);
  serve("Public", at.poweredPublic);
  serve("Market", at.poweredMarket);
  const all = at.occupiedPublic + at.occupiedMarket;
  const everyone =
    w.servicedPublic >= at.occupiedPublic && w.servicedMarket >= at.occupiedMarket && water >= all;
  const housed: Household[] = [];
  for (const h of grid.city.households) {
    if (h.ward !== w.id || h.home === "none") continue;
    if (everyone) {
      h.water = true;
      h.serviced = true;
    } else housed.push(h);
  }
  housed.sort((a, b) => a.id - b.id);
  let supported = 0;
  let market = 0;
  for (const h of housed) {
    if (h.home === "public") {
      h.water = supported < water;
      h.serviced = supported++ < w.servicedPublic;
    } else {
      h.water = at.occupiedPublic + market < water;
      h.serviced = market++ < w.servicedMarket;
    }
  }
}

export function dispatch(world: World) {
  const grids = world.cities.map((city) => prepareGrid(world, city));
  trade(grids);
  const claims: number[] = [];
  const reserves: number[] = [];
  const delivered: number[] = [];
  for (const grid of grids) {
    power(grid, world.year);
    neighbourhood(grid.city);
    for (const at of grid.addresses) {
      const occupied = at.occupiedPublic + at.occupiedMarket;
      const vacant =
        Math.max(0, at.poweredPublic - at.occupiedPublic) +
        Math.max(0, at.poweredMarket - at.occupiedMarket);
      const local = Math.min(at.delivery, occupied + vacant);
      const demand = Math.min(at.water, Math.max(0, occupied - local));
      delivered.push(local);
      claims.push(demand);
      reserves.push(Math.min(at.water, occupied + vacant - local) - demand);
    }
  }
  let basin = 1120 * grids.length;
  function ration(requests: number[]) {
    const total = requests.reduce((sum, count) => sum + count, 0);
    const supply = Math.min(total, basin);
    basin -= supply;
    return total === supply ? requests : split(supply, requests);
  }
  const drinking = ration(claims);
  const standby = ration(reserves);
  let index = 0;
  for (const grid of grids) {
    grid.city.ledger.water = 0;
    for (const w of grid.city.wards) {
      connect(
        grid,
        w,
        required(delivered[index]) + required(drinking[index]) + required(standby[index]),
      );
      index++;
    }
  }
}

export function exposure(world: World) {
  const pollution = world.cities.map((city) => city.wards.map(() => ({ source: 0, parks: 0 })));
  const emissions = world.cities.map(() => 0);
  for (const city of world.cities) {
    const conditions: Record<string, number> = {};
    for (const a of city.assets) {
      const ward = required(city.wards[a.ward]);
      const local = required(required(pollution[city.id])[a.ward]);
      const raw =
        a.kind === "factory"
          ? Math.ceil(a.filled / 5)
          : a.kind === "gas_plant"
            ? Math.ceil(a.used / 20)
            : 0;
      const amount = a.retrofit ? Math.ceil(raw / 2) : raw;
      emissions[city.id] = required(emissions[city.id]) + amount;
      // Industrial emissions disperse farther from housing. The actual
      // production, not the adjusted residential dose, reaches the region.
      local.source +=
        amount && a.site && a.cell
          ? Math.ceil((amount * (12 - housingDistance(city, a))) / 10)
          : amount;
      if (a.site && a.cell) {
        const trips = a.filled + a.used;
        if (trips > 0) ward.traffic += Math.ceil((trips * a.access) / 100);
      }
      if (a.kind === "park" && a.slots > 0) local.parks++;
      if (a.kind === "arena") ward.traffic += a.used;
      a.condition = Math.max(0, a.condition - a.wear);
      if (a.group === a.id) conditions[a.id] = a.condition;
    }
    for (const a of city.assets) if (a.group) a.condition = required(conditions[a.group]);
  }
  for (const city of world.cities) {
    const burden = world.cities.reduce(
      (n, source) =>
        n +
        required(emissions[source.id]) *
          (source === city ? 100 : connection(source.location, city.location).airWeight),
      0,
    );
    const background = Math.floor(burden / (800 * world.cities.length));
    const local = required(pollution[city.id]);
    for (const ward of city.wards) {
      const { source, parks } = required(local[ward.id]);
      const adjacent =
        required(local[(ward.id + 3) % 4]).source + required(local[(ward.id + 1) % 4]).source;
      ward.air = source + background + Math.floor(adjacent / 8);
      ward.noise = Math.max(0, Math.floor(ward.traffic / 20) - 3 * parks);
      ward.clean = ward.air <= 70 && ward.noise <= 20;
    }
  }
}
