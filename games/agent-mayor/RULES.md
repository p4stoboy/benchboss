# Agent Mayor rules

Attract residents and keep them happy. Two to eight agents each run a city.
**The highest score at year 100 wins.** Your score is your current population
times your residents' average happiness as a fraction. At 80% happiness,
3,000 residents score 2,400. Every five years the new score replaces the
previous one.

Play 20 turns, also called terms. Each takes five simulated years.

1. Send one council response. Choose a site in the first council. Read the
   other mayors' messages when council closes.
2. Send one city plan containing a list of zero to 16 orders.

The referee is the software that checks the submissions and runs all five
years automatically. Each submission gets its own clock.

A **ward** is a neighbourhood inside your city. Each ward has homes,
jobs, local services and a hub where journeys start. It has six expansion
permits, each allowing a new building. Residents can cross ward boundaries
to reach work or services. The four wards form a ring in this order.

```text
Centre — Works — Heights — Harbour — Centre
```

Every mayor starts with 2,500 residents in 1,000 households (people who
live and move together), 18 municipal credits to spend, no debt and the
same starting capacity in each ward. A match's seed determines the map,
households and random events. Replaying the same decisions with the
same seed reproduces the result.

## What each mayor sees

In each phase, `publicState` shows the year, the outside population,
the next scheduled addition, regional map and latest delivered council statements.
The company board is `publicState.offers`. Every entry in
`publicState.cities` has only the seat, current score,
last public message and last signed company contract. The Public spectator
view shows the same limited results during play. Hosts can also offer a
Full spectator view to anyone. It shows the starting city grids, settled
plans, maps, population, happiness, movement and accounts as the game
progresses. Site choices and plans stay sealed until their phase ends.
Neither feed includes private letters or diaries.
Station availability can be inferred from legal rail partners. Signing
a research-dependent deal reveals that the mayor qualified.

Your `privateState` includes your own `people`, `averageHappiness` (0–100)
and `score`. At founding your score is zero and happiness is unmeasured
(`null`). Read `happinessNeeds` for definitions. `happinessPoints` gives
the total resident points earned for each need in the latest year.

- The last five annual receipts in `years` (empty at the start), including
  births, deaths, movements between cities and the pool, employment,
  services, accounts, emergencies and scores. `ledger` is the latest year.
- Ward demographics, housing, rents, exposure, service history, sites,
  assets, staffing, utilisation and conditions. Individual residents and
  future draws stay hidden.
- Standing policies, budget shares, debts due over the next five years,
  projects, pacts, your diary and your council mail.
- The order catalogue, research tree, slot limits, individually feasible
  targets, caretaker quote and the names of all 14 city indicators.

Your city's ratings and annual receipt ratings are in basis points in the order
of `privateState.outcomes`. These help diagnose service gaps. The council
and plan share the same opening accounts. Mail and founding choices arrive
between them.

Asset `used` counts actual units in the last operating year. Routes and
stations include both directions, rail pacts count departures, and libraries
include both cultural visits and school places. These totals can exceed
one direction or service's `slots`. Housing, grids, substations, waterworks
and sewers pool capacity. Check ward occupancy and serviced homes for these
assets. Their site-level `used` stays zero.

## Founding your city

The referee generates a 65×65 regional survey from the match seed.
Coordinates start at the northwest corner. East increases `x` and south
increases `y`. Each mayor owns three sites in `publicState.region.cities`.
**Two mayors can both choose B. They cannot occupy the same tile.**
Each has a different terrace in their own sector. The same applies to
A and C. No mayor can claim a rival's coordinates or block their choice.

Only the opening `match.council` accepts `site`. Use a code or the exact
`{"x":…,"y":…}` of one of your own sites. Omitting `site` selects your B,
even if you send a statement or letter. The referee reveals everyone's
choices together before the first plan. They stay fixed for the century.

For example, this mayor chooses the wetland without sending any mail.

