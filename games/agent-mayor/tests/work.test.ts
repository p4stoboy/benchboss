import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { CATALOG } from "../src/catalog";
import { closeAccounts } from "../src/finance";
import { asset } from "../src/infrastructure";
import { resident } from "../src/migration";
import { CREDIT, type City, type Household, type Person, required } from "../src/model";
import { createWorld } from "../src/resolve";
import { forecast, serve } from "../src/services";
import { copyRoutes, journey, routes } from "../src/transport";
import { accounts, demand, work } from "../src/work";

// Start with no assets, market participants or transport. Each fixture
// introduces just the constraints it exercises.
function fixture(size = 2) {
  const world = createWorld(
    Array.from({ length: size }, (_, i) => mkSeatId(i)),
    "work",
  );
  world.year = 1;
  for (const c of world.cities) {
    c.households = [];
    c.assets = [];
  }
  const home = (city: City, ward: number, ...members: Person[]) => {
    const h: Household = {
      id: world.nextId++,
      ward,
      members,
      home: "market",
      tenure: 0,
      serviced: true,
      water: true,
      income: 0,
      rent: 0,
      gap: 0,
      stress: false,
      affordable: false,
    };
    city.households.push(h);
    return h;
  };
  const add = (city: City, kind: string, ward: number, slots: number, to = -1) => {
    const a = asset(`a${city.assets.length}`, kind, ward, to);
    a.slots = slots;
    a.potential = slots;
    city.assets.push(a);
    return a;
  };
  const link = (from: City, to: City, service?: "clinic" | "school", hold = CREDIT) => {
    if (service === undefined) {
      const station = add(from, "station", 0, 1);
      const pact = add(from, "rail_pact", 0, 10);
      pact.station = station.id;
      pact.partner = to.id;
    }
    from.pacts.push({
      id: `p${to.id}`,
      kind: service ? "care_pact" : "rail_pact",
      service,
      partner: to.id,
      station: "",
      start: 1,
      end: 5,
      hold,
    });
  };
  return { world, a: required(world.cities[0]), b: required(world.cities[1]), home, add, link };
}

