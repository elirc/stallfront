# ADR 1: Modular monolith with two processes

Status: proposed

## Context

Ten engineers own twelve domains. Checkout needs stock, orders and payments to agree
with each other. We also have slow work, such as email and reports, that must not
hold up a request.

## Decision

One NestJS codebase with one module per domain and one PostgreSQL database. It
starts in two ways from the same image: `api` serves HTTP and `worker` runs jobs.

A module exports one service. Importing anything else from another module, or
querying its tables, fails lint.

## Alternatives

**A service per domain.** Checkout would become a distributed transaction across
four services. We would pay for that every day, and nothing we have needs to scale
or deploy on its own yet.

**A single process that also runs jobs.** Simpler, but one heavy report would slow
every request, and a deploy would interrupt both.

## Consequences

- Placing an order can use one database transaction.
- Boundaries hold only while we keep them. The lint rule catches imports, but raw SQL
  can still reach any table, so reviewers have to look for it.
- `api` and `worker` always deploy together. A job queued by the old version can be
  picked up by the new one, so job payloads must stay backwards compatible.
- If a domain has to be split out later, its exported service is the seam.
