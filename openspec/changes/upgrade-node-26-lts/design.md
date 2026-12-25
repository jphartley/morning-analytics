# Design

## Context

See `proposal.md` for motivation and the three-release modernization roadmap.

Today, the repository pins Node 22 (`22` in `.nvmrc` and `app/.nvmrc`; `>=22.23.4 <23` in `app/package.json` and `app/package-lock.json`; `requiredNodeMajor: 22` in `.openspec-queue/config.json` and fallback defaults in `scripts/openspec-queue.mjs`). `app/mise.toml` exempts `node` from Railpack's 14-day Mise release-age delay so newly published Node security patches are adopted immediately on Railway.

Pre-upgrade exploration established:
- All 421 `engines.node` declarations in `app/package-lock.json` for active runtime and development packages already permit Node 26 (`next@16.4.1`, `sharp@0.35.5`, `discord.js@14.27.0`, `vitest@4.1.12`, `jsdom@30.1.3`, `eslint@9.39.4`, `typescript@5.9.3`).
- Static searches found zero uses of APIs removed in Node 26 across `app/` and `scripts/`.
- Existing unit and component tests (40 Vitest suites / 301 tests, including native `sharp` 2x2 grid splitting, plus 6 `scripts/node-runtime.test.mjs` tests) pass on Node 26.
- Railway's Railpack installs `libatomic1` automatically for Node 25+ Linux binaries and resolves Node 26 through Mise.
- Automated test coverage has four known gaps that inform verification: no unit tests for `discord.js` / Midjourney (`app/lib/discord/*`), no browser end-to-end (E2E) suite, Supabase Row-Level Security (RLS) integration tests are skipped unless `AUTH_TEST_CONFIG` is configured, and container runtime checks must be executed in Railway after deployment.

## Goals / Non-Goals

**Goals:**
- Align every runtime pin source (`.nvmrc`, `app/.nvmrc`, `app/package.json`, `app/package-lock.json`, `.openspec-queue/config.json`, `scripts/openspec-queue.mjs`) on Node 26 Active Long-Term Support (LTS) with minimum `>=26.15.0 <27`.
- Align TypeScript compile-time Node API definitions (`@types/node@^26`) with the Node 26 runtime while keeping the lockfile clean of private registry URLs.
- Preserve `app/mise.toml`'s Node-only release-age exception for Railway builds.
- Add a lightweight `discord.js` module-load smoke test so basic Node 26 compatibility of the Discord client package is exercised automatically in Vitest.
- Update active runtime runbooks and developer instructions so local setup and Railway verification match Node 26.

**Non-Goals:**
- Upgrading production framework or runtime packages (`next`, `eslint-config-next`, `react`, `react-dom`, `sharp`, `discord.js`) — deferred to **Release 2** so runtime and application dependency changes are deployed and verified independently.
- Upgrading major developer-toolchain packages (`typescript@^6`, `vitest@^5`, `eslint@^10`) or cleaning up local `validation/` dependencies — deferred to **Release 3**.
- Changing Railway environment variables or Supabase schema/policies.
- Adding a full browser end-to-end (E2E) testing framework (Playwright/Cypress).

## Decisions

### 1. Jump directly from Node 22 to Node 26 Active LTS (skip Node 24)
- **Choice**: Pin `26` (`>=26.15.0 <27`).
- **Rationale**: Node 26 entered Active LTS on 28 October 2026 with security support through 30 April 2029, whereas Node 24 is already in Maintenance LTS (end of life 30 April 2028). Moving straight to Node 26 avoids repeating a runtime migration next year while every current dependency already supports Node 26.
- **Alternative considered**: Moving to Node 24 Maintenance LTS first. Rejected because it adds a second migration with no compatibility benefit for this dependency tree.

### 2. Set the minimum floor to the latest security release (`>=26.15.0 <27`)
- **Choice**: `.nvmrc` selects `26` (rolling latest stable 26.x, currently `26.15.1`), while `engines.node` requires `>=26.15.0 <27`.
- **Rationale**: Matches the established pattern from Node 22 (`22` + `>=22.23.4 <23`): the floor enforces the 9 December 2026 Node security release while allowing newer 26.x patches automatically without pinning a single patch version.
- **Alternative considered**: Pinning `>=26.15.1 <27` or an exact `26.15.1`. Rejected because `26.15.1` is a non-security patch release and exact patch pins block automatic adoption of future security patches.

### 3. Bundle `@types/node@^26` in Release 1, defer all other dependency upgrades
- **Choice**: Bump `@types/node` from `^22` to `^26` in `app/package.json` and `app/package-lock.json` during Release 1, while deferring `next`, `react`, `sharp`, `discord.js`, `typescript`, and `vitest` to Releases 2 and 3.
- **Rationale**: `@types/node@^26` is a development-only type package (compatible with our installed `typescript@5.9.3`, which exceeds its 5.6+ requirement) that ensures TypeScript checks our code against actual Node 26 APIs during `npm run build` and `npm run lint`. Keeping production dependencies untouched isolates Railway runtime verification to a single variable.
- **Alternative considered**: Leaving `@types/node` at `^22` until Release 2 or bundling all Tier 2 production packages into Release 1. Rejected to keep compile-time types truthful while keeping production blast radius minimal.