describe("Hiring and production", () => {
  it("commuters consume a real terminal seat, pay home income tax and pay the host levy once", () => {
    const { world, a, b, home, add, link } = fixture();
    const workers = [resident(world, 35, 2), resident(world, 42, 2)];
    home(a, 0, ...workers);
    const office = add(b, "office", 0, 10);
    link(a, b);
    link(b, a);
    a.incomeTax = 12;
    b.incomeTax = 8;
    const network = routes(world);
    demand(world);
    work(world, network);
    accounts(world);
    const commuter = required(workers.find((p) => p.job === b.id));
    expect(journey(network, 0, 0, 1, 0)).toBeUndefined();
    expect(commuter.commuteFare).toBeGreaterThan(0);
    expect(a.ledger.incomeTax).toBe(Math.floor((commuter.wage * a.incomeTax) / 100));
    expect(b.ledger.incomeTax).toBe(0);
    expect(a.ledger.levies).toBe(0);
    expect(b.ledger.levies).toBe(b.levy);
    expect(a.ledger.commuters).toBe(1);
    expect(b.ledger.jobs).toBe(1);
    expect(office.filled).toBe(1);
    const noFares = structuredClone(a);
    noFares.ledger.commuters = 0;
    noFares.ledger.railFares = 0;
    closeAccounts(noFares, world.year);
    closeAccounts(a, world.year);
    closeAccounts(b, world.year);
    // This trip has no feeder. Every cent the worker spends on rail
    // reaches the home operator, never the employer's city.
    expect(a.ledger.railFares).toBe(commuter.commuteFare);
    expect(a.cash - noFares.cash).toBe(commuter.commuteFare);
    expect(b.ledger.railFares).toBe(0);
  });

  it("keeps absent, already employed and underqualified workers out of skilled vacancies", () => {
    const { world, a, home, add } = fixture();
    const crew = resident(world, 33, 1);
    crew.job = a.id;
    crew.wage = 700;
    const absent = resident(world, 32, 1);
    absent.absent = true;
    const trainee = resident(world, 28);
    home(a, 0, crew, absent, trainee);
    const office = add(a, "office", 0, 20);
    const college = add(a, "college", 0, 2);
    demand(world);
    work(world, routes(world));
    serve(world, routes(world));
    expect(office.filled).toBe(0);
    expect(crew.wage).toBe(700);
    expect(absent.job).toBe(-1);
    expect(trainee.skill).toBe(0);
    expect(trainee.job).toBe(-1);
    expect(college.used).toBe(2);
  });

  it("loses stranded orders, reacts to unfilled vacancies and never charges a levy for lost output", () => {
    const { world, a, home, add } = fixture();
    for (let i = 0; i < 4; i++) home(a, 0, resident(world, 32));
    const open = add(a, "shops", 0, 10);
    const dark = add(a, "shops", 0, 10);
    dark.slots = 0;
    a.spending = 8000;
    demand(world);
    work(world, routes(world));
    expect(dark.orders).toBeGreaterThan(0);
    expect(dark.filled).toBe(0);
    expect(dark.sales).toBe(0);
    expect(open.filled).toBe(open.orders);
    expect(a.ledger.levies).toBe(open.filled * a.levy);
    const wage = open.wage;
    a.spending = 20000;
    demand(world);
    work(world, routes(world));
    expect(open.posts).toBeGreaterThan(open.filled);
    demand(world);
    expect(open.wage).toBeGreaterThan(wage);
  });

  it("limits rebates to net new jobs even when two factories compete for the same employees", () => {
    for (const baseline of [0, 3, 6, 9]) {
      const { world, a, home, add } = fixture();
      for (let i = 0; i < 6; i++) home(a, 0, resident(world, 28));
      a.baseline = baseline;
      a.active = a.orders = [{ id: "industry_subsidy", ward: "Centre" }];
      add(a, "factory", 0, 3);
      add(a, "factory", 0, 3);
      demand(world);
      work(world, routes(world));
      expect(a.factories).toBe(6);
      expect(a.ledger.programs).toBe(Math.max(0, 6 - baseline) * a.levy);
      expect(a.ledger.levies).toBe(6 * a.levy);
    }
  });

  it("requires actual baseline hires in the funded ward before hiring against a rebate", () => {
    for (const scenario of ["short", "funded", "unfunded", "elsewhere"]) {
      const { world, a, home, add } = fixture();
      a.levy = 150;
      a.baseline = 1;
      a.orders = [{ id: "industry_subsidy", ward: "Centre" }];
      if (scenario !== "unfunded") a.active = a.orders;
      for (let n = 0; n < 3; n++) home(a, 0, resident(world, 28));
      const conditional = add(a, "factory", 0, 3);
      if (scenario !== "short") {
        const ward = scenario === "elsewhere" ? 1 : 0;
        if (ward) home(a, ward, resident(world, 28));
        add(a, "factory", ward, 1);
      }
      demand(world);
      // The higher offer attracts workers first, but needs the levy rebated to break even.
      conditional.wage = 1125;
      work(world, routes(world));
      expect(conditional.filled).toBe(scenario === "funded" ? 2 : 0);
      if (scenario !== "funded") expect(conditional.posts).toBe(0);
      expect(conditional.surplus).toBeGreaterThanOrEqual(0);
      expect(a.ledger.programs).toBe(conditional.filled * a.levy);
    }
  });

  it("reserves the limited annual rebate for marginal hires before profitable ones", () => {
    const { world, a, home, add } = fixture();
    a.levy = 150;
    a.baseline = 1;
    a.active = a.orders = [{ id: "industry_subsidy", ward: "Centre" }];
    const budget = required(CATALOG.industry_subsidy).price * CREDIT;
    const limit = Math.floor(budget / a.levy);
    const regular = add(a, "factory", 0, 5);
    // Leave one funded hire for the second site. Giving the first regular
    // factory a rebate ahead of that hire would strand the second site.
    const contingent = [add(a, "factory", 0, limit - 1), add(a, "factory", 0, limit)];
    for (let i = 0; i < limit + 10; i++) home(a, 0, resident(world, 28));
    demand(world);
    regular.orders = regular.slots;
    for (const factory of contingent) {
      factory.orders = factory.slots;
      factory.wage = 1125;
    }
    work(world, routes(world));
    expect(regular.filled).toBe(regular.slots);
    expect(contingent.reduce((n, f) => n + f.filled, 0)).toBe(limit);
    expect(contingent.every((f) => f.filled > 0 && f.surplus >= 0)).toBeTrue();
    expect(contingent.every((f) => f.posts === f.filled)).toBeTrue();
    expect(a.ledger.programs).toBeLessThanOrEqual(budget);
    expect(a.ledger.programs).toBe(limit * a.levy);
    expect(a.ledger.obligations).toBe(a.ledger.programs);
  });

  it("consolidates staffed output at one yard and trucks only the winning off-site loads", () => {
    for (const reverse of [false, true]) {
      const { world, a, b, home, add } = fixture();
      for (const city of [a, b]) city.active = [{ id: "export_bid" }];
      // No individual factory can beat the rival bid of four. Load both
      // local units first, then the three from ward 3 in one vehicle.
      for (const [ward, jobs] of [
        [3, 2],
        [3, 1],
        [1, 4],
        [0, 2],
      ] as const) {
        add(a, "factory", ward, jobs);
        for (let i = 0; i < jobs; i++) home(a, ward, resident(world, 25));
      }
      const small = add(a, "freight_yard", 1, 3);
      const winner = add(a, "freight_yard", 0, 5);
      const equal = add(a, "freight_yard", 3, 5);
      const rival = add(b, "freight_yard", 1, 4);
      add(b, "factory", 0, 4);
      for (let i = 0; i < 4; i++) home(b, 0, resident(world, 25));
      if (reverse) a.assets.reverse();
      demand(world);
      work(world, routes(world));
      expect(a.wins).toBe(1);
      expect([small.used, winner.used, equal.used, rival.used]).toEqual([0, 5, 0, 0]);
      expect(a.wards.map((w) => w.traffic)).toEqual([0, 0, 0, 1]);
      expect(b.wards.every((w) => w.traffic === 0)).toBeTrue();
      expect(a.factories).toBe(9);
      expect(a.ledger.levies).toBe(9 * a.levy);
    }
  });

  it("cannot pool yard slots, unstaffed posts or production across the city", () => {
    const { world, a, home, add } = fixture();
    a.active = [{ id: "export_bid" }];
    const first = add(a, "freight_yard", 0, 8);
    const second = add(a, "freight_yard", 0, 8);
    add(a, "factory", 0, 5);
    add(a, "factory", 1, 5);
    add(a, "factory", 2, 5);
    for (let i = 0; i < 5; i++) home(a, 2, resident(world, 25));
    home(a, 0, resident(world, 25));
    demand(world);
    work(world, routes(world));
    expect(a.factories).toBe(6);
    expect(first.used).toBe(1);
    expect(second.used).toBe(0);
    expect(a.wards.every((w) => w.traffic === 0)).toBeTrue();
  });

  it("leaves a disputed export award open and resolves a clear winner without double production", () => {
    for (const tied of [true, false]) {
      const { world, a, b, home, add } = fixture();
      for (const city of [a, b]) {
        for (let i = 0; i < 4; i++) home(city, 0, resident(world, 25));
        city.active = [{ id: "export_bid" }];
        add(city, "factory", 0, 4);
        add(city, "freight_yard", 1, tied || city === a ? 4 : 2);
      }
      demand(world);
      work(world, routes(world));
      expect(a.wins).toBe(tied ? 0 : 1);
      expect(b.wins).toBe(0);
      expect(a.ledger.awards > 0).toBe(!tied);
      expect(a.ledger.levies).toBe(b.ledger.levies);
      expect(a.factories).toBe(b.factories);
      expect(required(a.wards[0]).traffic > 0).toBe(!tied);
    }
  });
});

