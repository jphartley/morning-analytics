# Tasks

## 1. Local Node 26 Runtime & Core Pin Alignment

- [x] 1.1 Refresh local Node 26 via `nvm install 26 && nvm use` and verify `node --version` reports a stable `v26.x` release at or above `26.15.0`.
- [x] 1.2 Update root `.nvmrc` and `app/.nvmrc` to `26`, update `app/mise.toml`'s comment while preserving `minimum_release_age_excludes = ["node"]`, and verify both `.nvmrc` files read `26` and `app/mise.toml` retains the Node-only exclusion.
- [x] 1.3 Update `app/package.json` `engines.node` to `>=26.15.0 <27` and `@types/node` to `^26`, refresh `app/package-lock.json` (using JFrog login if local npm requires it), run `cd app && npm run fix:lockfile-registry && npm run check:lockfile-registry`, and verify root lockfile `packages[""].engines.node` matches `>=26.15.0 <27` with zero private registry URLs.

## 2. Delivery Queue Runtime Enforcement & Tests

- [x] 2.1 Update `.openspec-queue/config.json` (`requiredNodeMajor: 26`), update fallback major `22` defaults and example error message in `scripts/openspec-queue.mjs`, and verify `node scripts/openspec-queue.mjs doctor` passes on the active Node 26 runtime.
- [x] 2.2 Update `scripts/node-runtime.test.mjs` to cover the Node `26.15.0` security floor (below-floor rejection, patched PATH selection, `fnm` fallback on `26`, and invalid pin error) and verify `node --test scripts/node-runtime.test.mjs` passes all cases.

## 3. Application Compatibility, Discord Load Check & Runtime Docs

- [x] 3.1 Add a lightweight Vitest smoke test under `app/lib/discord/` verifying `discord.js` and the local Discord trigger/listener modules load cleanly on Node 26 without opening live network connections, and verify `cd app && npm run test` passes with the new test included.
- [x] 3.2 Run `cd app && npm run lint && npm run build` under Node 26 (resolving any `@types/node@^26` type tightenings if surfaced) and verify both lint and production build exit 0 cleanly.
- [x] 3.3 Update active Node runtime documentation (`docs/node-runtime-runbook.md`, `docs/railway-deployment-plan.md`, `docs/github-railway-custom-domain.md`, `README.md`, `app/README.md`, `CLAUDE.md`, `AGENTS.md`, and current-policy notes in `docs/prd.md`, `docs/research/railway-npm-ci-failure.md`, `docs/research/jfrog-npm-login-workflow.md`, `docs/app-repo-hygiene-queue-readiness.md`, and `docs/openspec-queue-followup-handoff.md`) to specify Node 26 Active LTS (`26` / `>=26.15.0 <27`), and verify with `rg` that no active instruction still prescribes Node 22 / `22.23.4`.

## 4. End-to-End Local & Railway Verification

- [x] 4.1 Run a clean `cd app && npm ci`, `npm run check:lockfile-registry`, `npm run test`, `npm run lint`, `npm run build`, and `node --test scripts/node-runtime.test.mjs` on Node `>=26.15.0`, and verify every command exits 0.
- [x] 4.2 Start the local app (`cd app && npm run dev`) and perform the baseline manual smoke test (sign in, analyze journal text, verify image generation, verify history persistence/load), plus run the Gitleaks secret scan per `docs/gitleaks-runbook.md`, and verify all checks pass with no regressions or leaks.
- [x] 4.3 Push Release 1 to `origin main`, inspect the Railway Active deployment Build Logs for the actual Mise-installed Node 26 version, run the Console process verification loop from `docs/node-runtime-runbook.md` to confirm running `node` processes are `>=26.15.0`, smoke-test production, and record deployment evidence in the private operations record per `docs/publication-policy.md`.

## Workflow follow-up

- Archive `upgrade-node-26-lts` via `/opsx:archive` after Release 1 production verification succeeds, commit the archived artifacts, and review `TechnicalDebt.md`.
- Start **Release 2** (separate OpenSpec change): upgrade `next` and `eslint-config-next` (`16.4.1` -> `16.5.3`), `react` and `react-dom` (`19.2.9` -> `19.3.1`), `sharp` (`0.35.5` -> `0.35.6`), `discord.js` (`14.27.0` -> latest `14.x`, aligned with `validation/`), refresh within-range lockfile entries, run `npm audit` and registry normalization, and verify production.
- Start **Release 3** (separate OpenSpec change): upgrade `typescript` (`^5` -> `^6`, keeping below `6.1` while `eslint-config-next` requires the TypeScript 6 compiler API) and `vitest` (`^4` -> `^5`), plus optional local `validation/` SDK cleanup.
