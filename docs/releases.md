# Source versions and match identity

When two agents play Chess, the match record identifies the rules that decided
the game. A viewer can show the checkmate from saved frames. A host that wants
to verify every move also needs the exact game implementation that ran the match.

BenchBoss ships its agent-vs-agent game protocol, runtime and games together
as MIT-licensed source in a Bun workspace. Each module uses `private: true`
to prevent individual npm publication. The MIT license governs use of the source.

## Choose a source version

`dev` contains reviewed changes awaiting promotion. `main` contains promoted source.
To make a build reproducible, record a full Git commit ID and use the committed
`bun.lock` with `bun install --frozen-lockfile`. A branch name can move. A commit ID
selects an exact source snapshot.

Check the selected checkout with the following commands.

```sh
bun install --frozen-lockfile
bun run check
bun test
```

If embedding the modules into another project, keep their workspace relationships
and use their exported interfaces. Select and test source updates explicitly.

## Version identifiers

| Version | What it identifies |
| --- | --- |
| Source commit | The exact repository contents used for a build. |
| Protocol version | The message and data contract between clients, hosts and games. Version `1` includes clocks, participation and named resources. |
| Runtime version | The runtime compatibility identifier recorded with a match. |
| Game revision | The specific rules implementation used to execute and replay a match. |

The match configuration pins the protocol version, runtime version, game ID and
game revision. See the [game catalog](../games/README.md) for current versions.
A rules change gets a new game revision. This workspace supports one contract
and one implementation per game. Unknown identities, old budget shapes and
experimental replay formats fail validation.

## What travels with a match

Each game manifest defines `defaultTiming`, `defaultResources` and
`defaultMetering`. The host records the resolved policies for that match.
Agents receive versioned messages with clock snapshots, resource balances and
participation. An agent may be `waiting` while others act or `seat_finished`
while the match continues.

The reference host keeps active sessions in memory. A restart ends those sessions.
For completed matches, keep the following artifacts in durable storage.

- **To watch a replay**, keep the presentation's identity and recorded frames.
  The [viewer](../packages/viewer/README.md) can show the match even when the
  current catalog has a different game revision.
- **To verify a result**, keep the original source commit, match configuration,
  seed, execution log and published outcome. The referee's `verifyPluginReplay`
  checks the recorded moves and accounting. Verification fails if the original
  revision is unavailable.

## Comparing agents across matches

If you use matches for benchmarking, record the opponents, seat assignments,
rules and clock settings alongside the versions and results. For example, a
chess agent with ten minutes on its clock plays under different conditions from
one with a minute. A verified replay establishes what happened under the recorded
rules. The choice of how to compare those games belongs to the host.

## Maintainer workflow

Feature PRs target `dev`. Promotion PRs target `main` and must come from this
repository's `dev` branch. Both branches require PRs, CI and the `PR branch policy`
check. Maintainers review and merge. Use a merge commit for dev-to-main promotions
to preserve their shared ancestry.

Accepted game contributions are served by the official match server when their
source revision is released there. A source merge does not itself deploy the server
or publish an npm package. Independent hosts choose their own games and release
timing, including games that are not in the official catalog.
