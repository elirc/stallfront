# ADR 7: Sessions, API keys and the public API

Status: accepted

## Context

There are two kinds of client. Our own web app acts for a person. Seller integrations act
for a shop, from a server, with nobody present.

## Decision

**People get server-side sessions.** The cookie holds a random token and PostgreSQL holds
its hash. Signing out, changing a password or suspending an account ends the session
immediately.

**Integrations get API keys.** A key belongs to one seller, has scopes such as
`orders:read`, is shown once and is stored as a hash.

**Two route groups in one API.**

| Routes | Client | Auth | Stability |
| --- | --- | --- | --- |
| `/api/app/*` | our web app | session cookie | may change with the web app |
| `/api/v1/*` | integrations | API key | versioned, documented with OpenAPI |

Within `v1` we only add. Removing or changing a field needs `v2`, and `v1` then stays for
six months with a `Deprecation` header.

**Rate limits use a sliding window in Redis.** The default is 120 requests a minute per
key, and 10 a minute per IP address for sign-in. Responses include `RateLimit-*` headers.
If Redis is down, sign-in is refused and other routes are allowed through.

**Authorisation happens twice.** A guard checks the kind of actor. The service then
filters by the actor's own seller or buyer ID. A record that belongs to someone else
returns `404`, not `403`, so we do not confirm that it exists.

## Alternatives

**JWTs for sessions.** They save a lookup but cannot be revoked without a list to check,
which is the same lookup again.

**One route group for everyone.** Every change to our own screens would become a breaking
change for integrators.

## Consequences

- Each signed-in request costs one indexed query. We will cache it if we ever measure a
  problem.
- Some reads exist in both groups. They share a service and differ only in the controller.
