import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { closingHappiness, residentExperience } from "../src/happiness";
import { resident } from "../src/migration";
import { required } from "../src/model";
import { createWorld } from "../src/resolve";

function family(ages: number[]) {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "happiness");
  const city = required(world.cities[0]);
  const home = required(city.households[0]);
  city.households = [home];
  home.home = "market";
  home.serviced = true;
  home.affordable = true;
  home.gap = 0;
  home.members = ages.map((age) => ({
    ...resident(world, age),
    treated: true,
    safe: true,
    mobile: true,
    culture: true,
    cared: age < 6 || age >= 65,
    educated: age >= 6 && age < 18,
    job: age >= 18 && age < 65 ? city.id : -1,
    wage: age >= 18 && age < 65 ? 800 : 0,
  }));
  const close = () => closingHappiness(city, residentExperience(city));
  return { world, city, home, close };
}

describe("resident happiness at close", () => {
  it("counts every age equally and uses the age when service was delivered", () => {
    const { city, home } = family([5, 17, 64, 80]);
    const served = residentExperience(city);
    for (const p of home.members) {
      p.age++;
      p.job = -1;
    }
    expect(closingHappiness(city, served)).toMatchObject({ score: 4, averageHappiness: 100 });
    expect(closingHappiness(city, residentExperience(city)).score).toBeLessThan(4);
  });

  it("uses the current residents, with no points bank or penalty for an empty city", () => {
    const { city, home, close } = family([11, 31]);
    expect(close().score).toBe(2);
    const served = residentExperience(city);
    home.members.pop();
    expect(closingHappiness(city, served)).toMatchObject({ score: 1, averageHappiness: 100 });
    city.households = [];
    expect(closingHappiness(city, served)).toMatchObject({ score: 0, averageHappiness: 0 });
  });

  it("counts births and movers for closing conditions without transferring their old services", () => {
    const { world, city, home } = family([30, 32]);
    const other = required(world.cities[1]);
    other.households = [];
    const origin = residentExperience(city);
    const destination = residentExperience(other);
    const moving = required(home.members.pop());
    const baby = resident(world, 0);
    home.members.push(baby);
    other.households.push({ ...home, members: [moving] });
    expect(closingHappiness(city, origin)).toMatchObject({ score: 1.3, averageHappiness: 65 });
    expect(closingHappiness(other, destination)).toMatchObject({
      score: 0.3,
      averageHappiness: 30,
    });
    expect(closingHappiness(other, residentExperience(other)).score).toBe(1);
  });

  it("keeps service and rent experience with each person when households merge", () => {
    const { city, home } = family([12, 30]);
    const second = {
      ...home,
      id: home.id + 1,
      members: [required(home.members.pop())],
      affordable: false,
      gap: 1,
    };
    city.households.push(second);
    const served = residentExperience(city);
    home.members.push(...second.members);
    city.households = [home];
    expect(closingHappiness(city, served)).toMatchObject({ score: 1.8, averageHappiness: 90 });
  });

  it("counts room for four while the fifth resident still benefits from everything else", () => {
    const { home, close } = family([4, 10, 22, 43, 70]);
    expect(close()).toMatchObject({ score: 4.9, averageHappiness: 98 });
    home.serviced = false;
    expect(close().score).toBe(4.4);
    home.home = "none";
    expect(close().score).toBe(3.5);
  });

  it("scores actual delivery and scales pay after tax and commuting", () => {
    const { city, home, close } = family([30]);
    const p = required(home.members[0]);
    for (const key of ["treated", "safe", "mobile", "culture"] as const) {
      p[key] = false;
      expect(close().score).toBe(0.9);
      p[key] = true;
    }
    p.tax = 150;
    p.commuteFare = 50;
    expect(close().averageHappiness).toBe(95);
    p.job = -1;
    expect(close().averageHappiness).toBe(90);
    const ward = required(city.wards[home.ward]);
    ward.air = 70;
    ward.noise = 20;
    expect(close().averageHappiness).toBe(85);
  });

  it("preserves a single-point margin even when displayed happiness rounds to a tie", () => {
    const { city, world } = family([]);
    const homes = Array.from({ length: 3000 }, (_, i) => ({
      ...required(city.households[0]),
      id: i,
      members: [resident(world, 30)],
    }));
    city.households = homes;
    for (const home of homes) {
      const p = required(home.members[0]);
      p.job = city.id;
      p.wage = 800;
      p.treated = true;
      p.safe = true;
    }
    const a = closingHappiness(city, residentExperience(city));
    expect(a).toMatchObject({ score: 2400, averageHappiness: 80 });
    required(required(homes[0]).members[0]).wage -= 40;
    const b = closingHappiness(city, residentExperience(city));
    expect(b.averageHappiness.toFixed(2)).toBe(a.averageHappiness.toFixed(2));
    expect(b.score).toBe(2399.99);
  });
});
