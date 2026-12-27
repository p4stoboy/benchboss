import { describe, expect, test } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { ledger } from "../src/finance";
import { migrate, resident } from "../src/migration";
import { type City, type World, required } from "../src/model";
import { coverage, demography, lifeTable } from "../src/population";
import { createWorld, residents, resolve } from "../src/resolve";
import { routes } from "../src/transport";

const seats = [mkSeatId(0), mkSeatId(1)];

function clear(world: World) {
  for (const city of world.cities) {
    city.ledger = ledger(city.cash, world.cities.length);
  }
}

function empty() {
  const world = createWorld(seats, "demography");
  world.pool = 0;
  world.year = 1;
  for (const city of world.cities) {
    city.households = [];
    for (const ward of city.wards) {
      ward.market = 0;
      ward.servicedMarket = 0;
      ward.supported = 0;
      ward.servicedPublic = 0;
      ward.accessible = false;
    }
  }
  return world;
}

function open(city: City, homes: number) {
  const ward = required(city.wards[0]);
  ward.supported = homes;
  ward.servicedPublic = homes;
  ward.accessible = true;
}
function family(world: World, city: City, ages: number[]) {
  const h = {
    id: world.nextId++,
    members: ages.map((age) => resident(world, age)),
    ward: 0,
    home: "public" as const,
    tenure: 0,
    serviced: true,
    water: true,
    income: 900,
    rent: 200,
    gap: 0,
    stress: false,
    affordable: true,
  };
  city.households.push(h);
  return h;
}

function offers(...scores: number[]) {
  return scores.map((score) => Array.from({ length: 4 }, () => Array(12).fill(score) as number[]));
}