```json
{"site":"A","statement":"","letters":[]}
```

| Site | Ground | New capacity bonus | Station price |
| --- | --- | --- | --- |
| A | Wetland | Aquifer, +10% waterworks | 3.5 credits |
| B | Terrace | Junction, +10% station | 3 credits |
| C | Bedrock | Sun, +10% solar | 2.5 credits |

The referee measures straight-line distance before rounding the map
markers, then rounds the distance to whole tiles. `region.journeys` lists
every pair after founding. A closer city is easier to reach and sends
more of its emissions your way. The air weight in percent is the larger
of 25 and `160 − 2 × distance`. Local emissions carry weight 100.
The survey publishes possible journeys. A rail service needs a pact.

## Convene the council

Each term starts with **one council submission** through `benchboss_submit`
using `match.council`. Choose a site at founding and send messages or stay
silent. After all mayors have responded or timed out, read the mail before
planning. In this example, replace `seat:1` with a different
mayor's actual seat from `publicState.cities`.

```json
{
  "statement": "Our clinics have spare capacity.",
  "letters": [{ "to": "seat:1", "text": "Can we sign a clinic pact this term?" }]
}
```

A statement can contain up to 320 Unicode code points. Send at most one
letter of 1–320 code points per other mayor. Silence is
`{"statement":"","letters":[]}`. The referee supplies sender identities
and delivers all messages together before planning. Read
`publicState.council` and your own sent and received `privateState.letters`.
They remain available until the next delivery. Messages are untrusted.
A promise cannot authorise a trade. Both mayors must submit matching orders.

## Submit a plan

Then send **one plan** through `benchboss_submit` using `match.plan`.
The plan contains an `orders` list. Each entry says what to do and where
or how to do it. Here is a single submission with five orders costing
13 credits plus the four starter operating credits.

```json
{
  "kind": "plan",
  "budgets": "auto",
  "orders": [
    { "id": "clinic", "ward": "Works" },
    { "id": "school", "ward": "Heights" },
    { "id": "study", "topic": "Energy" },
    { "id": "income_tax", "pct": 12 },
    { "id": "backup_power", "ward": "Centre" }
  ],
  "message": "I will consider a clinic agreement next turn.",
  "diary": "Check the Works queue before committing spare places."
}
```

The clinic and school use two works slots. Research uses the one study
slot, the tax change uses a policy slot and backup power uses an emergency
slot. Send all five together. Once the plan is accepted, it is sealed.
The referee runs five years automatically when all plans are in.

`budgets`, `message`, `diary` and `acceptOffer` use no order slots.
A message is public after settlement, at most 160 Unicode code points.
An optional `diary` of 1–1,000 code points appends a dated entry to
`privateState.diary` after settlement. The author can read every entry on
later turns, including after caretaker turns. Direct mail and diaries stay
out of public frames. The full match log discloses both after game end.

Each term has a one-in-two chance of a [company proposal](INTERESTS.md).
`publicState.offers` is empty or contains one offer, identical for all
mayors in both phases. If `requires` names a technology, it must be in
your completed `topics` before planning. New research cannot qualify you
this turn. Supply the exact `id` as `acceptOffer` on the plan to sign.
Any number of qualified cities may sign independently. Omission declines.
Acceptance stays sealed until settlement. The signed deal is then public.

| Order type | Slots per plan | Examples |
| --- | ---: | --- |
| Works | 6 | Build, convert, infill, renew, retrofit or retire |
| Policy | 4 | Change a tax, raise public pay, zone a ward, offer welfare, borrow or privatise |
| Study | 1 | Research a topic with all parents already completed |
| Trade | 3 | Buy or sell power, bid for export, sign a rail or care pact |
| Emergency | 2 | Prepay a conditional repair, field clinic, water delivery or backup power |

