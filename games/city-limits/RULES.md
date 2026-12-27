# City Limits rules

Finish with the highest average city score over 100 years. Two to eight
mayors start with identical ward capacities, 2,500 people, 1,000 households,
18 credits, no debt and six buildable lots per ward. Households differ by
seed. The wards form a ring in this order.

```text
Centre — Works — Heights — Harbour — Centre
```

## Convene the council

Every five years starting in year one, submit two decisions through
`benchboss_submit`. Each phase waits for all mayors or their defaults.
First use `match.council`. In this example, replace `seat:1` with a different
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

Then use `match.plan`. The following first plan costs 13 credits plus
the four starter operating credits.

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

A message is public after settlement, at most 160 Unicode code points.
An optional `diary` of 1–1,000 code points appends a dated entry to
`privateState.diary` after settlement. The author can read every entry on
later turns, including after caretaker turns. Direct mail and diaries stay
out of public frames. The full match log discloses both after game end.

During council and planning, check `privateState.offer` for a
[dated private proposal](INTERESTS.md). Supply its exact ID in the optional
`acceptOffer` field to accept. Otherwise it expires. Accepted terms become
public after settlement. Council, diary and contract decisions use no order slots.

| Order type | Slots per plan | Examples |
| --- | ---: | --- |
| Works | 6 | Build, convert, infill, renew, retrofit or retire |
| Policy | 4 | Change a tax, raise public pay, zone a ward, offer welfare, borrow or privatise |
| Study | 1 | Research a topic with all parents already completed |
| Trade | 3 | Buy or sell power, bid for export, sign a rail or care pact |
| Emergency | 2 | Prepay a conditional repair, field clinic, water delivery or backup power |

Use up to 16 orders. Omission leaves the slot unused. Consult
`privateState.catalog` for the [60 definitions](src/catalog.ts), including price,
delay, upkeep, actual capacity and unlocks. `individualTargets` lists each
order feasible on its own. A citywide order has value `true`. Other entries
list legal ward names, asset IDs, parameter values, topics, partners or pairs
of route endpoints, ward and use, or partner and service. The tool schema
gives exact keys. Combining orders can change affordability or permits.

- No duplicate settings, asset conflicts, circular power trading or credit
  for future receipts. Construction can repeat across wards. One additional
  route per mode and unordered pair is allowed alongside the starter buses.
  Only independently built buses can be privatised. That sells operating
  rights for at most five years. The operator receives fares and pays its
  own bills until default or expiry. There is no cash windfall.
- Use at most six of twelve research topics over the century. Research
  completes next year. New choices appear next turn. No research in turn 20.
  Accepted projects reserve sites immediately. Delays are years. Conversion
  closes its office immediately and retirement releases a buildable lot next
  year only if the asset occupied one. Displaced households remain in demand.
- Each phase has a separate 60-second deadline by default. Invalid shapes fail
  before metering. A semantic rejection allows one retry. A second rejection
  or timeout selects silence in council or `{"kind":"caretaker"}` in planning.
  Caretaker preserves taxes, pay, zoning,
  budget allocations, existing works and obligations. Expiring programmes
  and agreements lapse unless renewed. No seat is eliminated.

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
   condition when underfunded. Commission usable capacity limited by condition,
   funding and paid staff hours. Dispatch local backup, generation and grid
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
   Market rents rise by 25 cents below 5% vacancy and fall by 25 above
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
   unserviced households pay only eight points. Staying loses the larger
   of rent stress (10 points) or the share of eligible workers without a
   job (up to 12 points, rounded). Apply a separate 20-point deduction
   for homelessness. Even consecutive moves are allowed. Local rehousing
   precedes direct moves, then outside entry.
   No migration rate cap applies. Keep the outside population as a number
   starting at 1,000 per mayor. Add 200 per mayor every tenth year including
   year 100. Roll incoming people only after a home is reserved. Direct
   moves retain real household members. Outside departures rejoin the
   pool for the following year.

## Shared markets

Two active partner cities at most. Each pact needs reciprocal orders,
costs each signatory one credit and lasts five operating years beginning
next year. A station costs three credits to build. Each station and active
rail endpoint costs half a credit per year at standard pay. Both stations
and the line must have capacity. A rail leg takes 15 minutes and costs
100 cents. The commuter's home city receives that fare in annual revenue.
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

Every year produces 14 ratings in basis points. For the first nine, combine
80% citywide coverage with 20% coverage in the worst eligible ward. Each
resident counts at most once per outcome. Education counts ages 6–17,
livelihoods ages 18–64. An empty opening city earns zero that year.

| Outcome | Weight | Measured result |
| --- | ---: | --- |
| Housing | 10 | Rent within 35% of household income, up to four residents per home |
| Livelihoods | 10 | Net pay after tax and commute, sliding from 400 to 800 cents |
| Healthcare | 9 | Treatment received |
| Education | 9 | Pupil served |
| Mobility | 8 | Timely, reliable primary journey |
| Safety | 7 | Fire and patrol coverage adjusted for unresolved incidents |
| Utilities | 7 | Housed with power, water and sewer access |
| Culture | 5 | Recreation received |
| Environment | 5 | Two parts air quality and one part noise quality |
| Growth | 6 | Serviced population scaled by service and fiscal coverage |
| Finances | 9 | Recurring receipts covering obligations plus 10% |
| Life expectancy | 5 | Common life-table estimate, scaled from 70 to 85 years |
| Sustainability | 5 | Five-year workforce replacement and projected school and elder care |
| Retention | 5 | Surviving opening residents who stayed |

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
Newcomers begin contributing next year. Each year counts equally, so a
brief population spike adds little.

Sum annual ratings times weights over all 100 years. Divide by 1,000,000
for the score out of 100. Exact ties share placement. Public standings use
the average so far. Annual receipts cover the last resolved five years.
Individual records, pending plans and the seed stay outside live projections.
