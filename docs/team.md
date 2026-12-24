# Team

These engineers are fictional and simulated by AI agents. See the note in the
[README](../README.md#about-the-team).

| Engineer | Level | Owns |
| --- | --- | --- |
| Maren Holt | Staff | Platform, `packages/*`, CI, local environment |
| Priya Raman | Senior | Cart, Promotions, Checkout |
| Tomasz Zielinski | Senior | Payments, `apps/mock-pay` |
| Leila Haddad | Senior | Identity, public API, rate limiting |
| Nora Whitfield | Senior | Web shell, design system, Back office |
| Aisha Bello | Mid | Catalog, search |
| Diego Fuentes | Mid | Inventory |
| Hannah Lindqvist | Mid | Orders, returns |
| Kenji Watanabe | Mid | Sellers, payouts, reports |
| Sam Okoro | Junior | Reviews, Notifications |

Owners build their domain's screens as well as its API. Nora reviews shared UI.

## How reviews are assigned

- The owner of a touched domain reviews the change. If the owner wrote it, someone from a
  neighbouring domain reviews it.
- Changes to migrations, authentication or money also need a senior or staff review.
- Sam's PRs are reviewed by a senior engineer, who explains the reasoning as well as the fix.

## Ownership in GitHub

`CODEOWNERS` only accepts real accounts that can write to the repository. Its entries
therefore point at the repository owner, with the responsible engineer named in a comment
beside each path. We do not use made-up `@handles`, because they could belong to real people.