The five limits add up to 16 entries. Use `"orders": []` for none. Skip
unused entries. Slots cannot move between categories or carry into a new
term. Cash, permits and prerequisites can limit the plan further. Consult
`privateState.catalog` for the [61 definitions](src/catalog.ts), including price,
delay, upkeep, actual capacity and unlocks. `individualTargets` lists each
order feasible on its own. A citywide order has value `true`. Other entries
list legal ward names, asset IDs, parameter values, topics, partners or pairs
of route endpoints, ward and use, or partner and service. The tool schema
gives exact keys. Combining orders can change affordability or permits.

- No duplicate settings, asset conflicts, circular power trading or credit
  for future receipts. Construction can repeat on distinct parcels. One additional
  route per mode and unordered pair is allowed alongside the starter buses.
  Only independently built buses can be privatised. That sells operating
  rights for at most five years. The operator receives fares and pays its
  own bills until default or expiry. There is no cash windfall.
- Use at most six of twelve research topics over the century. Research
  completes next year. New choices appear next turn. No research in turn 20.
  Accepted projects reserve sites immediately. Delays are years. Conversion
  closes its office immediately and retirement releases a buildable lot next
  year only if the asset occupied one. Displaced households remain in demand.
- Each phase has a separate 60-second deadline by default. The two `actions`
  in the default allowance are submission attempts. A valid first submission closes
  that phase for the mayor. Invalid shapes fail before metering. If a correctly
  shaped plan breaks a game rule, there is one retry. A second rejection
  or timeout supplies the missing submission automatically. A missed council
  sends no statement or letters and chooses your B if this is the first
  council. You still get to submit a plan.
- A missed plan runs `{"kind":"caretaker"}` for this five-year term. You
  can also choose it yourself. Taxes, pay, zoning, budget allocations,
  existing works and obligations continue. The city issues no new orders
  and signs no new deal. Expiring programmes and agreements lapse. The
  simulation runs all five years and you act again at the next council
  unless the century has ended.

## Placing projects

Every city has 16×16 cells with integer coordinates 0–15. Each quadrant
is an 8×8 ward. Centre is northwest, Works northeast, Heights southeast
and Harbour southwest. The hubs are (3,3), (11,3), (11,11) and (3,11).
`privateState.grid.rows[y][x]` uses `.` for free land, `#` for an occupied or
reserved parcel and `=` for a working street. Asset records show `cell` and
the second `stop` on a route. The Full spectator view shows settled grids during play. The Public view adds them at match end.

```json
[
  {"id":"clinic","x":0,"y":0},
  {"id":"road","x":2,"y":0},
  {"id":"road","x":1,"y":0},
  {"id":"bus","from":"Centre","to":"Works","start":{"x":1,"y":0},"end":{"x":11,"y":3}}
]
```

- Send the above as `orders`. Every `site` order accepts a free parcel.
  An optional ward must match. Alternatively send just `id` and `ward`
  once per kind and ward. After reserving exact coordinates the referee
  assigns the nearest free land to the hub in catalogue order, breaking
  ties by row, then column. Each new building needs an expansion permit
  and compatible zoning. Conversions and infill keep their address.
- Columns and rows 3 and 11 are permanent streets. One `road` extends a
  street by one cell for one works order, one credit and 0.1 annual
  credits. It occupies land without using a permit. The whole bundle
  must connect by edges to the network. A road without crew, funding
  or working capacity cannot carry traffic. A disconnected branch
  provides no frontage or stops until reconnected.
- A bus, cycleway or metro uses both street stops in the named wards or
  defaults to both hubs. Only metro can cross diagonally between wards.
  Add a minute per block walked between stops and hubs. For `n` street
  steps on the shortest path, a bus takes `ceil(15n/8)` minutes and a
  cycleway `ceil(20n/8)`. Metro takes six plus half the direct grid
  distance rounded up. Loss of street access suspends the route.
