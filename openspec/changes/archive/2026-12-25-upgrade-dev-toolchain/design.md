# Design

## Context

See `proposal.md` for motivation and the completed three-release roadmap.

After Release 1 (`upgrade-node-26-lts`, commits `5fdbd3c` / `3ec1a5d`) and Release 2 (`upgrade-production-dependencies`, commits `2ec2c9f` / `5f31dc1`), the codebase runs on Node 26 Active Long-Term Support (LTS) (`>=26.15.0 <27`), `next@16.5.3`, `react@19.3.1`, `sharp@0.35.6`, `discord.js@14.28.1`, `dompurify@3.5.2`, `@google/genai@2.32.0`, and `@supabase/supabase-js@2.120.1`.

Current developer-toolchain baseline inspected in the repository:
- `app/package.json` declares `typescript: "^5"` (`5.9.3`), `vitest: "^4.1.12"` (`4.1.12`, with `vite@8.4.5` in lockfile), `eslint: "^9"` (`9.39.5`), `eslint-config-next: "16.5.3"`, and `@types/uuid: "^10.0.0"` alongside `uuid: "^13.0.0"` (`13.0.2`).
- `eslint-config-next@16.5.3` declares `"peerDependencies": {"eslint": ">=9.0.0", "typescript": ">=4.8.4 <6.1.0"}` because `typescript-eslint` still requires the TypeScript 6 compiler API.
- `app/tsconfig.json` already enables `"strict": true`, `"module": "esnext"`, `"moduleResolution": "bundler"`, `"jsx": "react-jsx"`, and `"noEmit": true`, and does **not** use deprecated `baseUrl` or `target: "ES5"`, **but** it omits `compilerOptions.types`.
- `app/vitest.config.ts` uses ESM `import` statements alongside CommonJS `__dirname` in a package without `"type": "module"`, triggering Vite 8's CommonJS/ESM config warning; running Vitest `4.1.12` on Node 26 also emits `(node) [DEP0205] DeprecationWarning: module.register() is deprecated`.
- Static inspection of `app/` tests confirmed all `vi.mock()` and `vi.hoisted()` calls are top-level, zero tests use removed `test.sequential`, and existing `.resolves`/`.rejects` assertions are awaited.
- `uuid@13.0.2` declares `"types": "./dist/index.d.ts"` in its own `package.json`, making `@types/uuid@^10.0.0` redundant.
- `validation/package.json` still depends on deprecated `@google/generative-ai@^0.21.0` (used solely by `validation/test-prompt.mjs`) and `dotenv@^16.4.5`, while `app/` uses `@google/genai@^2.13.0` (`2.32.0`) and repository root uses `dotenv@^17.2.4`.

## Goals / Non-Goals

**Goals:**
- Upgrade `typescript` to `6.0.x` (`^6.0.0`, staying `<6.1.0`) and update `app/tsconfig.json` cleanly for TypeScript 6 defaults without relying on `"ignoreDeprecations": "6.0"`.
- Upgrade `vitest` to `^5` (`5.1.2`), migrate `app/vitest.config.ts` to `app/vitest.config.mts`, and verify all test suites pass cleanly without `DEP0205` or Vite CJS/ESM config warnings.
- Remove obsolete `@types/uuid` from `app/package.json`.
- Migrate `validation/test-prompt.mjs` and `validation/package.json` off deprecated `@google/generative-ai` onto `@google/genai` (`^2.32.0`) and `dotenv@^17.2.4`.
- Keep all committed lockfiles free of private registry URLs and verify `npm audit`, `npm run lint`, `npm run test`, `npm run build`, and Railway build health.

**Non-Goals:**
- Upgrading to TypeScript `7.x` — blocked until `eslint-config-next` / `typescript-eslint` support TypeScript 7's compiler API.
- Upgrading to ESLint `10.x` — `eslint@^9` (`9.39.5`) remains supported by `eslint-config-next@16.5.3` and avoids unnecessary plugin compatibility risk.
- Upgrading `@google/genai` to `3.x` or `@supabase/ssr` to `0.12.x` — major/breaking SDK upgrades remain separate work.
- Changing production application features, Railway environment variables, or Supabase schema/policies.

## Decisions

