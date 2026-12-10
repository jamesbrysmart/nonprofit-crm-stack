# Docs Index

The first stop for repository guidance. Current product decisions and priorities are in [product/PRODUCT_DIRECTION.md](product/PRODUCT_DIRECTION.md); technical detail sits in the documents below.

## Product

- [product/PRODUCT_DIRECTION.md](product/PRODUCT_DIRECTION.md): canonical product source. Principles, architecture, agreed decisions, current priorities and areas under discussion.
- [product/FUNDRAISING_WORKING_GUIDE.md](product/FUNDRAISING_WORKING_GUIDE.md): how the product behaves for users, including imports, donor matching and the gift coding policy.

## Building and testing the app

- [apps-migration/INDEX.md](apps-migration/INDEX.md): technical documents for the fundraising app: workflow, platform reference, designs and the hardening backlog.
- [TESTING.md](TESTING.md): product guarantees and how to choose test evidence.
- [UX_UI.md](UX_UI.md): interface principles and as-built notes for our front components.
- [TWENTY_EXTENSIBILITY_WATCH.md](TWENTY_EXTENSIBILITY_WATCH.md): Twenty platform changes relevant to the app.

App-level setup lives with each app: [nonprofit-fundraising](../apps/fundraising/nonprofit-fundraising/README.md) and [Gift Aid](../apps/fundraising/gift-aid/README.md).

## Design inputs

Notes written before the current app, kept for the product discussions they inform. They are not decisions.

- [features/households.md](features/households.md), [features/gift-receipts.md](features/gift-receipts.md), [features/campaigns-appeals.md](features/campaigns-appeals.md), [features/recurring-donations.md](features/recurring-donations.md), [features/donation-reconciliation.md](features/donation-reconciliation.md)

## Legacy

`services/fundraising-service` is the retired hybrid runtime. Guidance that treats it, the nginx gateway or `localhost:3000`/`localhost:4000` as the normal local setup is legacy; its documents were removed in December 2026 and remain in git history.
