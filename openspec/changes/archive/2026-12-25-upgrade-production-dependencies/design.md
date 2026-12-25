# Design

## Context

See `proposal.md` for motivation and the three-release modernization roadmap.

Release 1 (`upgrade-node-26-lts`, commits `5fdbd3c` and `3ec1a5d`) moved local development and Railway production to Node 26 Active Long-Term Support (LTS) (`>=26.15.0 <27`), bumped `@types/node` to `^26`, and added `app/lib/discord/load-smoke.test.ts`.

Current production dependency baseline after Release 1:
- `app/package.json` exact pins: `next@16.4.1`, `eslint-config-next@16.4.1`, `react@19.2.9`, `react-dom@19.2.9`, `sharp@0.35.5`, `discord.js@14.27.0`, `dompurify@3.4.17`, `@tiptap/*@3.32.0`.
- `app/package.json` caret ranges: `@google/genai@^2.13.0` (installed `2.13.0`), `@supabase/ssr@^0.8.0` (installed `0.8.0`), `@supabase/supabase-js@^2.95.3` (installed `2.98.0`), `react-markdown@^9.0.1` (`9.1.0`), `tiptap-markdown@^0.9.0` (`0.9.0`), `uuid@^13.0.0` (`13.0.2`), `@types/react@^19` (`19.2.14`), `@types/react-dom@^19` (`19.2.3`).
- `validation/package.json`: `discord.js@14.27.0` (alongside local-only `@google/generative-ai@^0.21.0` and `dotenv@^16.4.5`).
- Root `package.json`: `@supabase/supabase-js@^2.95.3`, `dotenv@^17.2.4`.
- Local `npm` resolves packages through the private JFrog registry configured in `~/.npmrc` (direct calls to `registry.npmjs.org` can reset with `ECONNRESET`), while Railway builds must use public `registry.npmjs.org` URLs in committed lockfiles.
- `app/next.config.ts` does not use `'use cache'`, `experimental.lockDistDir`, or custom webpack plugins; it sets `turbopack.root`, `outputFileTracingRoot`, `serverExternalPackages: ["discord.js", "sharp"]`, and `experimental.serverActions.bodySizeLimit: "10mb"`.
- `dompurify` is consumed in `app/lib/journal-clipboard.ts` (`createDOMPurify(window)`) and exercised by `app/lib/journal-clipboard.test.ts`.

## Goals / Non-Goals

**Goals:**
- Upgrade `next` and `eslint-config-next` in lockstep from `16.4.1` to the latest `16.5.x` patch (currently `16.5.3`).
- Upgrade `react` and `react-dom` from `19.2.9` to the latest `19.3.x` patch (currently `19.3.1`), and refresh `@types/react` and `@types/react-dom` within `^19`.
- Upgrade `sharp` (`0.35.5` -> `0.35.6`), `discord.js` (`14.27.0` -> latest `14.x`, aligned in both `app/` and `validation/`), and `dompurify` (`3.4.17` -> `3.5.2`).
- Refresh within-range dependencies in `app/package-lock.json` (and root `package-lock.json` / `validation/package-lock.json` as touched), run live `npm audit`, and ensure all committed lockfiles contain only public `registry.npmjs.org` URLs.
- Verify application correctness across automated tests, lint, production build, local manual smoke tests, and Railway production checks.

**Non-Goals:**
- Upgrading major developer-toolchain versions (`typescript@^6`, `vitest@^5`, `eslint@^10`) or replacing deprecated packages in `validation/` (`@google/generative-ai`, `dotenv@^16`) — deferred to **Release 3**.
- Crossing major or `0.x` minor boundaries on SDKs (`@google/genai` `3.x`, `@supabase/ssr` `0.12.x`) — those require dedicated API-compatibility review and are out of scope here.
- Changing `@tiptap/*` exact pins (`3.32.0`) unless a live `npm audit` advisory requires a targeted patch.
- Modifying Railway environment variables, Supabase schema/policies, or product specs.

