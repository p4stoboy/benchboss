# Private proposals

A mayor sees one private proposal or none before each five-year plan. The
referee draws against the match seed, city index and first operating year
(1, 6, …, 96). There is a one-in-four chance of no approach. Otherwise it
selects uniformly from the eligible sponsors, or returns none if no sponsor
qualifies. Each needs a plant or workplace of the indicated kind with
positive condition at the decision. New orders cannot change this draw.
There is no draw between decisions or after the century ends.

Send the proposal's exact `id` as `acceptOffer` on the plan. Omission or
caretaker declines. A mismatched, expired or unavailable ID invalidates
the plan. The referee supplies all terms, and the decision consumes no
construction order. An accepted agreement runs for the five years
`start` through `end` inclusive. It never renews automatically. No proposal
has an up-front payment, creates an asset or changes nameplate capacity.

| Sponsor and kind | Eligible starting years | Annual exchange |
| --- | --- | --- |
| Traders' Guild (`market`) | 1–40, shops | Pay 6,000 cents for 60 additional shop orders before capacity limits. Power, margins and hiring still determine sales. |
| Foundry Freight (`freight`) | 1–65, factory | Pay 9,600 cents in dues and earn 60 cents per filled factory job, up to 300 jobs. This is a payroll incentive independent of export shipments. |
| Meridian Health (`clinic`) | 16–100, clinic | Release one in twenty staffed clinic places to the private network, up to 120 places, for 100 cents each. |
| Reserve Power (`grid`) | 36–100, gas plant | Hold one in ten operable gas units in reserve outside dispatch, up to 250 units, for 50 cents each. The idle reserve burns no fuel. |
| Solstice Storage (`solar`) | 51–100, solar | Pay 5,000 cents to increase usable solar generation by one quarter, up to 120 extra units. |

The private view gives the sponsor `name`, `kind`, plain-language `terms`,
annual fixed `cost` and gross annual `maxRevenue` in cents. The operating
adjustments apply after staffing and before power dispatch, rounding down
per eligible site in asset order up to the citywide cap. They include
newly opened sites of the relevant kind. A closed site earns nothing.
Removing the last site leaves fixed fees payable through expiry.

Annual ledger fields `privateRevenue` and `privateCost` start at zero.
The difference settles as recurring revenue at closing. No receipts
finance the current opening. Dues are withheld from the guaranteed
six-credit grant even if the contract delivers no benefit.