describe("Household accounts", () => {
  it("reconciles fractional payroll cents at the city boundary including mixed wages", () => {
    for (const tax of [8, 10, 12]) {
      const { world, a, home } = fixture();
      a.incomeTax = tax;
      const workers = Array.from({ length: 101 }, (_, i) => {
        const p = resident(world, 34, 1);
        p.job = 0;
        p.wage = 795 + 13 * i;
        home(a, 0, p);
        return p;
      });
      accounts(world);
      const gross = workers.reduce((sum, p) => sum + p.wage, 0);
      expect(a.ledger.incomeTax).toBe(Math.floor((gross * tax) / 100));
      expect(workers.reduce((sum, p) => sum + p.tax, 0)).toBe(a.ledger.incomeTax);
      expect(a.households.reduce((sum, h) => sum + h.income, 0) + a.ledger.incomeTax).toBe(gross);
    }
  });
  it("pays aid only from funded holds while preserving eligible claims under austerity", () => {
    let fundedCost = 0;
    for (const funded of [true, false]) {
      const { world, a, home } = fixture();
      const p = resident(world, 30);
      p.job = 0;
      p.wage = 1000;
      p.fare = p.commuteFare = 100;
      const tenant = home(a, 0, p);
      const unemployed = home(a, 1, resident(world, 22));
      tenant.gap = 500; // Back in work. Only rent aid is now due here.
      a.incomeTax = 12;
      a.propertyTax = 50;
      a.orders = [{ id: "rent_aid", ward: "Centre" }, { id: "welfare" }];
      a.active = funded ? a.orders : [];
      accounts(world);
      expect(tenant.affordable).toBe(funded);
      expect(tenant.rent).toBe(funded ? 308 : 325);
      expect(tenant.income).toBe(p.wage - p.tax);
      expect(unemployed.income > 0).toBe(funded);
      expect(unemployed.gap).toBeGreaterThan(0);
      if (funded) fundedCost = unemployed.income + 325 - tenant.rent;
      expect(a.ledger.programs).toBe(funded ? fundedCost : 0);
      expect(a.ledger.obligations).toBe(fundedCost);
      expect(a.ledger.incomeTax).toBe(120);
      expect(a.ledger.propertyTax).toBe(100);
      expect(p.wage - p.tax - p.commuteFare).toBe(780);
    }
  });
  it("uses this year's rent, fares and dependents even when the previous gap is zero", () => {
    const { world, a, b, home } = fixture();
    const family = (city: City) => {
      const parent = resident(world, 32);
      parent.job = city.id;
      parent.wage = 1100;
      const child = resident(world, 8);
      child.fare = 100;
      city.propertyTax = 50;
      return home(city, 0, parent, child);
    };
    const recipient = family(a);
    const control = family(b);
    a.orders = a.active = [{ id: "welfare" }];
    accounts(world);
    expect(control.gap).toBeGreaterThan(0);
    expect(recipient.gap).toBe(0);
    expect(recipient.income - control.income).toBe(control.gap);
    expect(a.ledger.programs).toBe(control.gap);
    expect(a.ledger.propertyTax).toBe(b.ledger.propertyTax);
    expect(a.ledger.incomeTax).toBe(b.ledger.incomeTax);
  });
  it("reassesses supported rent after paying benefits and records the residual need", () => {
    const { world, a, b, home } = fixture();
    const supported = (city: City) => {
      const worker = resident(world, 30);
      worker.job = city.id;
      worker.wage = 600;
      const h = home(city, 0, worker);
      h.home = "public";
      return h;
    };
    const recipient = supported(a);
    const control = supported(b);
    a.active = a.orders = [{ id: "welfare" }, { id: "rent_aid", ward: "Centre" }];
    accounts(world);
    expect(control.gap).toBeGreaterThan(0);
    expect(recipient.income - control.income).toBe(control.gap);
    expect(recipient.rent).toBeGreaterThan(control.rent);
    expect(recipient.gap).toBe(recipient.rent - control.rent);
    expect(a.ledger.programs).toBe(control.gap);
    expect(a.ledger.propertyTax).toBe(0);
  });
  it("spends a scarce welfare budget on the largest current deficits before smaller stale claims", () => {
    const { world, a, home } = fixture();
    const minor = home(a, 0, resident(world, 30));
    minor.home = "none";
    minor.gap = 10000;
    const claims = Array.from({ length: 600 }, () => home(a, 0, resident(world, 30)));
    a.households.reverse();
    a.active = a.orders = [{ id: "welfare" }];
    accounts(world);
    expect(minor.rent).toBe(0);
    expect(minor.income).toBe(0);
    expect(required(claims[0]).income).toBeGreaterThan(0);
    expect(required(claims.at(-1)).income).toBe(0);
    expect(a.ledger.programs).toBe(claims.reduce((total, h) => total + h.income, 0));
    expect(a.ledger.programs).toBe(a.ledger.obligations);
  });
});

