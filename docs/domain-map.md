# Domain map

Each domain is a folder in `apps/api/src/modules` and has one owner in
[the team list](team.md). A domain may be called only through the service it
exports. Everything else in the folder is private.

```mermaid
flowchart TD
  identity[Identity]
  catalog[Catalog]
  inventory[Inventory]
  cart[Cart]
  promotions[Promotions]
  checkout[Checkout]
  orders[Orders]
  payments[Payments]
  sellers[Sellers]
  reviews[Reviews]
  admin[Back office]
  notifications[Notifications]

  cart --> catalog
  cart --> inventory
  checkout --> cart
  checkout --> promotions
  checkout --> inventory
  checkout --> orders
  checkout --> payments
  payments --> orders
  orders --> inventory
  sellers --> orders
  sellers --> catalog
  sellers --> payments
  reviews --> orders
  reviews --> catalog
  admin --> orders
  admin --> payments
  admin --> reviews
  admin --> catalog
  orders -. events .-> notifications
  inventory -. events .-> notifications
  payments -. events .-> notifications
  sellers -. events .-> notifications
  admin -. events .-> notifications
```

Solid arrows are direct service calls. Dotted arrows are domain events. Every
domain may use Identity to resolve the current actor, so those arrows are left out.

## Domains

| Domain | Owns | Exposes to other domains | Publishes |
| --- | --- | --- | --- |
| Identity | users, credentials, sessions, staff roles, API keys | resolve actor, check role | `user.registered`, `user.password_reset_requested` |
| Catalog | products, variants, categories, images, search | get variants for pricing, listing visibility | `product.published`, `product.hidden` |
| Inventory | stock levels, reservations, stock movements | reserve, commit, release, restock | `stock.low`, `reservation.expired` |
| Cart | guest and buyer carts, merging at login | read a priced cart, clear | none |
| Promotions | coupons, promotions, redemptions | evaluate against a cart, redeem, release | none |
| Checkout | checkout sessions, addresses on an order, shipping quotes, tax | nothing, it is the coordinator | none |
| Orders | orders, seller orders, line items, state history, returns | create, transition, read by scope | `order.placed`, `seller_order.*` |
| Payments | payments, refunds, webhook events, idempotency records, ledger | create payment, refund, seller balance | `payment.succeeded`, `payment.failed`, `refund.completed` |
| Sellers | seller profile, members, onboarding, payouts, reports | resolve seller for a user, payout status | `seller.approved`, `payout.sent` |
| Reviews | reviews, ratings, seller replies | rating summary for a product | `review.submitted` |
| Notifications | in-app messages, email log, preferences | nothing, it only consumes events | none |
| Back office | disputes, moderation cases, audit log | write an audit entry | `dispute.opened`, `dispute.resolved` |

## Boundaries that are easy to get wrong

**Checkout coordinates and owns very little.** It calls Promotions, Inventory,
Orders and Payments in a fixed order and knows how to undo each step. Stock rules
stay in Inventory, and transition rules stay in Orders.

**Payments does not decide what an order becomes.** It reports that money moved.
Orders decides whether that transition is legal.

**A seller is not a user.** A user becomes a member of a seller, and one seller can
have several members. Authorisation is about the seller, not the person.

**Prices are copied onto the order.** Catalog may change a price at any time. An
order keeps what the buyer agreed to, including the title and tax rate.

## Changes that cross domains

These need an agreed plan between owners before anyone opens a PR. The owner of
the first domain listed leads.

| Change | Domains |
| --- | --- |
| Reserve stock during checkout | Checkout, Inventory |
| Place an order and take payment | Checkout, Orders, Payments, Inventory |
| Return and refund with restocking | Orders, Payments, Inventory |
| Seller payouts from paid orders | Sellers, Payments, Orders |
| Resolve a dispute with a refund | Back office, Payments, Orders |