## Decisions

### 1. Upgrade `next` and `eslint-config-next` together to `16.5.3` (latest `16.5.x`)
- **Choice**: Bump both exact pins from `16.4.1` to `16.5.3` (or newer `16.5.x` patch if published at apply time).
- **Rationale**: Next.js `16.5.2` fixed 8 security advisories on the `16.x` Active LTS line, and `16.5.3` is the current stable patch. Keeping `eslint-config-next` matched to `next` avoids rule/plugin drift; `eslint-config-next@16.5.3` declares `eslint >=9.0.0` and `typescript >=4.8.4 <6.1.0`, which matches our current `eslint@^9` and `typescript@^5` without forcing Release 3 toolchain changes.
- **Compatibility check**: Next.js `16.5` enables Turbopack garbage collection and minify-before-chunking by default, rejects `NODE_ENV=development` during `next build`, removes `experimental.lockDistDir`, and refreshes the managed `<!-- BEGIN:nextjs-agent-rules -->` block in `app/AGENTS.md` during `next dev`. None of our config options are removed; if `next dev` updates `app/AGENTS.md`, we commit that managed block cleanly.
- **Alternative considered**: Patching only to `16.4.6`. Rejected because the December 2026 security fixes landed on `16.5.2` (not `16.4.x`).

### 2. Upgrade `react` and `react-dom` to `19.3.1` alongside `@types/react` / `@types/react-dom`
- **Choice**: Bump exact pins `react` and `react-dom` from `19.2.9` to `19.3.1` and refresh `@types/react` / `@types/react-dom` within `^19`.
- **Rationale**: React `19.3` is a backwards-compatible minor release aligned with Next.js `16.4`/`16.5` (no breaking changes for our App Router components). Keeping React current avoids accumulating lag when future React Server Components patches ship.
- **Alternative considered**: Staying on `19.2.9`. Rejected because `19.3.1` is low-risk and keeps us on the active React 19 minor line.

### 3. Upgrade `sharp`, `discord.js`, and `dompurify` on their current major lines
- **Choice**:
  - `sharp`: `0.35.5` -> `0.35.6` (latest `0.35.x` patch, Node-API v9, exercised by `app/lib/image-splitter.test.ts`).
  - `discord.js`: `14.27.0` -> latest `14.x` (`14.28.1` or `14.29.0` per registry `latest` tag at apply time) in both `app/package.json` and `validation/package.json` so local validation scripts test the exact same `discord.js` version used by the app.
  - `dompurify`: `3.4.17` -> `3.5.2` (latest `3.x`, hardening HTML/template sanitization in `app/lib/journal-clipboard.ts`, exercised by `app/lib/journal-clipboard.test.ts`).
- **Rationale**: All three are same-major maintenance/hardening bumps with existing automated checks (`image-splitter.test.ts`, `discord/load-smoke.test.ts`, `journal-clipboard.test.ts`) plus manual smoke verification.

### 4. Within-range lockfile refresh + live `npm audit` without forced breaking upgrades
- **Choice**: Refresh existing caret ranges (`npm update` inside `app/` and root) so `@supabase/supabase-js` (`^2.95.3`), `@google/genai` (staying on `2.x` within `^2.13.0`), and transitive packages pick up current patches; run `npm audit` in `app/`, root, and `validation/`. Do **not** run `npm audit fix --force`.
- **Rationale**: Keeps dependency upgrades predictable and reviewable while closing transitive advisories. Leaving `@google/genai@3.x` and `@supabase/ssr@0.12.x` out avoids breaking SDK rewrites inside a maintenance release.

### 5. Public vs. private record boundary
- **Choice**: Follow `docs/publication-policy.md`: keep committed diffs limited to manifests, lockfiles, code/test adjustments (if any), and generic docs; record live `npm audit` output, deployed production package versions (`npm ls next react react-dom sharp undici --all` via the Console PATH fallback in `docs/node-runtime-runbook.md`), and smoke results privately.

