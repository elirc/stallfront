# Architecture

Status: accepted. This describes the system we intend to build. When the code and
this document disagree, one of them is wrong, so raise it.

Related: [domain map](domain-map.md), [data model](data-model.md),
[decision records](adr/README.md), [delivery plan](delivery-plan.md).

## What we are building

Stallfront is a marketplace. Buyers fill one cart with products from several
sellers and pay once. Each seller sees, ships and gets paid for only their own
part. Staff handle disputes, moderation and oversight.

Three things make this harder than a single shop, and they shape most decisions here:

1. **One payment, many sellers.** A purchase is split into one seller order per
   seller. Those parts move independently and can be refunded independently.
2. **Stock is contended.** Two buyers can want the last unit at the same moment.
3. **Payment results arrive late, twice, or out of order.** The provider tells us
   what happened through webhooks, and we do not control their timing.

## System overview

```mermaid
flowchart LR
  subgraph clients [Clients]
    web["web: React SPA<br/>storefront, seller portal, back office"]
    integ["Seller integrations"]
  end
  subgraph app [Stallfront]
    api["api: NestJS over HTTP"]
    worker["worker: same code,<br/>job processors"]
  end
  pg[("PostgreSQL")]
  redis[("Redis")]
  pay["mock-pay: payment provider"]
  mail["Mailpit: mock email"]
  files["Local volume: mock image storage"]

  web -->|session cookie| api
  integ -->|API key, /api/v1| api
  api --> pg
  api -->|rate limits, enqueue| redis
  redis --> worker
  worker --> pg
  api -->|create intent, refund| pay
  pay -->|signed webhooks| api
  worker --> mail
  api --> files
```

| Process | Responsibility | Local port |
| --- | --- | --- |
| `web` | Vite dev server, or static files in the built image | 5170 |
| `api` | HTTP only. Never runs a job inline. | 4100 |
| `worker` | Outbox relay, queue processors, scheduled jobs | none |
| `mock-pay` | Pretends to be a payment company, including being slow and repeating itself | 4200 |
| `postgres` | System of record | 5460 |
| `redis` | Queues and rate-limit counters. Losing it must not lose an order. | 6390 |
| `mailpit` | Catches outgoing mail | 8030 |

`api` and `worker` are one codebase and one image with two entry points. See
[ADR 1](adr/0001-modular-monolith.md).

## Repository layout

```text
apps/
  api/           NestJS. src/main.ts serves HTTP, src/worker.ts runs jobs
    src/modules/ one folder per domain, see the domain map
    src/platform auth guards, errors, logging, outbox, queues
  web/           React and Vite
    src/storefront, src/seller, src/admin, src/shared
  mock-pay/      the mock payment provider
packages/
  db/            Prisma schema, migrations, client, seed scripts
  contracts/     zod schemas and types shared by api and web
  money/         integer money arithmetic
  config/        typed environment loading
  testing/       factories and database helpers
e2e/             Playwright
docs/            this folder
```

## Rules inside the API

- **A module owns its tables.** Other modules call its exported service. They do
  not query its tables or import its internals. A lint rule enforces the imports.
- **Synchronous calls** are for work that must succeed or fail with the request,
  such as reserving stock during checkout.
- **Domain events** are for reactions that can happen a moment later, such as
  sending an email. They go through the outbox, see
  [ADR 6](adr/0006-outbox-and-jobs.md).
- **Controllers** validate input with a contract schema, call one service and map
  the result. They contain no business rules.
- **Transactions** are opened by the service that owns the use case and passed
  down explicitly. A transaction never spans a network call.

## Request path

1. A request ID is assigned, or taken from `x-request-id`, and added to every log line.
2. Rate limiting runs, keyed by API key, then session, then IP address.
3. Authentication resolves an actor: guest, buyer, seller member, staff or API key.
4. A role guard checks the actor type. The service then checks that the actor may
   touch this particular record. **The guard alone is not enough.**
5. The body, query and parameters are parsed with zod. Unknown fields are rejected.
6. Errors leave as `application/problem+json` with a stable `code`.

## Checkout, end to end

```mermaid
sequenceDiagram
  participant B as Buyer
  participant C as checkout
  participant I as inventory
  participant O as orders
  participant P as payments
  participant M as mock-pay

  B->>C: start checkout
  C->>C: price cart, tax, shipping, coupons
  C->>I: reserve stock for 15 minutes
  B->>C: place order with an Idempotency-Key
  C->>O: create order and seller orders (placed)
  C->>P: create payment
  P->>M: create intent
  M-->>B: confirm payment
  M->>P: webhook payment.succeeded
  P->>O: mark seller orders paid
  O->>I: turn the reservation into a stock decrement
  O-->>B: email, through the outbox
```

If payment never arrives, a scheduled job expires the reservation, cancels the
order and frees the stock. If payment arrives after expiry, the payment is
refunded automatically instead of overselling.

## Search

Product search uses PostgreSQL: a generated `tsvector` column with a GIN index for
text, and `pg_trgm` for typo tolerance. At 100,000 products this does not justify
running a separate search engine. We would revisit that at several million
products, or if relevance tuning became a product feature.

## Security baseline

- Passwords are hashed with scrypt. Session and API tokens are stored as hashes.
- Cookies are `HttpOnly` and `SameSite=Lax`. Unsafe methods also check `Origin`.
- Every seller query is scoped by the seller in the session, never by an ID in the URL.
- Webhooks are verified by HMAC over the raw body, with a timestamp tolerance.
- Staff actions that change someone else's data are written to the audit log.
- Logs carry IDs and never carry names, addresses, emails or tokens.

## Quality gates

| Level | Tool | What it covers |
| --- | --- | --- |
| Unit | Jest | Money, tax, promotions, state machine transitions |
| Integration | Jest with real PostgreSQL and Redis | Services, authorisation, concurrency, webhooks |
| End to end | Playwright | Buy, fulfil, refund, dispute |
| Clean clone | GitHub Actions | `docker compose up`, migrate, seed, health checks |

Mocks are used only at the edge of the system. Database behaviour is tested
against a database.

## Tooling versions

| Tool | Version | Note |
| --- | --- | --- |
| Node | 22 LTS | |
| TypeScript | 5.9.3 | ts-jest and typescript-eslint do not accept 7.x yet |
| NestJS | 11.x | 12 ships only ES modules, which Jest runs behind an experimental flag |
| Prisma and `@prisma/client` | 7.10.1 | pinned together, the 8.x CLI has no matching client |
| PostgreSQL | 18 | |
| Redis | 8 | BullMQ 6 on top |
| React, Vite | 19.x, 8.x | React Router 7, because 8 needs a newer Node 22 |
| Jest, Playwright | 30.x, 1.66.x | |
| pnpm | pinned in `package.json` | installed through Corepack |