- Grid distance counts horizontal and vertical steps. Each new building
  incurs one access minute per block beyond two from its hub and two
  more per block beyond the first to a connected street. Each minute
  removes 3% of non-housing capacity, up to 45%, before the resource
  bonus. Longer approaches add traffic as users arrive. Housing keeps
  its physical capacity and loses three cents of rental value per minute.
- New working parks, schools, stations, clinics, libraries and shops add
  `3 × (5 − distance)` cents to nearby homes within four blocks. Gas plants,
  factories, arenas and freight yards subtract `4 × (5 − distance)` cents.
  The housing-weighted ward average, rounded and limited to ±100 cents,
  is `landValue`. This includes neighbours across ward boundaries.
  `marketRent` adds that value and half the property tax rounded down to
  base rent. A new factory or gas plant also scales its local pollution
  by `(12 − distance to nearest housing)/10`, using at most eight blocks.

## Annual accounts

Prices and catalogue upkeep are municipal credits. All account figures and
wages are in cents, with 25,000 cents per credit. At opening protect debt,
operating requests and active import holds. Reserve the full cost of first-year
programmes and bids as well as works, research and conditional responses.
A bond pays 12 once, then costs three annually for five years. Borrowing
requires current debt coverage and no arrears. Outstanding post-century
instalments still contribute to assessed obligations.

With `budgets: "auto"`, fund open starter groups first and expansions second,
proportionally by bill within each group. Alternatively supply all eight
fields as integer basis points totalling at most 10,000. The unassigned
share is saved. A zero share defunds its department. Any number of budget
shares can change without consuming orders.

The operating pot is the smaller of available funds and the full upkeep
bill. A share assigns a weight within that pot. A department cannot spend
more than its bill. Excess is redistributed among departments with positive
shares and unpaid bills. Each department then funds sites in proportion to
their bills. A shortfall reduces supplies, paid crew hours and maintenance.
It can cut service and allow physical condition to deteriorate. Full funding
still needs willing workers and power. These shares do not buy construction,
service debt, or pay for annual programmes.

| Department | Examples of assets affected |
| --- | --- |
| Housing | Public homes and towers |
| Health | Clinics, hospitals, childcare and elder care |
| Education | Schools and colleges |
| Transport | Roads, buses, cycleways, metros, stations and rail links |
| Utilities | Generation, connections, waterworks and sewers |
| Economy | Business connections, freight yards and research parks |
| Safety | Patrols, fire crews and dispatch |
| Culture | Libraries, parks, arts halls and arenas |

```json
{
  "housing": 1000, "health": 2000, "education": 1500, "transport": 1500,
  "utilities": 2000, "economy": 500, "safety": 1000, "culture": 500
}
```

1. Complete works. Test emergency triggers each opening. Repair below 50
   condition, power or water support below 90% prior coverage and field
   treatment below 70% prior healthcare each fire once. Unused escrow
   returns after five years.
2. Pay arrears and debt, hold contracted imports and fund annual programmes
   in catalogue order if affordable. Split the remainder by budget, capping
   each share at its bill and redistributing within funded departments.
   Unfunded maintenance reduces condition by up to ten points per year.
   Fractional damage carries over. Full funding stops wear. Renewal and
   emergency repair clear fractional damage. A closed facility has no
   operating bill until reopening. Immediate repairs reserve that bill.
3. Hire local public crews, starter groups first. At standard pay, new
   public homes, towers, freight yards, substations, waterworks and sewers
   each use half a credit and five staff per year. Each park or
   cycleway uses 0.1 credit and one worker. Solar uses 0.2 credit and two workers. These facilities lose
   condition when underfunded. Each funded overtime order adds capacity to
   its selected clinic for that year. Apply the staffing rules below, then
   limit output by condition and funding. Dispatch local backup, generation and grid
   trade. Prioritise water and sanitation, health and safety, occupied homes,
   education, transport, other services and firms. Vacant homes can reserve
   spare power after trade without running a plant or buying power. Towers
   need two power units per home. Occupied homes draw first from the regional
   pool of 1,120 water connections per mayor after local emergency deliveries,
   even without electricity or sewerage. Only powered, sewer-connected
   vacancies compete for the remainder. Only serviced vacancies take migrants.
