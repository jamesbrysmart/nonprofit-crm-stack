# Agent Guide (dev-stack)

How AI agents and contributors work in the `dev-stack/` superproject. This is the canonical working guide for every agent tool used here (Claude Code, Codex and others); tool-specific files such as `CLAUDE.md` import or defer to it.

## Sources Of Truth (read before acting)
Verify against code and config rather than relying on plausible commands or memory. If docs conflict, check the code, ask, and propose a docs fix.

- Docs map: `docs/INDEX.md`
- Product decisions, current priorities and areas under discussion: `docs/product/PRODUCT_DIRECTION.md` (agreed decisions are separated from proposals; don't treat a proposal as scope)
- User-facing product behaviour: `docs/product/FUNDRAISING_WORKING_GUIDE.md`
- Technical guidance, designs and the hardening backlog: `docs/apps-migration/INDEX.md`
- App setup and conventions: `apps/fundraising/nonprofit-fundraising/README.md` and `AGENTS.md`; the Gift Aid extension in `apps/fundraising/gift-aid/`
- Testing strategy: `docs/TESTING.md`
- UI principles: `docs/UX_UI.md`

When the question is about Twenty behaviour, SDK surface or supported implementation shape:

- inspect `services/twenty-core` first
- then the repo notes in `docs/apps-migration/` (`TWENTY_APP_DEV_WORKFLOW.md`, `TWENTY_NATIVE_REFERENCE.md`)
- use web docs only when local code and docs are insufficient, to confirm released behaviour, or when asked

## Defaults
- Prefer small, reversible changes. If a proposal affects architecture, wiring, or workflows, write a short plan first.
- No workarounds or hacky fixes by default. If something fails, stop and surface the root cause. Only propose a workaround if it’s truly the least-cost path and you’ve checked with the user first. MVP status doesn’t justify accruing avoidable debt.
- Prefer tidy code over compatibility shims or fallback aliases. When renaming, moving, or replacing code, update callers and delete stale paths rather than leaving fallbacks that can hide missed references or real bugs.
- Prefer deletion over addition when code is pre-client, unversioned, or confirmed legacy. Before adding fallback handling for an old field, component, route, or file, verify whether that old path should still exist; if not, remove the stale references instead.
- Do not add compatibility re-exports, ignored-field filters, legacy branches, or "just in case" abstractions unless backward compatibility is explicitly required.
- Add abstractions only when they remove current duplication, clarify a current workflow, or protect an important runtime boundary.
- Assume docs can drift: if something looks stale, verify against code/config rather than trusting the doc.
- For Twenty-specific questions, prefer local verification in `services/twenty-core` and repo docs before browsing the web. Do not default to web search when the answer is likely visible in the checked-out code or local reference notes.
- Keep changes scoped to the repo/submodule you’re working in; don’t “tidy up” unrelated areas unless asked.

## Operating model
- Several agent sessions may work in this repository, often in the same checkout, coordinated by the user. Product direction is set in review sessions; implementation happens in development sessions.
- Record decisions in the repo (`docs/product/PRODUCT_DIRECTION.md` and the linked docs), not only in a tool's private memory, so every session and tool can rely on them.
- App-local guidance lives in each app's `AGENTS.md`.

## Git + submodules (important)
This repo is a superproject with submodules under `services/`.

- **Shared checkout:** other sessions may use the same checkout. Before every commit, confirm the current branch is the one you expect (`git rev-parse --abbrev-ref HEAD`) and that `git diff --cached --name-only` lists only your files; stage files explicitly rather than with `git add -A`. Don't switch branches, stash or discard changes that another session may own; ask first. Prefer taking turns in one checkout over worktrees.
- Branch naming: feel free to create your own branch names without needing to ask.

- Always run `git status` (superproject) before and after edits; call out any submodule pointer changes explicitly.
- Do not update submodule pointers (or run `git submodule update --remote`) unless explicitly asked.
- If a task requires changes in a submodule:
  - Commit inside the submodule repo first.
  - Then update the superproject pointer in `dev-stack/` in a separate commit (only if/when requested).
- If there is risk of accidental pointer updates, stop and ask before staging/committing.

## Permissions & safety gates
- If a task requires elevated permissions in the environment, ask for approval rather than stopping.
- Ask for permission before any git command that is not read-only.
  - Read-only (ok by default): `git status`, `git diff`, `git log`, `git show`, `git rev-parse`, `git branch --show-current`, `git remote -v`, `git submodule status`.
  - Requires permission first: `git add`, `git commit`, `git checkout`/`git switch`/`git restore`, `git reset`, `git clean`, `git merge`/`git rebase`/`git cherry-pick`, `git pull`/`git push`/`git fetch`, `git submodule update`, and anything that moves pointers or discards work.
- Elevated-permission commands (environment-specific). Always request escalation when needed rather than retrying silently.
- `docker` / `docker compose` (any command that touches the Docker socket).
- legacy fundraising-service smoke scripts or gateway-path checks.
- `git push` (requires network + credentials outside the sandbox).
- API testing scripts that require Docker context or host networking (e.g., `curl` against container-only endpoints) should request escalation.
- For escalated commands that commonly run long (image pulls, compose bring-up), use a longer timeout by default so they do not require repeated approvals.
- Ask for permission before destructive or state-changing ops (e.g., `docker compose down -v`, wiping volumes, mass deletes).

## Commands, tooling, and tests (defaults)
- Prefer `docker compose` (v2). Explain flags briefly when suggesting commands.
- Do not assume the old local Docker gateway workflow is current. Use the app-first guidance in `README.md` and `docs/apps-migration/TWENTY_APP_DEV_WORKFLOW.md`.
- In `services/twenty-core`, use Yarn/Nx commands; avoid `npx` patterns that Yarn 4 blocks.
- For Twenty code/API/doc questions, search `services/twenty-core` and the local app docs before using external search.
- Ask before running long/broad suites or slow Docker pulls/builds, especially if they change local state.
- If a command fails due to transient infra (pulls, network, flakey healthchecks), retry once; if it still fails, stop and ask rather than guessing system-level fixes.

## “Definition of done” (adapt to scope)
- Run the smallest relevant checks for the packages you touched (lint/typecheck/tests).
- If a change alters behavior/config/ops, propose the smallest doc updates needed (see next section).

## Session wrap-up prompts
- Before ending a coding session, proactively propose the smallest relevant check command(s) based on files changed.
- For docs or workflow questions about the fundraising app, check `apps/fundraising/nonprofit-fundraising/README.md` before falling back to older cross-repo notes.
- Treat `services/fundraising-service` checks as legacy-only unless the task explicitly touches that code.
- For wiring/compose/gateway changes: confirm first that the task is intentionally about the legacy integrated runtime before proposing Docker-based checks.
- If a file grows materially during iteration (large services/components), it’s fine to defer refactoring while the behavior is still in flux, but before “ready to ship” propose a split/extraction pass so we don’t commit hard-to-maintain 1000-line files.
- Prefer brief comments that explain *why* a non-obvious decision exists (trade-offs, constraints, safety checks), not what the code is doing line-by-line.

## Documentation hygiene (session wrap-up)
When a work session changes behavior, workflow, or assumptions, propose a tiny “docs delta” at the end:
- record agreed product decisions in `docs/product/PRODUCT_DIRECTION.md`'s decision table, and keep proposals in its "under discussion" section.
- `README.md` only for onboarding-level changes.
- If guidance is duplicated across docs, make one doc canonical and replace duplicates with links.
- Delete obsolete plans, worklogs and superseded guidance rather than adding historical banners; git history keeps them. Keep research, design rationale and platform findings that are still useful. Check references before deleting.

## Docs consistency (avoid contradictions)
- When editing any documentation file, do a quick “internal consistency scan” before finishing:
  - skim earlier sections you might contradict,
  - search the doc for key terms you changed (feature names, env vars, commands),
  - reconcile conflicting statements rather than appending “but also…” notes.
- If information is context-dependent (local dev vs hosted pilot), add a short scope note so guidance doesn’t conflict.

## UI changes (our code)
- Before UI/interface changes in our code, consult `docs/UX_UI.md` for general guidelines (Tailwind conventions, UX principles).
- After UI changes, update the “as-built” notes in `docs/UX_UI.md` so the doc stays aligned with reality.

## Third-party fork policy: `services/twenty-core`
- Default: do not modify `services/twenty-core` (treat as third-party forked code).
- Exception: only change it when explicitly approved by the user (e.g., a critical bugfix). Keep diffs minimal and document the rationale in the relevant doc.

## Operational guardrails (common pitfalls)
- Avoid wiping volumes/data (`docker compose down -v`) unless explicitly confirmed.
- Be careful with environment-variable overrides: shell-exported values can override `.env` (verify when values “refuse” to change).
- Let Twenty own its migrations/boot sequence; avoid “helpful” manual DB setup unless the runbooks explicitly call for it.
