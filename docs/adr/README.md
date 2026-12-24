# Architecture decision records

An ADR records a decision that is expensive to reverse, along with what we gave up.
Smaller calls go in the [decisions log](../decisions-log.md).

| # | Decision | Status |
| --- | --- | --- |
| 1 | [Modular monolith with two processes](0001-modular-monolith.md) | Proposed |
| 2 | [Money as integer minor units](0002-money.md) | Proposed |
| 3 | [Split orders, with status on the seller order](0003-split-orders.md) | Proposed |
| 4 | [Timed stock reservations](0004-stock-reservations.md) | Proposed |
| 5 | [Payments, idempotency and webhooks](0005-payments-and-webhooks.md) | Proposed |
| 6 | [Transactional outbox and background jobs](0006-outbox-and-jobs.md) | Proposed |
| 7 | [Sessions, API keys and the public API](0007-auth-and-public-api.md) | Proposed |
| 8 | [Migrations without downtime](0008-migrations.md) | Proposed |

To change a decision, write a new ADR that supersedes the old one. Do not edit an
accepted ADR beyond its status line.
