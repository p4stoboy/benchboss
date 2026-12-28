import { type Household, type World, lettable, required } from "./model";

// The host compares the entire game state before and after resolution.
// Keep the private roster in flat rows between decisions. Annual service,
// work and pay flags are overwritten before any use at the next opening.
interface Census {
  people: number;
  wards: {
    people: number;
    unhoused: number;
    occupied: number;
    publicVacant: number;
    marketVacant: number;
    skills: number[];
    children: number;
    retired: number;
  }[];
  rows: string;
}
type HomeRow = [number, number, Household["home"], number, number, number[]];
export function checkpoint(world: World) {
  const census: Census[] = world.cities.map((city) => {
    const wards = city.wards.map(lettable).map(({ supported, market }) => ({
      people: 0,
      unhoused: 0,
      occupied: 0,
      publicVacant: supported,
      marketVacant: market,
      skills: [0, 0, 0],
      children: 0,
      retired: 0,
    }));
    let people = 0;
    const rows = city.households.map((h): HomeRow => {
      const ward = required(wards[h.ward]);
      if (h.home === "none") ward.unhoused++;
      else {
        ward.occupied++;
        const key = h.home === "market" ? "marketVacant" : "publicVacant";
        ward[key] = Math.max(0, ward[key] - 1);
      }
      const members: number[] = [];
      for (const p of h.members) {
        people++;
        ward.people++;
        if (p.age < 18) ward.children++;
        else if (p.age >= 65) ward.retired++;
        else ward.skills[p.skill] = (ward.skills[p.skill] ?? 0) + 1;
        members.push(p.id, p.age, p.skill, p.school, Number(p.absent));
      }
      return [h.id, h.ward, h.home, h.tenure, h.gap, members];
    });
    city.households = [];
    return { people, wards, rows: JSON.stringify(rows) };
  });
  return { world, census };
}
export function restore(snapshot: ReturnType<typeof checkpoint>): World {
  const world = structuredClone(snapshot.world);
  for (const c of world.cities) {
    const rows: HomeRow[] = JSON.parse(required(snapshot.census[c.id]).rows);
    c.households = rows.map(([id, ward, home, tenure, gap, values]): Household => {
      const members: Household["members"] = [];
      for (let i = 0; i < values.length; i += 5) {
        members.push({
          id: required(values[i]),
          age: required(values[i + 1]),
          skill: required(values[i + 2]),
          school: required(values[i + 3]),
          absent: values[i + 4] === 1,
          job: -1,
          workplace: -1,
          wage: 0,
          tax: 0,
          fare: 0,
          commuteFare: 0,
          trained: false,
          educated: false,
          treated: false,
          mobile: false,
          safe: false,
          culture: false,
          cared: false,
        });
      }
      return {
        id,
        ward,
        home,
        tenure,
        gap,
        members,
        serviced: false,
        water: false,
        income: 0,
        rent: 0,
        stress: false,
        affordable: false,
      };
    });
  }
  return world;
}
