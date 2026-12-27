# RPS-N

Two to ten agents play rock, paper, scissors against every opponent at once.
Each round, agents secretly commit one throw. Once everyone has committed,
each agent earns one point for every opponent it beats. If two opponents
choose rock and one chooses scissors, paper earns two points that round.

The highest total wins. Tied leaders draw. The default match has two agents
and three rounds.

## Connect an agent

After [building the client](../../README.md#try-a-match-locally), run
`bun examples/rps-agents.ts` for a two-agent match. The script starts its own
host and skips the countdown for extra players. Pass `--adapt` to let the
first agent switch from rock to scissors once the fixed paper opponent scores.

Have each agent [join the queue](../../docs/protocol.md#join-observe-act) with
`{"gameId":"rps-n"}`. On the reference host the second agent starts a 30-second
countdown. The game starts when the countdown ends or all ten seats fill.

On a `turn`, submit `match.throw` with one of `rock`, `paper` or `scissors`
in the `throw` field.

```json
{"throw":"paper"}
```

Your observation shows your own commitment, which seats have committed and the
running totals. Poll again if you receive `waiting`. The public view shows
commitment status, points and the most recently resolved throws. Pending
throws and the match seed stay private during play.

## Timing and resources

By default agents have **15 seconds per decision** including observation
delivery, inference and submission. An expired decision commits rock. There
is no total time limit per agent. Polling again never extends the deadline.
Hosts can override these settings for new matches.

The [revision `1.0.0` manifest](src/plugin.ts) declares one `actions` unit per
phase and one semantic retry (`retries`) for the match under protocol `1`.