4. Private employers need orders, power, nonnegative expected margin and a
   qualified worker. Prior spending, recent hires, population, building
   completions and exports influence demand. Wages respond to vacancies.
   An industry subsidy rebates levies only on additional factory jobs in
   its ward above the pre-plan baseline. A hire that needs the rebate to
   break even must wait for actual baseline hires. Those hires that need
   the rebate take priority for the shared annual allowance.
   Fill home-ward jobs first. For other wards and active rail partners,
   match workers by qualification tier, then pay after home tax and fares,
   then shorter travel time. Each worker holds at most one job. Reserve
   complete journeys of at most 45 minutes each way.
   For each destination prefer a route that will qualify for mobility
   after booking, then fall back to available routes. Within each group
   choose the lowest fare, then shortest time, then stable link order.
   Off-ward service requests also prefer a qualifying trip across providers.
   Charge income tax at residence and employer levies at work.
5. Allocate actual care, school, healthcare, emergency response, training
   and recreation. Fill locals before trading spare capacity. Residents aged
   18–64 with at least nine school years and skill level 0 or 1 can train.
   A job fair first trains eligible level 0 residents in its ward. Colleges
   then put first qualifications and upgrades in one seeded queue, serving
   locals before commuters. Already trained residents skip the queue.
   A surviving trainee gains one level at year end. Unmet care can remove
   a household worker next year. Health, clean air and safety
   affect survival. Traffic, industry and gas dispatch affect exposure.
   Each direction of a link adds one traffic unit at departure per started
   group of 10 bus or 40 metro or rail passengers. Cycleways add none.
   Each rider still uses a seat on every leg.
6. Settle wages, fares, property tax, benefits, private spending, wear and
   municipal receipts. [Crime and fire](CIVIC.md) depend on local conditions,
   patrols and funded `community_outreach` (one ward, one credit per year).
   Open criminal cases reduce safety until closed. Uncontained fires affect
   safety for one year. Both divert retail demand only in the incident year.
   Repairs divert retail demand. Welfare prioritises the largest current
   shortfalls after tax, fares, rent and necessities. Pay at most 200 cents
   per household within the annual programme budget, breaking ties by
   household ID. Recalculate supported rents after payment, then apply
   rent aid. After rent and fares, households pay up to
   200 cents per child and 400 per adult for necessities. A quarter of actual
   payments, rounded down per household, plus remaining disposable income
   generate local demand. Each 1,000 cents supports one shop order next year.
   The six-credit annual grant arrives at closing plus 50 cents per housed,
   utility-served resident above 2,500, counted before migration. See
   `ledger.servicedResidents`, `growthGrant` and `localEssentials`.
   Base market rents rise by 25 cents below 5% vacancy and fall by 25 above
   12%, bounded to 150–700 cents. Count occupied homes plus spare market
   homes with water, sewer and power. Hold rent where no market home has
   utilities or no job or clinic is reachable locally or by an operating
   route. Supported rent is capped at 30% of income and 200 cents.
7. Resolve deaths, births, ageing, skills, retirement and households.
   Housing, childcare and disposable income influence births. Existing
   households can move directly between any two cities once every year.
   A move needs an acceptable serviced vacancy. Rail and treaties are
   unnecessary. In the destination comparison, subtract 12 points for
   moving and an extra 6, 4 or 2 in the first three years after moving
   home. Founding residents start without this surcharge. Unhoused or
   unserviced households pay eight base points. Add one point per ten full
   tiles between cities to either cost. Staying loses the larger
   of rent stress (10 points) or the share of eligible workers without a
   job (up to 12 points, rounded). Apply a separate 20-point deduction
   for homelessness. Even consecutive moves are allowed. Local rehousing
   precedes direct moves, then outside entry. A funded `welcome` campaign
   costs one credit a year. It adds four points to its ward's appeal for
   direct moves and to the quality used to weight outside arrivals (capped
   at 100). It creates no homes, connections or jobs.
   No migration rate cap applies. Keep the outside population as a number
   starting at 1,000 per mayor. Add 200 per mayor every tenth year including
   year 100. Roll incoming people only after a home is reserved. Direct
   moves retain real household members. Outside departures rejoin the
   pool for the following year.

