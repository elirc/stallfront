# ADR 6: Transactional outbox and background jobs

Status: proposed

## Context

When an order is paid, we email the buyer and the sellers. If we queue the job before the
transaction commits, we may email about an order that was rolled back. If we queue it
after, a crash in between loses the email.

## Decision

- A service writes a row to `outbox_events` in the same transaction as its change.
- The worker reads unpublished rows with `FOR UPDATE SKIP LOCKED`, adds them to BullMQ
  and marks them published.
- Delivery is **at least once**. The outbox ID is the job ID, and every consumer must be
  safe to run twice.
- There is one queue per consumer domain, so a stuck email server does not delay payouts.
- Jobs retry five times with exponential backoff and then stay in the failed set, where
  back office can see and retry them.
- Payloads contain IDs, not copies of records. A consumer reads current data.

Scheduled work, such as expiring reservations, uses BullMQ job schedulers and does not
go through the outbox.

## Alternatives

**Calling the queue directly from services.** Less code, with exactly the gap described
above.

**PostgreSQL `LISTEN/NOTIFY`.** Notifications are lost when nobody is listening.

**A log such as Kafka.** Good at replay and at volume we do not have.

## Consequences

- Reactions lag by up to about a second, the polling interval.
- `outbox_events` grows quickly. Published rows are deleted after seven days.
- Events about the same order can be processed out of order. Consumers check the current
  state and do not assume a sequence.
