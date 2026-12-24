# Delivery plan

Status: proposed. PR counts are estimates.

A foundation comes first, followed by six two-week sprints. The sprint dates are
simulated, and PR and review timestamps on GitHub are real.

| Stage | Simulated dates | Outcome | PRs |
| --- | --- | --- | --- |
| Foundation | before 5 Oct 2026 | Everything starts, one trivial request works end to end | ~8 |
| Sprint 1 | 5 to 16 Oct | Sign up, sign in, list a product | ~9 |
| Sprint 2 | 19 to 30 Oct | Search, stock levels, guest and buyer carts | ~9 |
| Sprint 3 | 2 to 13 Nov | Check out and pay | ~10 |
| Sprint 4 | 16 to 27 Nov | Sellers join, ship and get notified | ~10 |
| Sprint 5 | 30 Nov to 11 Dec | Returns, refunds, reviews, coupons, payouts | ~10 |
| Sprint 6 | 14 to 25 Dec | Back office, public API, reports, full data volume | ~10 |

## Foundation

Workspace and tooling, Compose file, base schema, contracts and money packages, API and
worker shells, outbox, web shell, test harness, and CI with a clean-clone check.

## Sprint 1: accounts and catalog

- Registration, sign-in, sessions, password reset, roles
- Categories, products and variants, with draft and active states
- Image upload to mock storage
- Storefront home, category and product pages

## Sprint 2: finding things and the cart

- Text search, filters, sorting, pagination
- Stock levels, movements and manual corrections
- Guest cart, buyer cart, and merging them at sign-in
- Address book

## Sprint 3: checkout and payment

- **Cross-domain:** reserving stock during checkout, and expiring reservations
- Shipping options per seller, tax by region
- **Cross-domain:** placing an order, splitting it and taking payment
- `mock-pay` with signed webhooks, delays and repeats
- Order confirmation and order history

## Sprint 4: selling

- Seller onboarding with staff approval, and seller members
- Listing management in the portal
- Fulfilment: packing, tracking numbers, delivery updates
- In-app notifications and email
- Ledger entries and commission

## Sprint 5: after the sale

- **Cross-domain:** returns with refunds and restocking
- Coupons and promotions at checkout
- Reviews, ratings and seller replies
- **Cross-domain:** mock payouts
- Low-stock alerts

## Sprint 6: oversight and scale

- Back office: disputes, moderation, audit log
- **Cross-domain:** resolving a dispute with a refund
- Public API v1, API keys, rate limits, OpenAPI document
- Sales reports
- Seed at full volume, and fixes for what it shows

## Definition of done for a sprint

1. Lint, type checks and tests pass in CI on `main`.
2. `docker compose up` works from a clean clone, with migrations and the small seed.
3. The sprint's main journey is covered by a Playwright test.
4. A sprint note lists what shipped, what slipped, and why.