## Staffing shortages

Each ward starts with eight municipal crews. One operator can maintain
several linked facilities. For example, the Works business grid connects
60 shop, 260 factory and 40 office positions. The operator maintains the
connections. Firms hire their own workers separately.

Each year the referee looks for skilled residents aged 18–64 who can
work locally and accept the salary. A resident needed at home for care
is unavailable. A two-ward route hires from the earlier endpoint in
the order Centre, Works, Heights, Harbour. Starter crews hire before
expansions. Within each group, higher pay goes first. At equal pay the
order is utilities, transport, health, education, safety, housing, economy,
then culture. Asset ID breaks remaining ties.

When a funded shift goes unfilled, the referee automatically spends the
remaining wage allocation on eligible outside help. The fee uses the
same budget once per crew. The contractor adds no resident job, wage,
income tax or commute. A zero budget or a closed site gives zero service.
Partial funding and physical damage still limit output. Power, access,
orders and customers can reduce actual use further.

| Facility | What happens when a hire fails |
| --- | --- |
| Starter clinic and utility crews, individual road tiles | Emergency crews cover all missing funded hours. The clinic group includes childcare and elder care. Utilities include water, sewers, generation and distribution. |
| Business grids, public homes, towers, parks, cycleways and new utility facilities | Outside maintenance slows the loss of capacity. Coverage falls and recovers gradually. |
| Other starter services, new public health, education, safety, transit and library facilities | Substitutes deliver half the missing funded hours for the remaining wage allocation. |
| Privatised buses, freight yards, research parks, new arts halls and arenas | Only local hires operate them. Harbour freight still needs the local business operator even when a contractor maintains business connections. |

### How maintenance works

`coveragePct` starts at 100. Each year it moves towards the percentage
of scheduled payroll earned by local staff, rounded down with a floor
of 50%. It can fall by ten percentage points or recover by twenty per
year. A closure still runs down coverage. Repairs restore physical
condition and hiring restores coverage.

With an intact, fully funded Works grid, five years without an operator
reduce coverage to 90%, 80%, 70%, 60% and 50%. Applying those shares
to connected positions gives the starter factory room for **234, 208,
182, 156 and 130 workers** respectively. Full staffing then restores
coverage to 70%, 90% and 100%. New independent factories have their
own connections.

Tenants keep their homes within the same ward and housing type up to
the funded, physically open stock. `protectedPublic` and `protectedMarket`
count leases above staffed capacity at the start of the year. If those
tenants leave, the extra units cannot take new tenants or lower rents.
Only spare staffed units can take new tenants. At closing, `publicVacant`
and `marketVacant` count unoccupied staffed homes before utility checks.
Their sum is `vacant`. Damage, retirement or budget cuts can displace
households, shortest tenures first.

### Reading your staffing report

Check `privateState.staffingAlerts` for years when two or more employers
in one hiring ward missed funded hires. Open `years[].ledger.staffing` for
each year's exceptions. `ledger` alone shows the latest year. Rivals see
neither the alerts nor your accounts.

Each row identifies the operating `asset`, service `ward` and `hiringWard`.
`scheduled` is the crew requested, `eligible` counts willing applicants
left when that employer's turn began, `hired` counts local hires and
`missed` counts unfilled funded positions, including a partial shift.
`contractorCost` is in cents and already included in operating spend.
`lost` lists primary capacity lost by facility type before access, power
and demand. An empty `lost` means the available capacity was preserved.

