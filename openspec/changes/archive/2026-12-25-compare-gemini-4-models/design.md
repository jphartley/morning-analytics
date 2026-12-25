# Design

## Context

See `proposal.md` for motivation and scope. Currently:
- `app/lib/models.ts` exposes three Gemini 3 models (`gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-pro-preview`) and `DEFAULT_MODEL_ID = "gemini-3.1-pro-preview"`.
- `app/lib/gemini-request-config.ts` maps `minimal | low | medium | high` to `@google/genai`'s `ThinkingLevel` enum (`^2.13.0` is installed and already supports all four values).
- `app/app/actions.ts` gates Test-only administrator experiments with `requireActor()` + `requireAdministrator(actor, true)` (checking both `role === "admin"` and `NEXT_PUBLIC_TEST_VIEW_ENABLED !== "false"`).
- `app/components/JournalApp.tsx` renders `AnalysisMemoryModeControl` above `JournalInput` in admin Test/Debug view and switches to `BlindMemoryComparison` during the `comparison-ready` state.

## Goals / Non-Goals

**Goals:**
- Update `GEMINI_MODELS` to the four-model comparison lineup while keeping `gemini-3.1-pro-preview` as the default for normal users and stale browser preferences.
- Decouple Test/Debug run mode from the contextual-memory toggle without altering Quiet, Insights, or normal-user flows.
- Provide progressive, isolated, blind four-tab model comparison in Test/Debug with a single top-level **Reveal all models** button and zero image generation, history persistence, or memory mutation.
- Keep server-side authorization airtight: normal users cannot invoke model comparison, and client-supplied memory text is never injected into system instructions.

**Non-Goals:**
- Upgrading `@google/genai` or enabling `XHIGH` thinking (not needed for the chosen `medium` and `high` thinking levels).
- Persisting comparison outcomes, saving a winning tab from the four-model comparison to history, or generating images from comparison tabs.
- Re-running existing historical analyses from the sidebar into the four-model comparison.
- Changing the normal-user default model away from `gemini-3.1-pro-preview` (that decision happens after evaluating the four models).

## Decisions

### 1. Four-model catalog and thinking levels in `app/lib/models.ts`

Replace `GEMINI_MODELS` with four explicit models while keeping `DEFAULT_MODEL_ID = "gemini-3.1-pro-preview"`:

| Model ID | Display Name | Description | Thinking Level |
|---|---|---|---|
| `gemini-3.1-pro-preview` | Gemini 3.1 Pro Preview | Current baseline; default | `high` |
| `gemini-helium` | Gemini Helium | Fast, efficient Gemini 4 workhorse | `medium` |
| `gemini-4-neon` | Gemini Neon | Fast frontier Gemini 4 reasoning | `high` |
| `gemini-4-carbon` | Gemini Carbon | Deepest Gemini 4 reasoning | `medium` |

- **Rationale:** `gemini-4-carbon` defaults to `medium` in Google's guidance (using `high` causes long time-to-first-token delays suited to asynchronous coding rather than interactive journaling). `gemini-4-neon` defaults to `high` for interactive nuance, `gemini-helium` at `medium` balances speed and reflective prose, and `gemini-3.1-pro-preview` stays unchanged at `high` as an exact baseline.
- **Alternative considered:** Keeping `gemini-3.5-flash-lite` as a fifth option. Rejected to keep the evaluation focused on the four contenders (3.1 Pro baseline plus the three live Gemini 4 text models).

### 2. Orthogonal Test/Debug setup controls

Refactor `app/lib/analysis-memory-mode.ts` and `app/components/AnalysisMemoryModeControl.tsx` into two independent inputs for Test/Debug:
- `TestRunMode = "single" | "blind-memory" | "blind-models"` (default: `"single"`)
- `useMemory: boolean` (default: `true`)

Keep `SingleAnalysisMemoryMode = "with-memory" | "without-memory"` unchanged so `analyzeText` keeps its existing server-action contract.

Resolve effective submission behavior through a pure helper function:
- If `!contextualMemoryEnabled` (normal user): always `{ runMode: "single", memoryMode: "without-memory" }`.
- If outside Test view or `!testViewEnabled` (admin in Quiet/Insights): always `{ runMode: "single", memoryMode: "with-memory" }`.
- If admin in enabled Test view:
  - `"single"` -> single analysis with `useMemory ? "with-memory" : "without-memory"`.
  - `"blind-memory"` -> blind two-way memory comparison (the contextual-memory checkbox is disabled with explanatory text because this mode always tests both).
  - `"blind-models"` -> blind four-model comparison with `useMemory` passed through.

- **Rationale:** Separating run mode from memory avoids an exploding matrix of radio options and lets the administrator toggle memory independently for both single analysis and four-model comparison.
- **Alternative considered:** Adding a fourth radio option with fixed no-memory behavior. Rejected because the administrator wants to test the four models both with and without contextual memory.

### 3. Progressive per-model server actions with server-verified shared memory

Add two administrator-only, Test-view-gated server actions in `app/app/actions.ts` (and wrap both in `app/lib/action-client.ts` so unauthenticated responses trigger the shared reauthentication event):

1. `prepareModelComparisonMemory({ journalText })`
   - Calls `requireActor()`, `requireAdministrator(actor, true)`, `validateActionInput`, `requireText`.
   - Calls `selectMemoryContext(journalText, actor, DEFAULT_MODEL_ID)` once.
   - Returns `{ success: true, memoryContext, memoryWarning }`.