describe("resident settlement", () => {
  test("each starting city has the same age and skill mix and no duplicate residents", () => {
    const world = createWorld(seats, "mix");
    const counts = world.cities.map((c) => {
      const skills = [0, 0, 0];
      const ages = Array(101).fill(0) as number[];
      expect(c.households.every((h) => h.members.some((p) => p.age >= 18))).toBe(true);
      for (const h of c.households) {
        for (const p of h.members) {
          ages[p.age] = (ages[p.age] ?? 0) + 1;
          if (p.age >= 18 && p.age < 65) skills[p.skill] = (skills[p.skill] ?? 0) + 1;
        }
      }
      return { skills, ages };
    });
    expect(counts[0]).toEqual(counts[1]);
    const ids = world.cities
      .flatMap((c) => c.households.flatMap((h) => h.members.map((p) => p.id)))
      .sort((a, b) => a - b);
    expect(ids.every((id, i) => i === 0 || id !== ids[i - 1])).toBe(true);
  });

  test("every yearly receipt reconciles to the rosters through decade replenishment", () => {
    const w = createWorld(seats, "people-audit");
    let total = w.pool + w.cities.reduce((n, c) => n + residents(c), 0);
    for (let turn = 0; turn < 3; turn++) {
      const rows = resolve(
        w,
        seats.map(() => ({ kind: "caretaker" })),
      );
      for (const year of rows.filter((row) => row.city === 0).map((row) => row.year)) {
        const receipts = rows.filter((row) => row.year === year);
        const first = required(receipts[0]);
        total += receipts.reduce((n, r) => n + r.ledger.births - r.ledger.deaths, 0);
        if (year % 10 === 0) total += 200 * w.cities.length;
        expect(receipts.reduce((n, r) => n + r.people, first.pool)).toBe(total);
        for (const { city, ledger, people } of receipts) {
          expect(ledger.ageBands.reduce((sum, n) => sum + n, 0)).toBe(people);
          expect(ledger.deathBands.reduce((sum, n) => sum + n, 0)).toBe(ledger.deaths);
          expect(receipts.reduce((n, r) => n + required(r.ledger.direct[city]), 0)).toBe(
            ledger.incoming,
          );
        }
      }
      const ids = w.cities
        .flatMap((c) => c.households.flatMap((h) => [h.id, ...h.members.map((p) => p.id)]))
        .sort((a, b) => a - b);
      expect(ids.every((id, i) => i === 0 || id !== ids[i - 1])).toBe(true);
      for (const city of w.cities) {
        expect(
          city.households.every(
            (h) => h.members.length > 0 && h.members.filter((p) => p.absent).length <= 1,
          ),
        ).toBe(true);
        for (const ward of city.wards) {
          const families = city.households.filter((h) => h.ward === ward.id);
          expect(families.filter((h) => h.home === "market").length).toBeLessThanOrEqual(
            ward.market,
          );
          expect(families.filter((h) => h.home === "public").length).toBeLessThanOrEqual(
            ward.supported,
          );
        }
      }
    }
  });
  test("a household can move in consecutive years with no pact or outside supply", () => {
    const w = empty();
    const a = required(w.cities[0]);
    const b = required(w.cities[1]);
    open(a, 1);
    open(b, 1);
    const h = family(w, a, [30, 12, 0]);
    required(h.members[0]).skill = 2;
    const before = h.members.map((p) => [p.id, p.skill, p.school]);
    const leavers = migrate(w, offers(60, 90), routes(w));
    expect(leavers[0]).toBe(2);
    expect(b.ledger.incoming).toBe(3);
    expect(a.ledger.direct[b.id]).toBe(3);
    expect(w.pool).toBe(0);
    w.year++;
    clear(w);
    migrate(w, offers(90, 60), routes(w));
    expect(b.ledger.outgoing).toBe(3);
    expect(a.households[0]?.members.map((p) => [p.id, p.skill, p.school])).toEqual(before);
    expect(w.pool).toBe(0);
  });

  test("contested addresses are allocated once and freshly vacated homes wait until next year", () => {
    const w = empty();
    const a = required(w.cities[0]);
    const b = required(w.cities[1]);
    open(a, 2);
    open(b, 1);
    family(w, a, [45]);
    family(w, a, [42]);
    w.pool = 30;
    migrate(w, offers(60, 90), routes(w));
    expect(b.households).toHaveLength(1);
    expect(a.households).toHaveLength(1);
    expect(a.ledger.blocked).toBe(1);
    expect(w.pool).toBe(30);
  });

  test("departures replenish the outside only after admissions have finished", () => {
    const w = empty();
    const a = required(w.cities[0]);
    const b = required(w.cities[1]);
    open(a, 1);
    open(b, 1);
    family(w, a, [55]);
    // The family has no income and cannot afford the market vacancy.
    const ward = required(b.wards[0]);
    ward.market = 1;
    ward.servicedMarket = 1;
    ward.servicedPublic = 0;
    ward.supported = 0;
    required(a.households[0]).income = 0;
    const ids = w.nextId;
    migrate(w, offers(20, 80), routes(w));
    expect(w.pool).toBe(1);
    expect(w.nextId).toBe(ids);
    clear(w);
    w.year++;
    migrate(w, offers(20, 80), routes(w));
    expect(w.pool).toBe(0);
    expect(residents(b)).toBe(1);
    expect(b.households[0]?.members[0]?.job).toBe(-1);
  });

  test("decade additions roll only on entry and one city can admit the entire pool", () => {
    const w = empty();
    const originalIds = w.nextId;
    for (let year = 1; year < 100; year++) {
      w.year = year;
      clear(w);
      migrate(w, offers(100, 100), routes(w));
      expect(w.pool).toBe(Math.floor(year / 10) * 200 * w.cities.length);
      expect(w.nextId).toBe(originalIds);
    }
    w.year = 100;
    const city = required(w.cities[0]);
    open(city, 10000);
    const expected = w.pool + 200 * w.cities.length;
    migrate(w, offers(100, 100), routes(w));
    expect(city.ledger.arrivals).toBe(expected);
    expect(residents(city)).toBe(expected);
    expect(w.pool).toBe(0);
    expect(city.households.every((h) => h.members.length >= 1 && h.members.length <= 4)).toBe(true);
  });

  test("when an adult dies the orphan keeps their home and cannot leave", () => {
    const w = empty();
    const c = required(w.cities[0]);
    open(c, 1);
    open(required(w.cities[1]), 1);
    const h = family(w, c, [100, 10]);
    const child = required(h.members[1]);
    child.educated = true;
    const before = child.school;
    demography(w, routes(w));
    expect(c.ledger.deaths).toBe(1);
    expect(child.school).toBe(before + 1);
    expect(child.age).toBe(11);
    expect(c.households[0]?.members).toEqual([child]);
    expect(c.ledger.outgoing + c.ledger.departures).toBe(0);
  });

  test("an opening worker retires once and unmet care reserves just one adult next year", () => {
    const w = empty();
    const c = required(w.cities[0]);
    open(c, 1);
    const h = family(w, c, [64, 46, 52, 3, 1]);
    for (const p of h.members) {
      if (p.age >= 18) {
        p.job = c.id;
        p.wage = 1000;
      }
      p.treated = true;
      p.safe = true;
      p.mobile = true;
    }
    const retiree = required(h.members[0]);
    const trainee = required(h.members[1]);
    trainee.trained = true;
    demography(w, routes(w));
    expect(retiree.age).toBe(65);
    expect(retiree.job).toBe(-1);
    expect(trainee.skill).toBe(1);
    expect(h.members.filter((p) => p.absent)).toHaveLength(1);
    expect(c.ratings[1]).toBe(10000);
  });

  test("newborns stay age zero and are counted once regardless of migration", () => {
    const w = empty();
    const c = required(w.cities[0]);
    open(c, 1000);
    for (let i = 0; i < 1000; i++) {
      const h = family(w, c, [30, 32]);
      for (const p of h.members) {
        p.job = c.id;
        p.wage = 1200;
        p.safe = true;
        p.treated = true;
        p.mobile = true;
      }
    }
    const before = residents(c);
    demography(w, routes(w));
    const babies = c.households.flatMap((h) => h.members).filter((p) => p.age === 0);
    expect(babies.length).toBeGreaterThan(0);
    expect(babies.length).toBe(c.ledger.births);
    expect(residents(c)).toBe(before + c.ledger.births - c.ledger.deaths);
    expect(babies.every((p) => p.job === -1 && p.school === 0)).toBe(true);
    expect(c.households.every((h) => h.members.filter((p) => p.age === 0).length <= 1)).toBe(true);
  });

  test("welcome improves an eligible destination without creating housing or rerolling people", () => {
    const w = empty();
    const c = required(w.cities[0]);
    w.pool = 1;
    c.active = [{ id: "welcome", ward: "Centre" }];
    const id = w.nextId;
    migrate(w, offers(49, 49), routes(w));
    expect(w.nextId).toBe(id);
    open(c, 1);
    clear(w);
    migrate(w, offers(49, 49), routes(w));
    expect(c.ledger.arrivals).toBe(1);
    expect(w.pool).toBe(0);
  });

  test("new residents of an empty city start service and scoring only next year", () => {
    const w = empty();
    const c = required(w.cities[0]);
    open(c, 10);
    w.pool = 1;
    demography(w, routes(w));
    expect(residents(c)).toBe(1);
    expect(c.score).toBe(0);
    expect(c.ratings.every((x) => x === 0)).toBe(true);
  });
});

describe("annual assessment", () => {
  test("empty wards do not drag down service but deprivation in a populated ward does", () => {
    expect(coverage([100, 0], [100, 0])).toBe(10000);
    expect(coverage([0, 0], [0, 0])).toBe(0);
    expect(coverage([100, 0], [100, 100])).toBeLessThan(coverage([50, 50], [100, 100]));
  });
  test("better elder care improves survival after retirement without altering youth risk", () => {
    const low = lifeTable(90, 20, 80, 90);
    const high = lifeTable(90, 100, 80, 90);
    expect(high.risk.slice(0, 65)).toEqual(low.risk.slice(0, 65));
    expect(high.expectancy).toBeGreaterThan(low.expectancy);
    expect(high.risk[80]).toBeLessThan(required(low.risk[80]));
    expect(high.risk[100]).toBe(10000);
  });
});
