import { describe, expect, it } from "bun:test";
import { mkSeatId } from "@benchboss/core";
import { fund, ledger } from "../src/finance";
import { asset, bill, exposure, staff } from "../src/infrastructure";
import { type Plan, required } from "../src/model";
import { quote, targets } from "../src/plans";
import { createWorld, resolve } from "../src/resolve";

const caretaker: Plan = { kind: "caretaker" };
function setup() {
  const world = createWorld([mkSeatId(0), mkSeatId(1)], "operations");
  const city = required(world.cities[0]);
  const primary = required(city.assets.find((a) => a.ward === 0 && a.kind === "clinic"));
  const expansion = asset("extension", "substation", 0);
  const price = (plan: Plan) => {
    const q = quote(world, city, plan);
    if (!q.ok) throw Error(q.reason);
    return q;
  };
  const open = () => {
    world.year++;
    city.ledger = ledger(city.cash, world.cities.length);
    fund(city, world.year, 0);
  };
  return { world, city, primary, expansion, price, open };
}

describe("Municipal operations under pressure", () => {
  it("applies each funded overtime order to its own clinic and expires it after the term", () => {
    const { world, city, price } = setup();
    const clinics = city.assets.filter((a) => a.kind === "clinic");
    const selected = clinics.slice(0, 2);
    const orders = selected.map(({ id }) => ({ id: "overtime", asset: id }));
    const plan = { kind: "plan", budgets: "auto", message: "", orders } as const;
    const quoted = price(plan);
    const years = resolve(world, [{ ...plan, orders: quoted.orders }, caretaker]);
    for (const receipt of years.filter((r) => r.city === city.id)) {
      expect(receipt.ledger.programs).toBe(quoted.annual);
      expect(receipt.funded).toEqual(["overtime", "overtime"]);
    }
    for (const clinic of selected) expect(clinic.slots).toBeGreaterThan(clinic.capacity);
    for (const clinic of clinics.slice(2))
      expect(clinic.slots).toBeLessThanOrEqual(clinic.capacity);

    resolve(world, [caretaker, caretaker]);
    for (const clinic of selected) expect(clinic.slots).toBeLessThanOrEqual(clinic.capacity);
  });

  it("covers the legacy bill before splitting scarce auto funds between new sites", () => {
    const { city, primary, expansion, open } = setup();
    const second = asset("second", "substation", 1);
    city.assets = [expansion, second, primary];
    const base = bill(primary, city.pay);
    const surplus = bill(expansion, city.pay);
    city.cash = base + surplus;
    open();
    expect(primary.allocated).toBe(base);
    expect(expansion.allocated + second.allocated).toBe(surplus);
    expect(Math.abs(expansion.allocated - second.allocated)).toBeLessThanOrEqual(1);
    city.cash = base - 1;
    open();
    expect(primary.allocated).toBe(city.cash);
    expect(expansion.allocated + second.allocated).toBe(0);
  });

  it("respects a manual zero share even for legacy services", () => {
    const { city, primary, expansion, open } = setup();
    city.assets = [primary, expansion];
    city.budgets = {
      housing: 0,
      health: 0,
      education: 0,
      transport: 0,
      utilities: 10000,
      economy: 0,
      safety: 0,
      culture: 0,
    };
    open();
    expect(primary.allocated).toBe(0);
    expect(expansion.allocated).toBe(bill(expansion, city.pay));
  });

  it("hires a ward's only skilled worker for its legacy group before an expansion", () => {
    const { world, city, primary, expansion, open } = setup();
    const dependent = required(
      city.assets.find((a) => a.group === primary.id && a.id !== primary.id),
    );
    city.assets = [expansion, primary, dependent];
    const household = required(city.households[0]);
    const worker = required(household.members[0]);
    Object.assign(worker, { age: 35, skill: 1, absent: false });
    city.households = [{ ...household, ward: 0, members: [worker] }];
    city.pay = 110;
    open();
    staff(world);
    expect(primary.hires).toBe(1);
    expect(dependent.potential).toBeGreaterThan(0);
    expect(expansion.hires).toBe(0);
  });

  it("carries forward small maintenance deficits without rounding each year up", () => {
    const { world, city, expansion, open } = setup();
    city.assets = [expansion];
    city.cash = Math.floor(0.95 * bill(expansion, city.pay));
    const initial = expansion.condition;
    for (let year = 1; year <= 4; year++) {
      open();
      staff(world);
      exposure(world);
      if (year === 1) expect(expansion.condition).toBe(initial);
    }
    expect(expansion.condition).toBeLessThan(initial);
    expect(expansion.condition).toBeGreaterThan(initial - 4);
  });

  it("releases a closed site's reserve and clears last year's allocation", () => {
    const { city, expansion, price, open } = setup();
    const base = price(caretaker);
    city.assets.push(expansion);
    expansion.allocated = bill(expansion, city.pay);
    expansion.condition = 0;
    const closed = price(caretaker);
    open();
    expect(expansion.allocated).toBe(0);
    expect(city.ledger.upkeep).toBe(base.upkeep);
    expect(closed.protectedCash).toBe(base.protectedCash);
    expect(closed.spendable).toBe(base.spendable);
  });

  it("reserves the operating bill for a site that will reopen immediately", () => {
    const { world, city, expansion, price } = setup();
    city.assets.push(expansion);
    expansion.condition = 0;
    const repair: Plan = {
      kind: "plan",
      budgets: "auto",
      message: "",
      orders: [{ id: "emergency_repair", asset: expansion.id }],
    };
    const closed = price(caretaker);
    const reopened = price(repair);
    expect(reopened.upkeep).toBe(closed.upkeep + bill(expansion, city.pay));
    city.cash = reopened.total + reopened.protectedCash - 1;
    expect(quote(world, city, repair).ok).toBeFalse();
    expect(targets(world, city).emergency_repair ?? []).not.toContain(expansion.id);
    city.cash++;
    const accepted = price(repair);
    expect(targets(world, city).emergency_repair).toContain(expansion.id);
    const first = required(resolve(world, [repair, caretaker])[0]);
    expect(first.fired).toContain("emergency_repair");
    expect(first.ledger.upkeep).toBe(accepted.upkeep);
    expect(expansion.condition).toBeGreaterThan(0);
  });
});