## Risks / Trade-offs

- **Private JFrog URL leakage in lockfiles** → Updating packages locally via `~/.npmrc` can write `jfrog.booking.com` URLs into `app/package-lock.json`, root `package-lock.json`, or `validation/package-lock.json`, breaking Railway `npm ci`. Mitigation: run `cd app && npm run fix:lockfile-registry && npm run check:lockfile-registry`, and verify root and `validation/` lockfiles contain zero `jfrog.booking.com` matches (normalizing them to `registry.npmjs.org` if present).
- **No automated browser end-to-end (E2E) tests for Next.js 16.5 / React 19.3** → Subtle SSR, hydration, Server Action, or proxy redirect regressions may not appear in Node/jsdom Vitest suites. Mitigation: run `npm run lint`, `npm run build`, full Vitest tests, and manual local + Railway browser smoke tests (sign in, editor paste/formatting, Gemini analysis, image generation, history load).
- **Live Discord/Midjourney gateway regressions in `discord.js`** → `app/lib/discord/load-smoke.test.ts` checks module loading only, not live gateway events. Mitigation: run a real Midjourney generation (or `validation/` `npm run test-discord`) before signing off on the release.
- **`dompurify` 3.5.2 behavioral edge cases** → `3.5.2` tightened `ADD_TAGS`/`ADD_ATTR` callback behavior and template sanitization. Mitigation: verify `app/lib/journal-clipboard.test.ts` passes and manually test pasting formatted Markdown/HTML into `JournalInput`.
- **Next.js 16.5 `app/AGENTS.md` auto-refresh** → Running `next dev` under `16.5` may modify the managed block in `app/AGENTS.md`. Mitigation: inspect `git diff app/AGENTS.md` after local smoke testing and commit any managed update cleanly.
- **Unresolvable transitive audit finding** → A transitive advisory might require a major dev-tool jump (e.g., Release 3's Vitest 5 / TypeScript 6). Mitigation: never run `npm audit fix --force`; evaluate exposure and record any deferred dev-only finding privately for Release 3.

## Migration Plan

1. **Ensure Node 26 & JFrog registry access**: Confirm `node --version` is `>=26.15.0` (via `nvm use` from `app/`) and confirm local npm auth works (if `E401`/`ECONNRESET`, follow `docs/research/jfrog-npm-login-workflow.md`).
2. **Update direct production pins & refresh lockfiles**: Update `app/package.json` (`next`, `eslint-config-next`, `react`, `react-dom`, `sharp`, `discord.js`, `dompurify`) and `validation/package.json` (`discord.js`), refresh within-range dependencies in `app/`, root, and `validation/`, and run `npm audit` in all three roots.
3. **Normalize & verify lockfile registry URLs**: Run `cd app && npm run fix:lockfile-registry && npm run check:lockfile-registry` and verify zero `jfrog.booking.com` entries across `package-lock.json`, `app/package-lock.json`, and `validation/package-lock.json`.
4. **Local automated & manual verification**: Run clean `npm ci`, `npm run test`, `npm run lint`, `npm run build`, `node --test scripts/node-runtime.test.mjs`, local `npm run dev` manual smoke test (including formatted paste into TipTap editor, analysis, images, and history), inspect `app/AGENTS.md`, and run the Gitleaks secret scan per `docs/gitleaks-runbook.md`.
5. **Deploy to Railway & verify**: Push to `origin main`, wait for Railway's Active deployment, verify deployed versions and running Node 26 container health via `docs/node-runtime-runbook.md`, smoke-test production, and record evidence privately.
6. **Rollback**: Revert the Release 2 commit on `main` and push to redeploy on Railway — no database migrations, storage layout changes, or Railway environment variables are involved.
