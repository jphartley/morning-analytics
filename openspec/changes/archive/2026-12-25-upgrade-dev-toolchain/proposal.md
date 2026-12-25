# Proposal

## Why

With Release 1 (`upgrade-node-26-lts`) and Release 2 (`upgrade-production-dependencies`) completed and archived on Node 26 Active Long-Term Support (LTS) and Next.js `16.5.3`, the repository's core developer toolchain still sits on older major lines (`typescript@^5`, `vitest@^4`), carries a redundant `@types/uuid` stub, and leaves `validation/` on the deprecated `@google/generative-ai` SDK and `dotenv@^16`. Completing Release 3 brings the compiler, test runner, and local validation utilities onto current maintained releases with zero production runtime behavior change.

## What Changes

- Upgrade `typescript` in `app/package.json` from `^5` (`5.9.3`) to `^6.0.0` (staying `<6.1.0` to satisfy `eslint-config-next@16.5.3`'s peer dependency `>=4.8.4 <6.1.0`), and update `app/tsconfig.json` for TypeScript 6 defaults (explicit `"types": ["node"]` and any compiler-strictness fixes surfaced by `tsc --noEmit` / `next build`).
- Upgrade `vitest` in `app/package.json` from `^4.1.12` to `^5` (latest `5.x`, currently `5.1.2`), clearing the Node 26 `DEP0205` (`module.register()`) deprecation warning, and convert `app/vitest.config.ts` to an ES module configuration (`app/vitest.config.mts` using `import.meta.dirname`) to eliminate Vite 8's CommonJS/ESM config warning.
- Remove obsolete `@types/uuid` (`^10.0.0`) from `app/package.json`, since `uuid@13.0.2` ships its own TypeScript declarations (`./dist/index.d.ts`).
- Modernize local `validation/` dependencies: replace deprecated `@google/generative-ai` (`^0.21.0`) with `@google/genai` (`^2.32.0`, matching `app/package.json`), update `validation/test-prompt.mjs` to use the `@google/genai` client API, and upgrade `dotenv` from `^16.4.5` to `^17.2.4` (matching root `package.json`).
- Refresh and normalize public npm registry URLs in `app/package-lock.json` and `validation/package-lock.json`, and run `npm audit` across `app/` and `validation/`.

### Staged Three-Release Roadmap (Final Release)

1. **Release 1 (completed & archived — `upgrade-node-26-lts`)**: Node 26 Active LTS runtime pins (`>=26.15.0 <27`), `@types/node@^26`, queue runtime enforcement, `discord.js` load smoke check, and Railway Node 26 verification.
2. **Release 2 (completed & archived — `upgrade-production-dependencies`)**: Same-major production framework and runtime dependency updates (`next`/`eslint-config-next@16.5.3`, `react`/`react-dom@19.3.1`, `sharp@0.35.6`, `discord.js@14.28.1`, `dompurify@3.5.2`), within-range lockfile refresh and audit, and Railway production verification.
3. **Release 3 (this change — `upgrade-dev-toolchain`)**: Developer-toolchain major upgrades (`typescript@^6.0.0`, `vitest@^5`), removal of redundant `@types/uuid`, and `validation/` SDK cleanup (`@google/genai`, `dotenv@^17`).

## Capabilities

### New Capabilities

- (none — `skip_specs: true` is declared in `.openspec.yaml` because this developer-toolchain and local-script maintenance change alters no externally observable product behavior)

### Modified Capabilities

- (none)

## Impact

- **App developer toolchain & config**: `app/package.json`, `app/package-lock.json`, `app/tsconfig.json`, `app/vitest.config.ts` → `app/vitest.config.mts`, and minimal TypeScript/test adjustments if TypeScript 6 or Vitest 5 (`clearMocks: true`) surfaces issues.
- **Local validation scripts**: `validation/package.json`, `validation/package-lock.json`, `validation/test-prompt.mjs`.
- **Railway deployment**: Production runtime behavior does not change, but Railway's `next build` invokes TypeScript during build — verify `npm run build` locally and confirm Railway's build succeeds after pushing to `origin main`. No Railway environment variables or Supabase schema migrations are added, changed, or removed.
- **Explicitly deferred**: TypeScript `7.x` (blocked until `eslint-config-next` and `typescript-eslint` drop the `<6.1.0` compiler API requirement) and ESLint `10.x` (not needed while `eslint@^9` is actively supported by `eslint-config-next@16.5.3`).