### 1. Upgrade `typescript` to `^6.0.0` (strictly `<6.1.0`) and add explicit `types` in `app/tsconfig.json`
- **Choice**: Set `"typescript": "^6.0.0"` (or `"~6.0.0"` if `6.1` has not landed and we want to guard `eslint-config-next`'s `<6.1.0` peer bound explicitly; `~6.0.0` guarantees staying inside `6.0.x` even if `6.1.0` publishes later!). Add `"types": ["node"]` to `app/tsconfig.json`.
- **Rationale**: TypeScript `6.0` changes `compilerOptions.types` from auto-loading every `@types/*` package to `[]`. Declaring `"types": ["node"]` explicitly restores Node globals (`process`, `Buffer`, `NodeJS`) while keeping builds fast and TypeScript-7-ready. Using `~6.0.0` protects `eslint-config-next@16.5.3`'s `<6.1.0` peer constraint.
- **Alternative considered**: Setting `"types": ["*"]` or `"ignoreDeprecations": "6.0"`. Rejected because TypeScript 6 explicitly recommends an explicit `types` array and TypeScript 7 removes deprecation opt-outs.

### 2. Upgrade `vitest` to `^5` and migrate `app/vitest.config.ts` → `app/vitest.config.mts`
- **Choice**: Bump `"vitest": "^5.1.2"` (compatible with `vite >= 6.4.0`; `vite@8.4.5` is already present), rename `app/vitest.config.ts` to `app/vitest.config.mts`, and replace `path.resolve(__dirname, ...)` with `path.resolve(import.meta.dirname, ...)` (supported natively in Node 26 and TypeScript 6 with `@types/node@^26`).
- **Rationale**: Eliminates both the Node 26 `DEP0205` (`module.register()`) warning from Vitest 4 and Vite 8's CommonJS/ESM config-loader warning. Keep Vitest 5's default `clearMocks: true` (alongside existing `restoreMocks: true`) and fix any test that relied on cross-test mock call history rather than disabling `clearMocks`.
- **Alternative considered**: Setting `"type": "module"` in `app/package.json`. Rejected because changing package module mode affects Next.js/PostCSS/ESLint config resolution across the whole `app/` directory unnecessarily when a `.mts` extension solves Vitest config cleanly.

### 3. Remove obsolete `@types/uuid`
- **Choice**: Remove `"@types/uuid": "^10.0.0"` from `app/package.json` `devDependencies`.
- **Rationale**: `uuid@13.0.2` bundles its own TypeScript declarations (`./dist/index.d.ts`). Keeping `@types/uuid@10` risks type drift against `uuid@13` and adds an unused dev dependency.

### 4. Modernize `validation/` scripts onto `@google/genai` and `dotenv@^17`
- **Choice**: Replace `"@google/generative-ai": "^0.21.0"` with `"@google/genai": "^2.32.0"` (matching `app/`'s `2.x` line) and bump `"dotenv": "^17.2.4"` (matching root `package.json`) in `validation/package.json`. Update `validation/test-prompt.mjs` to instantiate `new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })` and call `ai.models.generateContent({ model: process.env.GEMINI_MODEL || "gemini-2.5-flash", contents: testEntry, config: { systemInstruction: systemPrompt } })` (matching `app/lib/gemini.ts`'s SDK usage and avoiding retired `gemini-2.0-flash`).
- **Rationale**: Removes the last deprecated Gemini SDK in the repository without changing the `validation/` script interface (`npm run test-prompt`, `npm run test-discord`, `npm run test-midjourney`).
- **Alternative considered**: Deleting `validation/` entirely. Rejected because `CLAUDE.md` and `AGENTS.md` still document `validation/` as local integration checks.

## Risks / Trade-offs

- **TypeScript 6 strictness / `noUncheckedSideEffectImports` / `types: ["node"]` errors** → Tighter TS 6 defaults or removing implicit `@types/*` loading could surface compiler errors in `app/` or test files. Mitigation: run `npx tsc --noEmit`, `npm run lint`, and `npm run build` immediately after upgrading TypeScript and fix only minimal affected sites (and confirm `app/tsconfig.json` includes all needed ambient types).
- **Vitest 5 `clearMocks: true` or unawaited async assertion failures** → Tests that implicitly shared mock call counts across test cases or missed `await` on `.resolves`/`.rejects` will now fail. Mitigation: run `npm run test` right after upgrading Vitest and fix any revealed test hygiene bug directly.
- **Private JFrog registry URLs written into `app/package-lock.json` or `validation/package-lock.json`** → Local `npm install` via `~/.npmrc` can write `jfrog.booking.com` URLs. Mitigation: run `cd app && npm run fix:lockfile-registry && npm run check:lockfile-registry`, normalize `validation/package-lock.json` if needed, and verify `rg "jfrog\.booking\.com"` returns zero matches across all three lockfiles.
- **Railway `next build` uses TypeScript 6** → Even though production runtime code is unchanged, Railway executes `next build` (which runs TypeScript type checking). Mitigation: run clean `npm ci && npm run build` locally on Node `>=26.15.0` before pushing, then verify Railway's build succeeds and becomes Active.

## Migration Plan

1. **Confirm Node 26 & local registry access**: Run `nvm use` from `app/` (`node --version` `>=26.15.0`) and verify local npm registry auth (`docs/research/jfrog-npm-login-workflow.md` if needed).
2. **Upgrade TypeScript 6 & remove `@types/uuid`**: Set `"typescript": "~6.0.0"`, remove `@types/uuid`, add `"types": ["node"]` to `app/tsconfig.json`, install, and verify `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
3. **Upgrade Vitest 5 & migrate config**: Set `"vitest": "^5.1.2"`, rename `app/vitest.config.ts` → `app/vitest.config.mts` using `import.meta.dirname`, install, and verify `npm run test` passes all suites without `DEP0205` or CJS/ESM config warnings.
4. **Modernize `validation/`**: Update `validation/package.json` (`@google/genai@^2.32.0`, `dotenv@^17.2.4`) and `validation/test-prompt.mjs`, reinstall `validation/`, and verify syntax/import checks across all three validation scripts (`node --check`).
5. **Audit, normalize lockfiles & verify end-to-end**: Run `npm audit` in `app/` and `validation/` (never `--force`), normalize and verify public `registry.npmjs.org` URLs across all lockfiles, run clean `cd app && npm ci && npm run test && npm run lint && npm run build`, run `node --test scripts/node-runtime.test.mjs`, run the Gitleaks scan (`docs/gitleaks-runbook.md`), push to `origin main`, and confirm Railway's production build succeeds cleanly.
6. **Rollback**: Revert the Release 3 commit on `main` and push — no runtime behavior, environment variables, or database migrations are involved.
