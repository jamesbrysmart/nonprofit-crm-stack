## Purpose

This is the core Fundraising for Twenty app, intended for the Twenty Marketplace. Specialist capabilities belong in extension apps (such as `../gift-aid`), and organisation-specific work in `apps/custom/`.

Read [PRODUCT_DIRECTION.md](../../../docs/product/PRODUCT_DIRECTION.md) for agreed decisions, current priorities and what is still under discussion. Don't treat discussion items as agreed scope.

## Working Posture

- Keep work app-local by default.
- When several intake routes make the same fundraising decision, share one named rule rather than fixing each route separately.
- Prefer Twenty-native commands, front components, host affordances, variables, and metadata before inventing custom equivalents.
- Keep fundraising policy and workflow interpretation in app-local TypeScript modules rather than letting it spread through front components and metadata.
- Treat front components as workflow shells.
- Treat metadata as durable fact storage and be cautious about storing operator-facing meaning that may be better derived in code.

## Local Context

Start with local files first:

- `README.md` for current scope, structure, and seed-data notes
- [docs/UX_UI.md](../../../docs/UX_UI.md) for UI principles; use `twenty-ui` components by default
- `src/constants/` for app-level identifiers
- `src/__tests__/` for the current test shape
- feature folders under `src/` for app-local workflow and domain logic

If wider product or migration context is needed and is not available locally, defer rather than guessing.

## Local Conventions

- Prefer feature folders for domain code.
- Keep front components thin where possible.
- Treat existing `universalIdentifier` values as stable assets.
- Make metadata changes in small, coherent groups.
- Use `twenty-ui` for front-component UI; fall back to the shared primitives in `src/front-components/front-component-ui.tsx` only where `twenty-ui` has no equivalent.
- Judge workarounds against the Twenty platform as it is now: it changes quickly, so prefer the current scaffold pattern and record platform limits in `docs/apps-migration/` rather than building around them silently.
- Before adding a custom UI pattern, check whether Twenty-native UI or host affordances already cover it.

## Good Local Tasks

- component implementation inside an already-decided workflow
- UI refinement within the existing workflow semantics
- localized bug fixes with clear expected behavior
- test additions around existing app behavior
- tight refactors that preserve current behavior and boundaries
- route, metadata, or front-component wiring within an agreed piece of work

## Escalate Instead Of Deciding

Defer to the user or a higher-context agent when work would:

- change workflow semantics or introduce a new operator mental model
- change intake-routing behavior or trust/staging rules
- add or redefine persisted fields whose meaning may be better derived
- introduce a new boundary to another service or a wider repo concern
- reshape synced metadata identities instead of extending them additively
- expand scope beyond the agreed work without an explicit reason
- depend on wider product or migration context that is not available locally

## Validation

Use the [fundraising testing strategy](../../../docs/TESTING.md) to choose
verification. See [Local Validation](README.md#local-validation) for commands
and disposable workspace prerequisites.
