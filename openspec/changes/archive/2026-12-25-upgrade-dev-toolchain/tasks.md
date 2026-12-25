# Tasks

## 1. Environment & Registry Readiness

- [x] 1.1 Select the pinned Node 26 runtime from `app/` (`nvm use`) and verify `node --version` reports `>=26.15.0` and local `npm` registry access succeeds (refreshing JFrog auth via `docs/research/jfrog-npm-login-workflow.md` if `E401`/`ECONNRESET` occurs).

## 2. TypeScript 6 Upgrade & `@types/uuid` Cleanup (`app/`)

- [x] 2.1 Update `app/package.json` to set `"typescript": "~6.0.0"` (staying `<6.1.0` to satisfy `eslint-config-next@16.5.3`) and remove obsolete `"@types/uuid"`, update `app/tsconfig.json` to declare `"types": ["node"]`, install in `app/`, and verify `npx tsc --version` prints `6.0.x` and `app/package-lock.json` root `engines.node` still reads `>=26.15.0 <27`.
- [x] 2.2 Run `cd app && npx tsc --noEmit && npm run lint && npm run build` (fixing any TypeScript 6 strictness or ambient-type issues without adding `"ignoreDeprecations": "6.0"`) and verify all three commands exit 0 cleanly.

## 3. Vitest 5 Upgrade & ESM Config Migration (`app/`)

- [x] 3.1 Upgrade `vitest` in `app/package.json` from `^4.1.12` to `^5.1.2` (latest `5.x`), replace `app/vitest.config.ts` with `app/vitest.config.mts` using `import.meta.dirname` instead of `__dirname`, install in `app/`, and verify `npx vitest --version` prints `5.x`.
- [x] 3.2 Run `cd app && npm run test` (fixing any test affected by Vitest 5's `clearMocks: true` default or unawaited async assertions) and verify all unit/component suites pass with zero Node `DEP0205` (`module.register()`) or Vite CommonJS/ESM config warnings.

## 4. Local `validation/` Modernization

- [x] 4.1 Update `validation/package.json` to replace deprecated `@google/generative-ai` (`^0.21.0`) with `@google/genai` (`^2.32.0`) and upgrade `dotenv` from `^16.4.5` to `^17.2.4`, update `validation/test-prompt.mjs` to use `GoogleGenAI` (`ai.models.generateContent` with `process.env.GEMINI_MODEL || "gemini-2.5-flash"`), reinstall in `validation/`, and verify `node --check validation/test-prompt.mjs validation/test-discord.mjs validation/test-midjourney.mjs` passes and `validation/test-prompt.mjs` imports `@google/genai` cleanly without network calls.

## 5. Audit, Lockfile Normalization & End-to-End Verification

- [x] 5.1 Run `npm audit` in `app/` and `validation/` (never using `npm audit fix --force`), normalize lockfiles with `cd app && npm run fix:lockfile-registry && npm run check:lockfile-registry` plus public-registry normalization on `validation/package-lock.json`, verify `rg "jfrog\.booking\.com" package-lock.json app/package-lock.json validation/package-lock.json` returns zero matches, and record audit results privately per `docs/publication-policy.md`.
- [x] 5.2 Run a clean `cd app && npm ci && npm run check:lockfile-registry && npx tsc --noEmit && npm run test && npm run lint && npm run build`, `node --test scripts/node-runtime.test.mjs`, and the Gitleaks secret scan per `docs/gitleaks-runbook.md`, verifying every command exits 0.
- [x] 5.3 Push Release 3 to `origin main`, confirm Railway's Active production build succeeds under TypeScript 6 / Node `>=26.15.0` and the app loads normally, and record deployment evidence privately per `docs/publication-policy.md`.

## Workflow follow-up

- Archive `upgrade-dev-toolchain` via `/opsx:archive` after Railway build verification succeeds, commit the archived artifacts, and review `TechnicalDebt.md` (closing out the three-release Node 26 modernization sequence).
