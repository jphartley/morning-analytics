# Proposal

## Why

Node.js 22 is in Maintenance Long-Term Support (LTS) and reaches end of life on 30 April 2027, while Node.js 26 ("Lithium") entered Active LTS on 28 October 2026 with security support through 30 April 2029. Upgrading the runtime now — as Release 1 of a three-release modernization plan — moves local development and Railway production onto an active LTS line with a small, isolated blast radius before updating application and developer-toolchain dependencies in separate follow-up releases.

## What Changes

- **BREAKING (Runtime Policy)**: Require Node.js 26 Active LTS at version `26.15.0` or later within `26.x` (replacing Node 22 `>=22.23.4 <23`).
- Update repository-root `.nvmrc` and `app/.nvmrc` from `22` to `26`.
- Update `app/package.json` and `app/package-lock.json` root package metadata `engines.node` from `>=22.23.4 <23` to `>=26.15.0 <27`.
- Update `@types/node` in `app/package.json` (and lockfile) from `^22` to `^26` so TypeScript compile-time definitions match the Node 26 runtime, then normalize and verify public npm registry URLs in `app/package-lock.json`.
- Update OpenSpec delivery queue runtime configuration and checks (`.openspec-queue/config.json`, `scripts/openspec-queue.mjs`, `scripts/node-runtime.test.mjs`) to enforce Node 26 (`>=26.15.0 <27`).
- Preserve `app/mise.toml`'s Node-only `minimum_release_age_excludes = ["node"]` exception so Railway's Railpack builder can immediately adopt newly published Node 26 security releases without waiting for the 14-day release-age delay.
- Add a lightweight `discord.js` module-load smoke test in `app/` to narrow the current automated test gap around Discord/Midjourney loading on Node 26.
- Update active runtime documentation (`docs/node-runtime-runbook.md`, `docs/railway-deployment-plan.md`, `docs/github-railway-custom-domain.md`, `README.md`, `app/README.md`, `CLAUDE.md`, `AGENTS.md`, and current-policy notes in reference docs) to reflect Node 26 Active LTS.

### Staged Three-Release Roadmap (Scope Boundary)

To keep each deployment easy to verify and roll back if needed, this modernization is split into three separate releases:

1. **Release 1 (this change — `upgrade-node-26-lts`)**: Node 26 Active LTS runtime pins (`>=26.15.0 <27`), `@types/node@^26`, queue runtime enforcement, `discord.js` load smoke check, runtime docs, and Railway Node 26 runtime verification.
2. **Release 2 (follow-up change — out of scope here)**: Production framework and runtime dependency updates (`next` and `eslint-config-next` to `16.5.3`, `react` and `react-dom` to `19.3.1`, `sharp` to `0.35.6`, `discord.js` to latest `14.x`, plus lockfile refresh and audit).
3. **Release 3 (follow-up change — out of scope here)**: Developer toolchain major upgrades (`typescript` to `^6`, `vitest` to `^5`, plus optional local `validation/` script dependency cleanup).

## Capabilities

### New Capabilities

- (none)

### Modified Capabilities

- `node-version-pinning`: Update the project-level Node pin, package engine constraint, and candidate verification runtime requirements from Node 22 (`>=22.23.4 <23`) to Node 26 Active LTS (`>=26.15.0 <27`).

## Impact

- **Runtime declarations**: `.nvmrc`, `app/.nvmrc`, `app/package.json`, `app/package-lock.json`, `app/mise.toml` (verified preserved, comment updated).
- **Dependencies**: `@types/node` bumped from `^22` to `^26` (development dependency only; no production runtime package upgrades in this release).
- **Queue and runtime scripts**: `.openspec-queue/config.json`, `scripts/openspec-queue.mjs`, `scripts/node-runtime.test.mjs`.
- **Tests**: Existing 41 Vitest suites + `scripts/node-runtime.test.mjs`, plus a new lightweight `discord.js` load check in `app/`.
- **Deployment (Railway)**: Requires a fresh Railway build/deployment and post-deploy verification of the actual running Node 26 executable in the production container per `docs/node-runtime-runbook.md`. No Railway environment variables are added, changed, or removed.
- **Local setup**: Developers must run `nvm install 26 && nvm use` (refreshing local Node 26 to `>=26.15.0`, e.g., `26.15.1`) and `npm ci` in `app/`.
