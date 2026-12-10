# Marketplace readiness

Updated: 2026-12-10
Status: release requirements and publication gates for the core app. Marketplace preparation is priority 5 in [PRODUCT_DIRECTION.md](../product/PRODUCT_DIRECTION.md); release scope is under discussion there. Technical tasks live in the [hardening backlog](APP_HARDENING_BACKLOG.md).

## Release requirements

- **Installation:** no fictional data on install; sample data only when explicitly requested (post-install currently seeds fixtures). Fresh installation produces the intended starting state.
- **Unsupported paths:** mock or unsupported behaviour (such as Gift Aid's mock HMRC submission, in the extension) is unmistakable and restricted.
- **Permissions:** the app's role is reviewed against actual workflows; restricted users and scoped API keys are verified on app routes, with denied writes read back.
- **Configuration and security:** missing or invalid settings, secret handling, public donation endpoints, Stripe signature checks and duplicate events are validated, including Stripe replay protection with concurrent real deliveries.
- **Limits:** batch and query limits (100 rows per batch) are tested at and beyond the limit and disclosed; untested high-volume throughput is not advertised.
- **Listing material:** listing metadata, assets, an accurate Twenty compatibility range, package contents and licence material; public setup and support copy separate from developer documentation.
- **Ownership:** durable npm and repository ownership and an active release workflow.
- **Compatibility:** the app works on the current Twenty Cloud server. App SDK pins change only for a concrete need.

## Open release decisions

1. Initial audience. Assisted implementation by 3Trees Digital is agreed; the precise audience is open.
2. How Stripe and donation forms behave when a workspace has no Stripe credentials.
3. Installation starting state and the sample-data option.
4. Public name, publisher and support identity, package name, repository and licence (package.json declares MIT).

## Registration on Twenty Cloud

Twenty's registration service refuses catalog updates when a registration with the same universal identifier already exists as a tarball, local or OAuth-only install. Imara's Cloud workspace has the app installed from a private tarball with the same identifier, so a public npm listing on that Cloud instance may be blocked.

- Keep the same identifier; don't rotate it to work around this.
- Publishing on another instance doesn't prove visibility on Twenty Cloud.
- Question for Twenty before publication: can a public listing coexist with an existing tarball registration of the same identifier on Cloud, and if not, what supported change allows listing without upgrading that workspace?

## Candidate validation

- App lint, typecheck and unit tests; build with the selected toolchain; inspect distribution files, lock file, metadata, assets, and the absence of secrets and unintended fixtures.
- Compare identifiers and schema against the last deployed baseline (0.1.14) before release.
- Install into an empty disposable workspace: onboarding, permissions, missing secrets, empty states, no fixtures, and the core gift, staging, batch and rollup journeys.
- Stripe: separate workspace credentials, public donation flows, real test-mode webhook delivery, renewals, retries, duplicates and failure recovery.
- Core installed without the Gift Aid extension and with declaration capture off; the extension has [its own validation](../../apps/fundraising/gift-aid/SETUP.md#validation).
- Browser checks of forms, side panels, selected-record commands and record pages.
- Upgrade from the previous version with records and configuration retained.

## Publication gates

- Package, repository, licence, support and provenance decisions settled.
- Public scope and limitations match actual behaviour.
- The Cloud registration question has an evidenced answer.
- Candidate artefact and validation record reviewed; first public version chosen above 0.1.14.
- Recovery and support responsibility assigned.
- After publication: verify the package, catalog visibility and a fresh installation in a non-client workspace.
