# Data model

Status: accepted. Once Phase 1 is merged, `packages/db/prisma/schema.prisma` is the
source of truth and this page explains the reasoning.

## Conventions

- Primary keys are UUIDv7, so new rows land at the end of the index.
- Orders also have a short public number such as `SF-10482913`. We never show a UUID to a buyer.
- Money is an integer in minor units with a currency code next to it, see
  [ADR 2](adr/0002-money.md). Rates are integers in basis points.
- Times are `timestamptz` in UTC.
- Statuses are PostgreSQL enums. Adding a value is cheap, removing one is a migration.
- Rows that others refer to are archived, not deleted.
- Table names are `snake_case` and plural. Prisma models are mapped to them.

## Identity and sellers

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ addresses : saves
  users ||--o{ seller_members : "acts for"
  users ||--o| staff_members : "may be"
  sellers ||--o{ seller_members : has
  sellers ||--o{ api_keys : issues
  sellers ||--o{ payouts : receives

  users {
    uuid id PK
    citext email UK
    text password_hash
    text display_name
    timestamptz disabled_at
  }
  sessions {
    uuid id PK
    uuid user_id FK
    text token_hash UK
    timestamptz expires_at
    timestamptz revoked_at
  }
  sellers {
    uuid id PK
    text slug UK
    text display_name
    enum status "applied, approved, suspended"
    int commission_bps
  }
  seller_members {
    uuid seller_id FK
    uuid user_id FK
    enum role "owner, manager, fulfilment"
  }
  staff_members {
    uuid user_id PK
    enum role "support, moderator, admin"
  }
```

## Catalog and inventory

```mermaid
erDiagram
  sellers ||--o{ products : lists
  categories ||--o{ products : groups
  categories ||--o{ categories : "parent of"
  products ||--|{ product_variants : "sold as"
  products ||--o{ product_images : shows
  product_variants ||--|| stock_items : "counted by"
  product_variants ||--o{ stock_reservations : "held by"
  product_variants ||--o{ stock_movements : "changed by"

  products {
    uuid id PK
    uuid seller_id FK
    uuid category_id FK
    text title
    enum status "draft, active, hidden, archived"
    tsvector search_vector
    int rating_count
    int rating_sum
  }
  product_variants {
    uuid id PK
    uuid product_id FK
    text sku
    jsonb options
    int price_minor
    char currency
  }
  stock_items {
    uuid variant_id PK
    int on_hand
    int reserved
    int low_stock_threshold
  }
  stock_reservations {
    uuid id PK
    uuid variant_id FK
    uuid checkout_id
    int quantity
    enum status "active, committed, released, expired"
    timestamptz expires_at
  }
```

What a buyer can order is `on_hand - reserved`. `stock_movements` is an append-only
record of why `on_hand` changed: sale, restock, return or correction.

## Cart, checkout and promotions

```mermaid
erDiagram
  carts ||--o{ cart_items : holds
  carts ||--o{ checkout_sessions : becomes
  checkout_sessions ||--o{ shipping_selections : "one per seller"
  sellers ||--o{ shipping_options : offers
  promotions ||--o{ promotion_redemptions : "used in"

  carts {
    uuid id PK
    uuid user_id "null for guests"
    text guest_token_hash UK
    enum status "open, converted, abandoned"
  }
  cart_items {
    uuid cart_id FK
    uuid variant_id FK
    int quantity
  }
  checkout_sessions {
    uuid id PK
    uuid cart_id FK
    enum status "open, placed, expired"
    jsonb shipping_address
    jsonb quote
    timestamptz expires_at
  }
  promotions {
    uuid id PK
    uuid seller_id "null for platform-wide"
    text code UK
    enum kind "percent, fixed, free_shipping"
    int value
    int max_redemptions
    timestamptz ends_at
  }
```

`quote` stores the full price breakdown the buyer saw. Placing the order uses that
quote, or fails with a clear message when it is out of date.

## Orders and payments

```mermaid
erDiagram
  orders ||--|{ seller_orders : "split into"
  seller_orders ||--|{ order_items : contains
  seller_orders ||--o{ seller_order_events : "history of"
  seller_orders ||--o{ shipments : ships
  seller_orders ||--o{ return_requests : "sent back by"
  orders ||--o{ payments : "paid by"
  payments ||--o{ refunds : "returned by"
  seller_orders ||--o{ refunds : "refunded by"
  seller_orders ||--o{ ledger_entries : earns
  payouts ||--o{ ledger_entries : settles

  orders {
    uuid id PK
    text number UK
    uuid buyer_id "null for guests"
    text email
    int total_minor
    char currency
    jsonb shipping_address
    timestamptz placed_at
  }
  seller_orders {
    uuid id PK
    uuid order_id FK
    uuid seller_id FK
    enum status
    int subtotal_minor
    int discount_minor
    int shipping_minor
    int tax_minor
    int total_minor
  }
  order_items {
    uuid id PK
    uuid seller_order_id FK
    uuid variant_id FK
    text title_snapshot
    int unit_price_minor
    int quantity
    int tax_minor
  }
  payments {
    uuid id PK
    uuid order_id FK
    text provider_ref UK
    enum status "pending, succeeded, failed"
    int amount_minor
  }
  refunds {
    uuid id PK
    uuid payment_id FK
    uuid seller_order_id FK
    int amount_minor
    enum status "pending, completed, failed"
  }
  ledger_entries {
    uuid id PK
    uuid seller_id FK
    uuid seller_order_id FK
    enum kind "sale, commission, refund, payout"
    int amount_minor
  }
```

Status lives on the seller order. The status of the whole order is derived from its
parts, see [ADR 3](adr/0003-split-orders.md). A seller's balance is the sum of their
ledger entries and is not stored as an editable number.

## Reviews, notifications, back office and platform

| Table | Purpose |
| --- | --- |
| `reviews` | One per buyer and order item, 1 to 5 stars, with a moderation status |
| `review_replies` | At most one seller reply per review |
| `notifications` | In-app messages, with `read_at` |
| `email_log` | What was sent, to which user, from which event |
| `disputes`, `dispute_messages` | A buyer's complaint about a seller order, and the thread |
| `moderation_cases` | Reported products, reviews and sellers |
| `audit_log` | Append-only: actor, action, target, before and after |
| `idempotency_keys` | Key, actor, request hash and stored response, kept for 24 hours |
| `webhook_events` | Raw provider events |
| `outbox_events` | Domain events waiting to be published, see [ADR 6](adr/0006-outbox-and-jobs.md) |

## Expected volume

The full seed creates the volume below. Counts marked with a tilde are estimates
that follow from the averages we chose.

| Table | Rows |
| --- | --- |
| `sellers` | 500 |
| `users` | 20,000 buyers, plus seller members and staff |
| `products` | 100,000 |
| `product_variants`, `stock_items` | ~250,000 each |
| `orders` | 400,000 |
| `seller_orders` | ~540,000 |
| `order_items` | ~950,000 |
| `seller_order_events` | ~2,000,000 |
| `payments` | ~410,000 |
| `reviews` | ~150,000 |

The data is skewed on purpose. A few sellers have most of the orders, a few products
have most of the reviews, and orders rise towards the end of the year. Evenly spread
data hides the problems that real shops have.
