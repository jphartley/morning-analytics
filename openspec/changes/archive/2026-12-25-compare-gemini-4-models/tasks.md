# Tasks

## 1. Gemini 4 Model Catalog and Picker Configuration

- [x] 1.1 Update `app/lib/models.ts` to expose the four-model comparison catalog (`gemini-3.1-pro-preview` at `high` as `DEFAULT_MODEL_ID`, `gemini-helium` at `medium`, `gemini-4-neon` at `high`, and `gemini-4-carbon` at `medium`) and remove `gemini-3.6-flash` and `gemini-3.5-flash-lite`; verify `cd app && npx vitest run lib/models.test.ts` passes after updating `app/lib/models.test.ts` for the four-model catalog and stale-ID fallbacks.
- [x] 1.2 Update `app/lib/gemini.test.ts`, `app/lib/top-bar-presets.test.ts`, `app/lib/server-authorization.test.ts`, and `app/components/top-bar-pickers.test.tsx` to cover the four supported model IDs, their configured `thinkingConfig.thinkingLevel` values, and fallback/rejection of removed IDs (`gemini-3.6-flash` and `gemini-3.5-flash-lite`); verify `cd app && npx vitest run lib/gemini.test.ts lib/top-bar-presets.test.ts lib/server-authorization.test.ts components/top-bar-pickers.test.tsx` passes.

## 2. Independent Test/Debug Run Mode and Contextual Memory Controls

- [x] 2.1 Refactor `app/lib/analysis-memory-mode.ts` to model orthogonal Test-view `runMode` (`"single" | "blind-memory" | "blind-models"`, default `"single"`) and `useMemory` (`boolean`, default `true`) while preserving `SingleAnalysisMemoryMode` and existing Quiet/Insights/normal-user resolution; update `app/lib/analysis-memory-mode.test.ts` and verify `cd app && npx vitest run lib/analysis-memory-mode.test.ts` passes.
- [x] 2.2 Update `app/components/AnalysisMemoryModeControl.tsx` to display the three run-mode radio options (`Single analysis`, `Blind memory comparison`, `Blind 4-model comparison`) alongside an independent `Use contextual memory` checkbox that stays enabled for `Single analysis` and `Blind 4-model comparison` and disables with explanatory text during `Blind memory comparison`; update `app/components/analysis-memory-mode-control.test.tsx` and verify `cd app && npx vitest run components/analysis-memory-mode-control.test.tsx` passes.

## 3. Administrator Server Actions for Progressive 4-Model Comparison

- [x] 3.1 Add `prepareModelComparisonMemory` and `runModelComparisonTurn` to `app/app/actions.ts` and wrap both in `app/lib/action-client.ts`, enforcing `requireActor()`, `requireAdministrator(actor, true)`, model/persona validation, server-side memory lookup from the verified actor's own catalog via `memoryIds` (never trusting client memory text), elapsed `durationMs` timing, and zero image/history/memory-write side effects; verify with new unit and authorization tests in `app/app/actions.test.ts` and `app/app/action-authorization.test.ts` via `cd app && npx vitest run app/actions.test.ts app/action-authorization.test.ts`.

## 4. Blind 4-Tab Comparison Interface and JournalApp Integration

- [x] 4.1 Create `app/components/BlindModelComparison.tsx` with `assignBlindModelSlots` (randomized `Model A` through `Model D` labels), a main comparison header containing a single top-level **Reveal all models** button and **Back to editor** button, an accessible 4-tab bar that hides model names and elapsed times until reveal and reveals all four model names plus elapsed seconds in one click, progressive per-tab `Loading` / `Ready` / isolated `Error` states, rendered `AnalysisPanel` + expandable `ImagePromptDisclosure`, and post-reveal shared memory context summary when memory was enabled; add `app/components/blind-model-comparison.test.tsx` and verify `cd app && npx vitest run components/blind-model-comparison.test.tsx` passes.
- [x] 4.2 Integrate the refactored Test/Debug setup controls and `BlindModelComparison` flow into `app/components/JournalApp.tsx` so manual submit and `auto-analyze-on-paste` (300+ words) dispatch cleanly into single analysis, blind memory comparison, or progressive parallel 4-model comparison with a stale-run guard (`comparisonRunIdRef`), keeping the pasted text available when returning to the editor and never generating images, saving history, or mutating memory; verify `cd app && npx vitest run` passes across the full suite.

## 5. End-to-End Verification

- [x] 5.1 Run `cd app && npm run lint && npm test && npm run build` and verify zero lint errors, all Vitest suites passing, and a clean production build.
- [x] 5.2 Start the local dev server in mock mode (`USE_AI_MOCKS=true`) and verify in Test/Debug view as an administrator: the 4-option model picker renders, `Blind 4-model comparison` runs from pasted text (both auto-paste 300+ words and manual button) with memory toggled off and on, tabs load progressively without images or history entries, and clicking the single top-level **Reveal all models** button reveals all four model names and timings at once.
- [x] 5.3 Verify at least one real-API blind four-model comparison run in Test/Debug view with `USE_AI_MOCKS=false` to confirm all four model IDs (`gemini-3.1-pro-preview`, `gemini-helium`, `gemini-4-neon`, `gemini-4-carbon`) and their configured thinking levels succeed against the live Gemini API.
