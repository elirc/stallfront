# ADR 8: Migrations without downtime

Status: proposed

## Context

Our largest tables will have hundreds of thousands to millions of rows, and old and new
code run side by side during a deploy. A migration that is instant on a laptop can block
every checkout in production.

## Decision

Prisma Migrate generates migrations and we edit the SQL before review. Changes are made in
steps, each of which is deployed separately and can be rolled back:

1. **Expand.** Add the new column or table. Nothing reads it yet.
2. **Write both.** New code writes the old and new shape.
3. **Backfill** in batches from a script, not in a migration.
4. **Switch reads**, behind a flag if the change is risky.
5. **Contract.** Drop the old shape in a later release.

For tables with more than 100,000 rows:

- create indexes with `CREATE INDEX CONCURRENTLY`, alone in their own migration
- add constraints as `NOT VALID` and validate them in a separate migration
- do not add a column with a volatile default, or change a column's type in place
- set `lock_timeout` to five seconds, so that a blocked migration fails and does not queue
  every other query behind it

The PR for a migration states which locks it takes, how long it took on the full seed, and
how to undo it.

## Alternatives

**A maintenance window.** Simple and honest, but sellers work in every time zone.

**Down migrations.** They are rarely tested and cannot restore dropped data. We roll the
code back and fix the schema forward.

## Consequences

- One logical change can take three or four PRs.
- `CREATE INDEX CONCURRENTLY` can leave an invalid index if it fails, and somebody has to
  drop it by hand.
- We need the full seed to test this honestly.
