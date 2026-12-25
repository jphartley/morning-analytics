# Proposal

## Why

Google has released the Gemini 4 text-model family (`gemini-helium`, `gemini-4-neon`, and `gemini-4-carbon`), while `gemini-3.6-flash` doubles in price on January 1, 2027 and is scheduled for Cloud retirement on January 28, 2027. Before replacing `gemini-3.1-pro-preview` as the default analysis model for all users, administrators need a fast, unbiased way to compare the tone, psychoanalytic insight quality, and image prompts produced by all four models side-by-side on the same pasted Morning Pages entry without waiting for image generation or cluttering saved history.

## What Changes

- Update the Gemini text-model catalog in `app/lib/models.ts` to a four-option comparison lineup:
  - Keep `gemini-3.1-pro-preview` (thinking level `high`) as the default model for administrators and the fixed model for normal users during evaluation.
  - Add `gemini-helium` (thinking level `medium`), `gemini-4-neon` (thinking level `high`), and `gemini-4-carbon` (thinking level `medium`).
  - Remove `gemini-3.6-flash` and `gemini-3.5-flash-lite` from the picker and runtime allowlist, falling back stale browser preferences to `gemini-3.1-pro-preview`.
- Separate the administrator Test/Debug analysis setup controls into two independent choices:
  - **Run mode**: `Single analysis`, `Blind memory comparison`, or `Blind 4-model comparison` (text only).
  - **Contextual memory toggle**: independently toggle contextual memory on or off for `Single analysis` and `Blind 4-model comparison` (disabled with explanatory text while `Blind memory comparison` is selected, since that mode always tests both).
- Add an administrator-only, Test-view **Blind 4-model comparison** workflow:
  - Accepts pasted or typed journal text from the main editor (including auto-trigger on paste of 300+ words).
  - Runs all four configured Gemini models in parallel using the selected analyst persona, skipping image generation, history persistence, and durable memory updates.
  - When contextual memory is toggled on, selects relevant memories once from the administrator's own memory store and supplies that same server-verified snapshot to all four model runs.
  - Displays results progressively in four randomized blind tabs (`Model A` through `Model D`), hiding model names and elapsed times until the administrator clicks a single top-level **Reveal all models** button on the main comparison header to reveal all four tabs at once.
  - Shows each tab's rendered markdown analysis and expandable image prompt, isolates per-model errors without blocking the other three tabs, and works cleanly in mock mode (`USE_AI_MOCKS=true`).

## Capabilities

### New Capabilities
- `model-comparison`: Ephemeral administrator Test/Debug blind comparison that runs all configured Gemini analysis models in parallel (text only, no image generation or persistence) into randomized blind tabs with a single top-level reveal action and optional shared contextual memory.

### Modified Capabilities
- `model-picker`: Replace the three-option Gemini 3 catalog with the four-option Gemini 3.1 Pro Preview plus Gemini 4 lineup (`gemini-3.1-pro-preview`, `gemini-helium`, `gemini-4-neon`, `gemini-4-carbon`), updated thinking levels, and removal of `gemini-3.6-flash` and `gemini-3.5-flash-lite`.
- `memory-experimentation`: Refactor the administrator Test/Debug pre-submission setup from a single three-option memory-mode radio group into an independent run-mode selector and an independent contextual-memory toggle while preserving existing single-analysis and blind-memory behavior.
- `auto-analyze-on-paste`: Route paste-triggered submissions of 300+ words through the active Test/Debug run mode and contextual-memory toggle, including launching the blind four-model comparison directly.

## Impact

- **Model catalog & Gemini requests**: `app/lib/models.ts`, `app/lib/gemini.ts`, `app/lib/gemini-request-config.ts`, `app/lib/models.test.ts`, `app/lib/gemini.test.ts`, `app/lib/top-bar-presets.test.ts`, `app/lib/server-authorization.test.ts`.
- **Server actions & client wrapper**: `app/app/actions.ts`, `app/lib/action-client.ts`, `app/app/actions.test.ts`, `app/app/action-authorization.test.ts` (new administrator-only, Test-view-gated actions to prepare optional shared comparison memory and run a single comparison model turn with timing).
- **Test/Debug UI & state**: `app/lib/analysis-memory-mode.ts` (or companion Test-view run-configuration module), `app/components/AnalysisMemoryModeControl.tsx`, new `app/components/BlindModelComparison.tsx`, `app/components/JournalApp.tsx`, and their Vitest component tests.
- **No database migrations, no environment variable changes, and no changes to the normal-user experience** (normal users remain on Quiet/Insights, `gemini-3.1-pro-preview`, and disabled contextual memory).
