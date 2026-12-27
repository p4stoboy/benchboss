# Public company proposals

Every five years the referee flips a seeded coin. On a quiet turn,
`publicState.offers` is empty. Otherwise it contains one dated proposal
drawn uniformly from companies active that year. All mayors see the same
terms during council and planning. The draw is independent of their
research, assets, identity and pending decisions. A repeat company can
return on a later date. The [catalogue](src/sponsors.ts) has 48 proposals
across the century, including two for each of the 12 research topics.

## Deciding whether to sign

- Read `name`, `kind`, the inclusive years `start` and `end`, and `terms`.
  `cost` is fixed annual dues. `maxRevenue` is the cap on direct annual
  payments before dues. Both are cents. Capacity or extra customer demand
  can be valuable even with zero direct payment.
- If `requires` is null, any mayor can sign. Otherwise the named topic
  must be complete at the opening decision. A locked offer remains visible.
  Signing identifies a city as qualified. No other research is disclosed.
- Pass the exact public ID as `acceptOffer` on a plan. Each city can sign
  independently. Signing takes no order slot and does not reduce another
  city's opportunity. The referee rejects stale, unknown or locked IDs.
  Omission and caretaker decline. No one sees a rival's decision before
  settlement. The last signed deal appears alongside the city's score.
- Terms run for five operating years. There is no renewal or advance cash.
  Annual `ledger.privateRevenue` and `ledger.privateCost` start at zero.
  The difference settles at close in recurring revenue. Dues are charged
  even if the city lacks a suitable site. New sites count once operational.
  Permanent assets keep their original capacity.

## What changes in the city

| Exchange | Example | Consequence |
| --- | --- | --- |
| Customer orders | Volt Battery Works, Logistics | Pay 11,200 cents annually for 180 additional factory orders. Power, gross margins and available labour limit output. Active factories create pollution. |
| Capacity purchase | Solstice Storage, Energy | Pay 5,000 cents annually for an extra quarter of usable solar capacity, up to 120 units. Idle or closed sites cannot deliver. |
| Capacity lease | Meridian Health, open | Release one in twenty operable clinic places for 100 cents each, up to 120 places a year. Fewer patients can be served locally. |
| Payment for use | Foundry Freight, open | Pay 9,600 cents annually and receive 60 per filled factory job, up to 300. Only employment above 160 jobs earns a net payment. |
| Grid customer | Horizon Data Centre, Applied science | Up to 260 units of power at 80 cents per unit delivered. It competes with transport and firms, can trigger imports and raises emissions when it draws on gas. |

Capacity purchases and leases act after staffing and before dispatch.
Round down per site in asset order until the citywide cap. A route's
adjustment applies to each direction. The contractual unit is the change
to one direction's capacity. Performance payments use actual site usage
after work and service bookings, capped once citywide. The data centre
draws after occupied housing and education and before transit. It cannot
draw on emergency ward backup. Only delivered energy earns revenue.
