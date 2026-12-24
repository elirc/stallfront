# ADR 5: Payments, idempotency and webhooks

Status: accepted

## Context

The network fails at the worst moment. A buyer double-clicks, a request times out after
the provider has already charged, or the provider delivers the same webhook twice. None
of that may charge or refund someone twice.

## Decision

**The mock provider is a real HTTP service.** `mock-pay` has its own process and sends
signed webhooks. It can be told to be slow, fail, repeat a webhook or send them out of
order, so tests can cover those cases.

**Requests that move money need an `Idempotency-Key` header.** We store the key with the
actor, a hash of the request and the response. The same key and request returns the
stored response. The same key with a different request returns `422`.

**Webhooks decide the outcome.** The browser returning from payment only shows a waiting
page. The handler:

1. verifies the HMAC signature over the raw body, and rejects old timestamps
2. records the event under the provider's event ID
3. applies its effect at most once, in the same transaction as the record
4. answers `200` quickly, and leaves slow work to a job

**We ask as well as listen.** A job looks up payments that have been pending for over ten
minutes, in case a webhook was lost.

## Alternatives

**A stub inside the API.** Easier to write, but it would never be late, duplicated or out
of order, which are the cases worth handling.

**Trusting the browser redirect.** Buyers close tabs.

## Consequences

- An order can stay `placed` for a few seconds, and the UI has to show that well.
- Webhooks can arrive before our own request to the provider returns. Handlers look a
  payment up by the reference we generated, not by the provider's.
- Idempotency records are deleted after 24 hours by a job.