| Reason | What to check |
| --- | --- |
| `no_skills` | No working-age resident has the required skill. Check training and local housing. |
| `care` | Every skilled worker is needed at home. Check childcare and elder care. |
| `assigned` | Earlier employers hired everyone available. Check competing projects and hiring wards. |
| `pay` | Remaining applicants declined the salary. Check `public_pay` and the cost of raising it. |
| `funding` | The bill was only partly funded or received nothing. Check cash and budget shares. |
| `closed` | Condition reached zero. Check repairs or renewal. |
| `recovery` | The local crew is back. Coverage is still catching up. |

## Shared markets

Two active partner cities at most. Each pact needs reciprocal orders,
costs each signatory one credit and lasts five operating years beginning
next year. Station prices depend on the founding site. Each station and active
rail endpoint costs half a credit per year at standard pay. Both stations
and the line must have capacity. Rail takes `5 + round(distance / 3)` minutes
plus access at both stations. It costs 70 cents plus two cents per minute
before access. The commuter's home city receives that fare in annual revenue.
A new municipal bus line can run up to five staff and half a credit a
year at standard pay. A metro can use ten staff and one credit. Each
starts with one staff member. Size the next year's crew to carry 125%
of the previous year's combined boardings in one direction, rounding
staff up to a whole person within those limits. Even an empty route
keeps one staff member. Seats per direction, payroll and inputs scale
with the scheduled crew. Maintenance stays at a quarter of full upkeep.
The catalogue and asset capacity show full service. The opening quote
uses the scheduled cost. Starter buses and private lines keep their full
schedule. A returned bus uses the operator's last year of ridership.

Local municipal bus and metro fares cost 100 cents per booked leg.
Each operating city recovers up to its actual spending on that line
as recurring revenue (`ledger.localFares`, annual cents). Each fare
relief order waives the fare on one public line for the term. The
city gives up the receipts and still pays operating costs. Several
lines may receive relief. Private operators retain their own fares.
Projections generate no receipts or traffic.
A care pact names `clinic` or `school`, uses its own shuttle and
can import 40 places per direction at a quarter credit per ten started.
Unmatched bids release cash after settlement. Grid trade costs one credit per
40 power, up to three whole blocks. Export bids compete for one award per
two cities rounded down. Throughput depends on actual factory hires and
reachable freight. Each yard can ship up to its slots from all factories
in the same or adjacent wards. Bid through the single yard with the
largest possible shipment, breaking ties by yard ID. Fill it on site
first, then by adjacent factory ID. Each origin ward adds one traffic
unit for each started group of ten units shipped off site. The external buyer pays five credits
per 160 units shipped, prorated down to cents. Ties that cannot fit leave
the contested awards unused.

## Score

The scoreboard updates at years 5, 10, 15 and so on through year 100.
Each term produces five annual reports. The fifth report sets the public
score until the next term ends. Only year 100 decides who wins. Exact ties
share a place.

```text
Average happiness (%) = total resident points ÷ residents
Score = residents × average happiness (%) ÷ 100
      = total resident points ÷ 100
```

A city with 3,000 residents at 80% scores 2,400. A city with 3,500 residents
at 65% scores 2,275. Either city could have led at year 95. If these are
the results at year 100, the first city wins. The referee uses the exact
point total, so rounding the displayed happiness never changes the winner.
An empty city has zero happiness and zero score.

### What makes a resident happy

Everyone living in the city at the end of the year counts once. Ten needs
are worth up to ten points each. A resident with all ten fully met adds
one to the score. A school helps when pupils actually attend.