describe("Service bookings", () => {
  it("reserves the last college seat for a local applicant regardless of skill", () => {
    for (const skill of [0, 1]) {
      const { world, a, home, add } = fixture();
      const visitor = resident(world, 33, 1 - skill);
      const local = resident(world, 21, skill);
      home(a, 1, visitor);
      home(a, 0, local);
      const bus = add(a, "bus", 1, 1, 0);
      const college = add(a, "college", 0, 1);
      serve(world, routes(world));
      expect(local.trained).toBeTrue();
      expect(visitor.trained).toBeFalse();
      expect(college.used).toBe(1);
      expect(bus.used).toBe(0);
      expect(visitor.fare).toBe(0);
    }
  });

  it("lets first qualifications and upgrades both win a reproducible college lottery", () => {
    const { world, a, home, add } = fixture();
    home(a, 0, resident(world, 18), resident(world, 64, 1));
    add(a, "college", 0, 1);
    const draw = (seed: number) => {
      const replay = structuredClone(world);
      replay.seed = seed;
      serve(replay, routes(replay));
      const city = required(replay.cities[0]);
      const winners = required(city.households[0]).members.filter((p) => p.trained);
      expect(winners).toHaveLength(1);
      expect(required(city.assets[0]).used).toBe(1);
      return required(winners[0]).skill;
    };
    const winners = Array.from({ length: 32 }, (_, seed) => draw(seed));
    expect(winners).toContain(0);
    expect(winners).toContain(1);
    expect(winners.map((_, seed) => draw(seed))).toEqual(winners);
  });

  it("leaves seats for reachable commuters after job fairs and excludes ineligible applicants", () => {
    const { world, a, home, add } = fixture();
    a.active = [{ id: "job_fair", ward: "Centre" }];
    const fair = resident(world, 25);
    const trained = resident(world, 30, 1);
    trained.trained = true;
    const early = resident(world, 20);
    early.school = 8;
    const ineligible = [early, resident(world, 17), resident(world, 65), resident(world, 38, 2)];
    home(a, 0, fair, trained, ...ineligible);
    const novice = resident(world, 20);
    novice.school = 9;
    const skilled = resident(world, 35, 1);
    home(a, 1, novice, skilled);
    const isolated = resident(world, 28);
    home(a, 2, isolated);
    const bus = add(a, "bus", 1, 2, 0);
    const college = add(a, "college", 0, 3);
    serve(world, routes(world));
    expect(fair.trained && trained.trained).toBeTrue();
    expect(ineligible.every((p) => !p.trained)).toBeTrue();
    expect(novice.trained && skilled.trained).toBeTrue();
    expect(isolated.trained).toBeFalse();
    expect(college.used).toBe(2);
    expect(bus.used).toBe(2);
  });

  it("reserves paired response crews and whole elder claims without taking a partial place", () => {
    const { world, a, home, add } = fixture();
    const older = resident(world, 85);
    home(a, 0, older);
    const elder = add(a, "elder_care", 0, 1);
    const fire = add(a, "fire_station", 0, 1);
    const patrol = add(a, "police_station", 1, 1);
    add(a, "dispatch", 0, 1);
    const bus = add(a, "bus", 1, 1, 0);
    serve(world, routes(world));
    expect(older.cared).toBe(false);
    expect(elder.used).toBe(0);
    expect(older.safe).toBe(true);
    expect(fire.used).toBe(1);
    expect(patrol.used).toBe(1);
    expect(bus.used).toBe(0);
  });

  it("serves locals before shuttle imports, shares spare places and settles only started blocks", () => {
    const { world, a, b, home, add, link } = fixture(3);
    const c = required(world.cities[2]);
    const local = resident(world, 40);
    home(a, 0, local);
    const clinic = add(a, "clinic", 0, 26);
    for (const city of [b, c]) {
      link(city, a, "clinic", city === b ? CREDIT / 4 : CREDIT);
      link(a, city, "clinic");
      for (let i = 0; i < 20; i++) home(city, 0, resident(world, 40));
    }
    serve(world, routes(world));
    const treated = (city: City) =>
      city.households.filter((h) => h.members.some((p) => p.treated)).length;
    expect(local.treated).toBe(true);
    expect(treated(b)).toBe(10);
    expect(treated(c)).toBe(15);
    expect(clinic.used).toBe(clinic.slots);
    expect(b.ledger.imports).toBe(CREDIT / 4);
    expect(c.ledger.imports).toBe(CREDIT / 2);
    expect(a.ledger.exports).toBe(b.ledger.imports + c.ledger.imports);
  });

  it("prevents exporting a temporary clinic or consuming a forecast in the real network", () => {
    const { world, a, b, home, add, link } = fixture();
    a.emergency = [{ id: "field_clinic", ward: "Centre" }];
    link(a, b, "clinic");
    link(b, a, "clinic");
    const local = resident(world, 7);
    const foreign = resident(world, 32);
    home(a, 0, local);
    home(b, 0, foreign);
    const school = add(a, "school", 1, 1);
    const bus = add(a, "bus", 0, 1, 1);
    const network = routes(world);
    const service = a.wards.map((w) => ({ pupils: Number(w.id === 0), seniors: 0, oldest: 0 }));
    expect(forecast(a, copyRoutes(network), service)).toBe(10000);
    expect(school.used).toBe(0);
    expect(bus.used).toBe(0);
    serve(world, network);
    expect(local.treated).toBe(true);
    expect(local.educated).toBe(true);
    expect(foreign.treated).toBe(false);
    expect(a.ledger.exports).toBe(0);
    expect(bus.used).toBe(1);
    expect(school.used).toBe(1);
  });
});
