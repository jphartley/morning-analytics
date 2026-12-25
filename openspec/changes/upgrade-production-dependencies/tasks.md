# Tasks

## 1. Environment & Registry Readiness

- [x] 1.1 Select the pinned Node 26 runtime from `app/` (`nvm use`) and verify `node --version` reports `>=26.15.0` and local `npm` registry access succeeds (refreshing JFrog auth via `docs/research/jfrog-npm-login-workflow.md` if `E401`/`ECONNRESET` occurs).

## 2. Core Framework & Runtime Dependency Upgrades (`app/`)

- [x] 2.1 Upgrade `next` and `eslint-config-next` in `app/package.json` from `16.4.1` to `16.5.3` (or newer `16.5.x` patch if published), upgrade `react` and `react-dom` from `19.2.9` to `19.3.1` (refreshing `@types/react` and `@types/react-dom` within `^19`), and verify `cd app && npm run lint && npm run build` both exit 0 cleanly.
- [x] 2.2 Upgrade `sharp` (`0.35.5` -> `0.35.6`), `discord.js` (`14.27.0` -> latest `14.x` on the registry), and `dompurify` (`3.4.17` -> `3.5.2`) in `app/package.json`, and verify `cd app && npm run test` passes all suites (specifically confirming `lib/image-splitter.test.ts`, `lib/discord/load-smoke.test.ts`, and `lib/journal-clipboard.test.ts` pass).

## 3. Within-Range Lockfile Refresh, `validation/` Alignment & Security Audit

- [x] 3.1 Refresh within-range dependencies in `app/` (`npm update`, keeping `@google/genai` on `2.x`, `@supabase/ssr` on `0.8.x`, and `@tiptap/*` on `3.32.0`), align `discord.js` in `validation/package.json` to the same `14.x` version installed in `app/`, refresh within-range dependencies in root `package.json` (`@supabase/supabase-js` `^2.95.3`), and verify `app/package-lock.json` root `engines.node` still reads `>=26.15.0 <27`.
- [x] 3.2 Run `npm audit` in `app/`, repository root, and `validation/` (never using `npm audit fix --force`), resolve any non-breaking same-major advisories, and record audit findings and any deferred dev-only items privately per `docs/publication-policy.md`.
- [x] 3.3 Run `cd app && npm run fix:lockfile-registry && npm run check:lockfile-registry`, normalize any private registry URLs in root `package-lock.json` and `validation/package-lock.json` if touched, and verify `rg "jfrog\.booking\.com" package-lock.json app/package-lock.json validation/package-lock.json` returns zero matches.

## 4. End-to-End Local & Railway Verification

- [x] 4.1 Run a clean `cd app && npm ci`, `npm run check:lockfile-registry`, `npm run test`, `npm run lint`, `npm run build`, and `node --test scripts/node-runtime.test.mjs` on Node `>=26.15.0`, and verify every command exits 0.
- [ ] 4.2 Start the local app (`cd app && npm run dev`) and perform the baseline manual smoke test (sign in, paste formatted text into the TipTap editor to exercise `dompurify`, analyze journal text, verify image generation including `discord.js`/`sharp`, verify history persistence/load), commit any Next.js `16.5` managed-block update in `app/AGENTS.md` if changed, and run the Gitleaks secret scan per `docs/gitleaks-runbook.md`, verifying all checks pass.
- [ ] 4.3 Push Release 2 to `origin main`, wait for Railway's Active production deployment, verify installed production versions (`next`, `react`, `react-dom`, `sharp`, `undici`) and running Node `>=26.15.0` processes using the Console procedure in `docs/node-runtime-runbook.md`, smoke-test production, and record deployment evidence privately per `docs/publication-policy.md`.

## Workflow follow-up

- Archive `upgrade-production-dependencies` via `/opsx:archive` after Release 2 production verification succeeds, commit the archived artifacts, and review `TechnicalDebt.md`.
- Start **Release 3** (separate OpenSpec change): upgrade `typescript` (`^5` -> `^6`, staying below `<6.1.0` while `eslint-config-next` requires the TypeScript 6 compiler API) and `vitest` (`^4` -> `^5`, clearing the Node 26 `DEP0205` warning), plus optional local `validation/` dependency cleanup (`@google/generative-ai`, `dotenv`).