### 4. Keep `scripts/node-runtime.mjs` version-agnostic and update config/defaults/tests
- **Choice**: Leave `scripts/node-runtime.mjs` generic (it already parses arbitrary `major.minor.patch` floors), update `.openspec-queue/config.json` (`requiredNodeMajor: 26`), update fallback defaults and example error text in `scripts/openspec-queue.mjs`, and update `scripts/node-runtime.test.mjs` to test the Node `26.15.0` boundary.
- **Rationale**: Preserves the tested runtime-selection architecture without unnecessary churn.

### 5. Add a lightweight `discord.js` import/load smoke test
- **Choice**: Add a focused Vitest test verifying that `discord.js` and our Discord trigger/listener modules load cleanly on Node 26 without opening real network connections.
- **Rationale**: Closes the sharpest automated visibility gap for `serverExternalPackages: ["discord.js", "sharp"]` (`sharp` already has `image-splitter.test.ts`; `discord.js` currently has none), while keeping real Midjourney completion covered by manual smoke testing.

### 6. Follow-up release sequencing (captured for continuity)
- **Release 2 (Next change after Release 1 production verification)**: Upgrade `next` and `eslint-config-next` (`16.4.1` -> `16.5.3`), `react` and `react-dom` (`19.2.9` -> `19.3.1`), `sharp` (`0.35.5` -> `0.35.6`), `discord.js` (`14.27.0` -> latest `14.x`, aligned with `validation/`), refresh within-range lockfile entries, run `npm audit` and lockfile registry normalization, and smoke-test auth, analysis, Midjourney images, and history.
- **Release 3 (Following Release 2)**: Upgrade `typescript` (`^5` -> `^6`; note TypeScript `7.x` remains blocked while `eslint-config-next` requires `typescript <6.1.0`) and `vitest` (`^4` -> `^5`, clearing the Node 26 `DEP0205` deprecation warning), plus optional `validation/` SDK cleanup.

## Risks / Trade-offs

- **Local private npm registry leakage in `app/package-lock.json`** → Updating `@types/node` locally through `~/.npmrc` (JFrog) can write private registry URLs into `app/package-lock.json`. Mitigation: run `cd app && npm run fix:lockfile-registry` and verify `npm run check:lockfile-registry` passes before committing.
- **Stricter `@types/node@^26` types** → `@types/node` v26 tightened `crypto` buffer/encoding types and `child_process` error shapes. Mitigation: run `npm run build` and `npm run lint` to surface any type errors early and fix only minimal affected sites.
- **Vitest 4 `DEP0205` warning on Node 26** → Expected harmless deprecation warning (`module.register()`) under Vitest 4.1.12; does not affect production. Mitigation: document as known until Release 3 upgrades Vitest to v5.
- **Railway container runtime drift** → A green build summary does not prove the deployed container is running Node `>=26.15.0`. Mitigation: follow `docs/node-runtime-runbook.md` post-deploy Console verification to inspect actual running `/proc/*/exe --version` processes and record production evidence privately per `docs/publication-policy.md`.
- **Untested live Midjourney / browser flows in Vitest** → Automated tests do not hit live Discord gateways or run a browser. Mitigation: perform local and post-deploy manual smoke tests (sign in, analyze text, verify image generation, verify history load) before moving on to Release 2.

## Migration Plan

1. **Local runtime refresh**: Run `nvm install 26 && nvm use` from `app/` and confirm `node --version` is `>=26.15.0` (e.g., `v26.15.1`).
2. **Update runtime pins, types, queue config, tests, and docs**: Edit `.nvmrc`, `app/.nvmrc`, `app/package.json` (`engines.node` and `@types/node`), refresh `app/package-lock.json` (and normalize registry URLs), update `app/mise.toml` comment, update `.openspec-queue/config.json`, `scripts/openspec-queue.mjs`, `scripts/node-runtime.test.mjs`, add the `discord.js` load test, and update active docs.
3. **Local verification**: Run `node --test scripts/node-runtime.test.mjs`, `cd app && npm ci`, `npm run check:lockfile-registry`, `npm run test`, `npm run lint`, `npm run build`, local smoke test, and the Gitleaks secret scan per `docs/gitleaks-runbook.md`.
4. **Deploy to Railway & verify**: Push to `origin main`, wait for Railway's Active deployment, inspect Build Logs for the actual Mise-installed Node 26 version, and run the Console process verification loop from `docs/node-runtime-runbook.md` (recording deployment evidence in the private operations record).
5. **Rollback**: If Railway fails to build or run on Node 26, revert the single Release 1 commit on `main` and redeploy — no database migrations, storage changes, or Railway environment variable edits are involved.
