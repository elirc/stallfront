# ADR 2: Money as integer minor units

Status: proposed

## Context

Prices pass through discounts, tax, commission and refunds, and are then split
between sellers. In floating point `0.1 + 0.2` is not `0.3`. Small errors add up, and
the payment provider rejects a refund that is one cent too large.

## Decision

- Amounts are integers in the currency's minor unit, in columns ending `_minor`, with
  a `currency` column beside them.
- Rates are integers in basis points, so 8.25% is `825`.
- All arithmetic goes through `packages/money`. It refuses to mix currencies and to
  accept a non-integer.
- Tax is rounded half up, once per line item. Totals are sums of rounded lines.
- A discount across several lines is allocated by largest remainder, so the parts
  always add up to the whole.
- Amounts are formatted only in the UI.

We launch with USD only. The currency column is there so that adding another does
not require rewriting history.

## Alternatives

**`numeric` columns.** Exact in PostgreSQL, but they reach JavaScript as decimal
objects that people convert to numbers sooner or later.

**Rounding once on the order total.** Closer to the exact figure, but then a single
line cannot be refunded cleanly.

## Consequences

- API responses carry `{ "amountMinor": 1999, "currency": "USD" }`, which surprises
  integrators once.
- 32-bit integers stop at about 21 million dollars. That is fine per order. Sums in
  reports must be cast to `bigint`.