2. `runModelComparisonTurn({ journalText, modelId, persona, useMemory, memoryIds })`
   - Calls `requireActor()`, `requireAdministrator(actor, true)`, `validateActionInput`, `requireText`.
   - Validates `modelId` via `authorizedModel(actor, input.modelId)` and `persona` via `authorizedPersona(input.persona)`.
   - When `useMemory` is true and `memoryIds` is a non-empty array of strings, loads the verified actor's own memory catalog via `listMemoryCatalog(actor)` and filters it with `boundMemoryContext(catalog, memoryIds)`. Never accepts raw memory titles or summaries from the client.
   - Measures server-side `durationMs` around `analyzeWithGemini(journalText, model, persona, memoryContext)` and returns `{ success: true, modelId, analysisText, imagePrompt, durationMs }` (or `{ success: false, modelId, error, errorCode }`).

Client orchestration in `JournalApp.tsx`:
- Assign a monotonically increasing `comparisonRunIdRef` on each run so stale responses from an aborted run are discarded if the administrator navigates away.
- Shuffle `GEMINI_MODELS` once into four blind slots (`Model A`..`Model D`), transition `state` to `"model-comparison"`, and render the four-tab shell immediately with all tabs in `"loading"` state.
- If `useMemory` is enabled, await `prepareModelComparisonMemory` once (storing any warning and shared `memoryContext` for post-reveal inspection), then fire four concurrent `runModelComparisonTurn` calls (one per model) passing only the selected `memoryIds`.
- If `useMemory` is disabled, skip preparation and fire the four concurrent `runModelComparisonTurn` calls immediately.
- As each promise resolves, update only that slot's status (`"ready"` or `"error"`), analysis text, image prompt, and `durationMs`.

- **Rationale:** Independent concurrent requests populate fast tabs immediately (for example, Gemini Helium becomes readable while Gemini Carbon is still thinking), isolate single-model errors cleanly, avoid hitting a single server-action timeout waiting on all four models, and prevent prompt-injection tampering of memory context.
- **Alternative considered:** A single `compareModels` server action using `Promise.allSettled`. Rejected because all four tabs would stay blocked until the slowest model finished and a single slow request could hit hosting timeouts.

### 4. Blind tab layout and reveal mechanics (`app/components/BlindModelComparison.tsx`)

- Provide a pure helper `assignBlindModelSlots(models, randomFn)` that shuffles the four models into slots labeled `Model A`, `Model B`, `Model C`, `Model D` (making randomization deterministic in unit tests).
- Header bar on the main comparison page contains:
  - Title + brief status count (e.g., `3 of 4 ready`).
  - A single **Reveal all models** button at the top level (clicking once sets `revealed = true` for all four tabs simultaneously; never requires per-tab reveal clicks).
  - A **Back to editor** button that returns to `"idle"` while keeping the pasted `journalText` in the editor so the administrator can switch persona or toggle memory and run again without re-pasting.
- Tab bar uses accessible tab semantics (`role="tablist"`, `role="tab"`, `aria-selected`, `role="tabpanel"`).
  - **Before reveal:** each tab shows `Model A`..`Model D` and a status icon (spinner while loading, check when ready, error mark when failed) with **no model names and no timing numbers** so fast turnaround does not reveal which model is behind which tab. Screen-reader text still names the status.
  - **After reveal:** all four tabs switch at once to `<Display Name>` plus elapsed seconds (e.g., `4.2s`) for completed tabs, the header notes that model names and timings are now visible, and if shared memory was used, a compact summary section displays which memories were supplied.
- Active tab panel reuses `AnalysisPanel` and `ImagePromptDisclosure` (when an image prompt was extracted), or shows an inline error message for a failed tab without affecting the other three tabs.

## Risks / Trade-offs

- **[Gemini 4 model API behavior or latency surprises]** → Verify all four explicit model IDs (`gemini-3.1-pro-preview`, `gemini-helium`, `gemini-4-neon`, `gemini-4-carbon`) against the live Gemini API with the configured thinking levels during implementation, and keep per-tab error isolation so one failing model never breaks the other three.
- **[Four parallel paid API calls per comparison]** → Strictly gated to administrators in enabled Test/Debug view (`requireAdministrator(actor, true)`), with no automatic retries and full mock-mode support (`USE_AI_MOCKS=true`) for development and UI testing.
- **[Timing leaks during progressive loading]** → Even though elapsed seconds are hidden until reveal, watching tabs change from a spinner to a check icon in real time can still hint at relative speed. Keeping labels generic and hiding exact durations until reveal minimizes bias while preserving the much better UX of reading finished tabs right away instead of waiting on the slowest model.
- **[In-flight requests outliving the comparison view]** → Guard state updates with a run-ID ref (`comparisonRunIdRef`) so returning to the editor or starting a new analysis ignores late responses cleanly.
- **[Stale saved `gemini-model` values in localStorage]** → Existing `getStoredModel()` fallback in `app/lib/top-bar-presets.ts` automatically falls back `gemini-3.6-flash` and `gemini-3.5-flash-lite` to `gemini-3.1-pro-preview` without mutating historical database rows.

## Migration Plan

1. No database migrations or environment-variable changes are required.
2. Update the model catalog, Test/Debug setup controls, server actions, blind comparison UI, and Vitest test suite.
3. Verify `npm run lint`, `npm test`, and `npm run build` in `app/`, then manually test in mock mode and with a real Gemini API key in Test/Debug view.
4. Rollback is a standard revert of the application code; persisted analyses and memory records remain untouched.
