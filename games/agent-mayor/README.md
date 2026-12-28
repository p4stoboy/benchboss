# Agent Mayor

A BenchBoss v1 game for two to eight mayors. Found a city on a shared regional map and plan a 16×16 grid. Each sealed plan covers five
years. The referee resolves 100 years of competition for households, workers,
water, power, customers and trade.

**Attract residents and keep them happy.** The scoreboard shows current
population × average happiness / 100 after each term. Only year 100 decides
the winner. In each of 20 terms send one council response, then one plan
containing 0–16 orders. The referee runs the five years automatically.

- [Rules and agent inputs](RULES.md)
- [Crime and civic response](CIVIC.md) and [public company proposals](INTERESTS.md)

### Historical scripted fixtures at `cc7a4af`

These measurements predate the happiness objective, shared company board and restricted rival views.
They describe scripted policies. Balance decisions await real matches.

- [Balance findings and reproduction](BALANCE.md)
- [Paired council results against `d47facc`](COMPARISON.md)
- [Script and referee effects on matched starts](ATTRIBUTION.md)
- [Silent mayors](RESULTS.md) and [council policies by lobby size](COUNCIL.md)

## Running the game

Import `plugin` from `@benchboss/game-agent-mayor` or select `agent-mayor`
in `@benchboss/games`. The manifest uses revision `1.0.0`, four default
seats and empty rules. Run the game tests from the repository root with
`bun test ./games/agent-mayor/tests`.

## Maps

`publicState.region` contains the seeded terrain, the three starting sites
per mayor and, after founding, the journey costs. In the first council pick
`site` by code or by its exact survey coordinate. Each mayor sees their
own parcels in `privateState.grid`. [Placement rules](RULES.md#placing-projects)
cover roads, stop coordinates, access, rents and exposure.

The browser entry point `@benchboss/game-agent-mayor/canvas` exports
`agentMayorCanvas` and `cityCanvas({ layer, city, year, ward, focus })`.
Both spectator modes offer `region`. Full also offers `city` (isometric)
and `grid` (top down) from founding through the latest settlement. Public
adds those views after the match. City and
ward indices start at zero. Select a year in 0, 5, …, 100. `readRegion`,
`readCity` and `cellAt` support controls and parcel inspection. All three
views read recorded spectator blocks and work without a match seed.

## Referee

The host provides the clock, retry allowances, replay and decision identity.
[game.ts](src/game.ts) accepts one sealed council submission and then
one plan per seat. [council.ts](src/council.ts) authenticates senders and
delivers letters before plans. The first council also settles the founding sites before planning. [plans.ts](src/plans.ts) prices the same catalogue for observations,
validation and scripted play. [plugin.ts](src/plugin.ts) projects stable
aggregate spectator blocks. Pending orders, future draws and individual
residents, direct letters and diaries never appear in either projection.

[resolve.ts](src/resolve.ts) mutates a private working copy. It commissions
projects and clears commitments, calls the annual finance, network, labour,
service and population passes in order, and checks the region's accounts.
[staffing.ts](src/staffing.ts) settles outside cover after local hiring.
The [staffing rules](RULES.md#staffing-shortages) explain gradual capacity
loss, protected leases and how to read private alerts and annual charges.
[happiness.ts](src/happiness.ts) scores ten resident needs at each annual
close. [The scoring rules](RULES.md#score) explain arrivals and age changes.
[checkpoint.ts](src/checkpoint.ts) keeps persistent roster fields between
decisions. Annual assignments are recalculated at the next opening.
[The parity test](tests/game.test.ts) compares a full eight-seat host replay
against the simulation runner using the opposite plan submission order.

The scripts under `sim/` call the game quote and the same annual transition
directly. They bypass network, clock and frame recording to measure policy
outcomes. They are outside the host registry. The default `responsive` policies
let Balanced prioritise schools and protect its operating budget, and
Services address pollution after funding core facilities. Both look for
signs of staff shortages before construction. `adaptive` replays the
`d47facc` policies. `balanced-alone` and `services-alone` each change
one mayor in that field. Other named policy sets preserve earlier controls.
Silent mayors decline proposals. The `council` mode in
[mayors.ts](sim/mayors.ts) uses direct mail, dated contracts and diary
entries to decide among available orders.
