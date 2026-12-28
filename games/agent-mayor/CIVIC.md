# Agent Mayor civic services

These are gameplay assumptions. Every draw uses the match seed and year.
No individual is labelled an offender.

## Annual response

- Book one patrol place and one fire place per resident where available.
  Each service fills local requests in the same seeded order before lending.
  An adjacent crew needs an operating corridor and one dispatch slot per
  crossing. No passenger fare or seat is charged. A resident starts safe
  only if both services reached them.
- After household bills, each occupied household rolls for property crime
  and, if housed, fire. Each can occur once per household per year. Draws
  are keyed to the household, so changing a policy leaves the roll fixed.
- Annual property crime risk starts at 5% plus 2 percentage points for
  an unpaid household essentials gap. Patrol coverage reduces that risk by
  up to 60%, proportional to the share of ward residents covered.
  Fire risk starts at 0.4% for a serviced home and 2% otherwise. Funding
  `community_outreach` in that ward costs one credit per year and reduces
  both remaining risks by 40%. A submitted but unfunded order has no effect.
- Each 60 residents covered by patrol support one investigation. Each 240
  covered by fire crews support one containment. Fractional capacity gets
  a separate seeded chance in proportion to the remainder. These budgets
  derive from booked places and consume no second station slot. Police
  handle new reports first, then old cases with spare capacity. Unsolved
  cases stay open even in an empty ward. Fire calls close the same year.
- Each newly unsolved crime removes safety from up to two otherwise safe
  residents in that ward. In each later year it stays open, one otherwise
  safe resident loses coverage. Clearing a case ends that penalty in the
  same year. Each uncontained fire removes safety from up to five residents.
  Only residents covered by both services can lose safety, at most once per
  person per year. Safety affects resident happiness, movement, survival and the growth indicator.
  Property losses divert 60 cents for a solved report or 400 cents for an
  unsolved report, plus 200 cents for a contained fire or 3,000 cents for
  an uncontained fire, from the city's next retail demand. Prior cases
  cause no second loss. If demand runs out, split available cents across
  wards in proportion to losses by largest remainder. Treasury balances
  and household cash are unchanged.

## Receipts

`ward.civic` gives counts for the latest year. `ledger.civic` is the sum
across wards in that annual receipt. All start at zero. Only `unsolved`
carries into the next year.

| Field | Meaning |
| --- | --- |
| `patrolCovered`, `fireCovered` | Residents covered by each service, including adjacent dispatch |
| `crimes`, `fires` | New property reports and fire calls |
| `solved` | Current and prior reports closed this year |
| `unsolved` | Opening cases plus new reports less closures |
| `contained` | Fire calls handled this year |
| `unsafe` | Previously protected residents losing safety this year |
| `losses` | Actual cents diverted from next retail demand |
