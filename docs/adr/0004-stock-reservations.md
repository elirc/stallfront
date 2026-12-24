# ADR 4: Timed stock reservations

Status: proposed

## Context

Taking payment lasts from seconds to minutes. If we check stock only at the start, two
buyers can pay for one item. If we take stock when it enters a cart, abandoned carts
empty the shop.

## Decision

- Starting checkout reserves stock for 15 minutes. Carts reserve nothing.
- `stock_items` holds `on_hand` and `reserved`. Available stock is the difference.
- Reserving must be atomic: the availability check and the change happen in one
  statement, and no rows updated means there was not enough stock.
- Several variants are reserved in one transaction, in order of variant ID, so two
  checkouts cannot deadlock.
- Payment commits a reservation: `on_hand` and `reserved` both go down.
- A job runs every minute and releases expired reservations.
- Payment that arrives after expiry tries to reserve again, and refunds if it cannot.

## Alternatives

**`SELECT ... FOR UPDATE`, then update.** Correct, but it holds the lock for a round
trip, which hurts on popular items.

**Counters in Redis.** Faster, but then there are two sources of truth to reconcile.

**Allow overselling and apologise.** Some shops do. Our sellers are small and would
carry the cost.

## Consequences

- A popular item can show as sold out while someone decides whether to pay.
- `reserved` is a stored total of the active reservations, so it can drift. A daily job
  compares the two and reports differences.
- A single very popular variant is one hot row. We accept that at our size.