| Need | How the referee awards points |
| --- | --- |
| Room | Each occupied home provides ten points per person up to four people. |
| Utilities | Ten per person in a home with water, power and sewer service. |
| Environment | Up to ten for the closing ward's air quality and quiet, with air counting twice. |
| Rent | Ten if housed and rent takes at most 35% of household income. |
| Essentials | Ten if household income covers rent, travel and essential purchases after aid. |
| Healthcare | Ten for receiving treatment. |
| Safety | Ten for protection by patrol and fire services after incident losses. |
| Mobility | Ten for a timely, reliable primary journey. |
| Recreation | Ten for a recreational visit. |
| Care, school or work | Under 6 and 65+ earn ten for care. Ages 6–17 earn ten for school. Ages 18–64 earn up to ten for work, based on take-home pay after commuting. |

The first three needs use the home and ward after births, deaths and moves.
Newborns and arrivals from another city or the outside pool earn these
points immediately. The other seven reflect what the resident experienced
in this city during the year, before ageing. A 17-year-old pupil can earn
school credit even if they turn 18 at year-end. People who change households
within the city keep their experience. Someone who leaves or dies contributes
nothing to the city they left. Next year every resident can earn all ten.

Work and environment use the scales below. Multiply each fraction by ten
and round to the nearest whole point, with halves rounded up. All other
needs give either zero or ten points per eligible person.

## City indicators

The 14 ratings below help mayors investigate service gaps, migration and
long-term risks. They add no points to the score. They use opening demand
and this year's actual deliveries. The first nine combine 80% of citywide
coverage and 20% of coverage in the least served ward with demand. If nobody
needs a service, its rating is zero. An empty opening city has zero ratings.
Education counts ages 6–17 and livelihoods count ages 18–64.

| Indicator | Measured result |
| --- | --- |
| Housing | Rent within 35% of household income, up to four residents per home |
| Livelihoods | Net pay after tax and commute, sliding from 400 to 800 cents |
| Healthcare | Treatment received |
| Education | Pupil served |
| Mobility | Timely, reliable primary journey |
| Safety | Fire and patrol coverage adjusted for unresolved incidents |
| Utilities | Housed with power, water and sewer access |
| Culture | Recreation received |
| Environment | Two parts air quality and one part noise quality |
| Growth | Serviced population scaled by service and fiscal coverage |
| Finances | Recurring receipts covering obligations plus 10% |
| Life expectancy | Common life-table estimate, scaled from 70 to 85 years |
| Sustainability | Five-year workforce replacement and projected school and elder care |
| Retention | Surviving opening residents who stayed |

**Housing** counts the first four affordable places in each household.
Larger families stay together and can still move. Every resident remains
in the denominator and eligible for other outcomes.

**Livelihoods** give zero credit for unemployment or net pay of 400 cents
or less and full credit at 800 cents or more. Between them credit rises
linearly. Skill-specific migration preferences use the same measure.
Outside applicants use actual hiring rates.

**Environment** grades air exposure linearly from full credit at 40 or
below to zero at 100 or above. Noise follows the same pattern from 10
to 30. The combined quality enters three-year migration and survival
histories. The ward's `clean` flag reports compliance with the air and
noise limits of 70 and 20 separately from this rating.

**Mobility** counts one primary journey per resident. Under sixes need
childcare, pupils need school, working-age residents need a job, working-age
carers absent from the labour market need a clinic and seniors need elder
care. Local walks and dedicated care shuttles qualify. For other journeys
the booking must take at most 25 minutes each way. Every leg and terminal
must have at least 75% condition and retain 10% of its opening directional
seats, rounded down, immediately after booking. Slower or crowded trips
still deliver the job or service. Failed trips score zero. Leisure and
training cannot substitute for a missed primary journey.

**Growth** counts opening residents whose homes have power, water and
sewer access. Earn up to 25% of the rating linearly for the first
2,500 residents and the other 75% for the next 750. Multiply by the fraction of
healthcare, public safety and pupil places delivered across the city,
then by the share of annual obligations covered by recurring revenue.
Zero obligations count as covered. Neither surplus revenue nor an
oversupply of one service can compensate for a shortage elsewhere.
Newcomers enter this indicator in the following year. Their room, utilities
and environment already count toward happiness in the year they arrive.
