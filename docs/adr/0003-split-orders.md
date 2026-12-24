# ADR 3: Split orders, with status on the seller order

Status: accepted

## Context

A buyer pays once for items from several sellers. One seller may ship today while
another cancels. A single status on the order cannot describe that.

## Decision

An `order` is what the buyer paid for. It is split into one `seller_order` per seller,
and only the seller order has a status.

```mermaid
stateDiagram-v2
  [*] --> placed
  placed --> paid
  placed --> cancelled
  paid --> fulfilled
  paid --> refunded
  fulfilled --> delivered
  delivered --> returned
  returned --> refunded
  cancelled --> [*]
  refunded --> [*]
```

- Transitions go through one function in Orders. It checks that the move is legal,
  updates the row only if the status is still what the caller saw, and writes a
  `seller_order_events` row in the same transaction.
- The buyer sees a status derived from the parts, such as "partly shipped".
- A partial refund does not change the status. The `refunds` rows hold the amount.

## Alternatives

**A status on the order with exceptions per item.** Every query then has to know the
exceptions.

**Fully separate orders per seller.** Easy for sellers, but the buyer would see several
charges for one purchase.

**Event sourcing.** We want the history, which the events table gives us. We do not
want to rebuild state from it on every read.

## Consequences

- Sellers can be given seller orders without ever seeing the parent order.
- Money has to be split exactly between seller orders. ADR 2 covers rounding.
- Listing a buyer's orders needs the parts as well, so that query must be written
  with care.
