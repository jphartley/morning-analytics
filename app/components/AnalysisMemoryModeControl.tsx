"use client";

import {
  type TestRunMode,
} from "@/lib/analysis-memory-mode";

export const TEST_RUN_MODE_OPTIONS: Array<{
  id: TestRunMode;
  label: string;
  description: string;
}> = [
  {
    id: "single",
    label: "Single analysis",
    description: "One analysis using the current contextual-memory setting.",
  },
  {
    id: "blind-memory",
    label: "Blind memory comparison",
    description: "Two unlabeled analyses: one with memory and one without.",
  },
  {
    id: "blind-models",
    label: "Blind 4-model comparison",
    description: "Four unlabeled model analyses, text only, no images or saving.",
  },
];

interface AnalysisMemoryModeControlProps {
  runMode: TestRunMode;
  useMemory: boolean;
  onRunModeChange: (mode: TestRunMode) => void;
  onUseMemoryChange: (useMemory: boolean) => void;
  disabled?: boolean;
}

export function AnalysisMemoryModeControl({
  runMode,
  useMemory,
  onRunModeChange,
  onUseMemoryChange,
  disabled = false,
}: AnalysisMemoryModeControlProps) {
  const memoryToggleDisabled = disabled || runMode === "blind-memory";

  return (
    <div className="space-y-3">
      <fieldset
        disabled={disabled}
        className="rounded-lg border border-outline bg-surface p-4"
      >
        <legend className="px-1 text-sm font-semibold text-ink">
          Run mode
        </legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {TEST_RUN_MODE_OPTIONS.map((option) => {
            const selected = option.id === runMode;

            return (
              <label
                key={option.id}
                className={`cursor-pointer rounded-md border p-3 transition-colors ${
                  selected
                    ? "border-accent bg-accent-soft"
                    : "border-outline bg-page hover:bg-accent-soft"
                } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <input
                  type="radio"
                  name="test-run-mode"
                  value={option.id}
                  checked={selected}
                  disabled={disabled}
                  aria-describedby="test-run-mode-help"
                  onChange={() => onRunModeChange(option.id)}
                  className="mr-2 accent-accent"
                />
                <span className="text-sm font-medium text-ink">{option.label}</span>
                <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                  {option.description}
                </span>
              </label>
            );
          })}
        </div>
        <p id="test-run-mode-help" className="mt-3 text-xs text-ink-muted">
          This choice affects the current analysis only. Saving a single analysis still updates memory for future entries.
        </p>
      </fieldset>

      <fieldset
        disabled={memoryToggleDisabled}
        className="rounded-lg border border-outline bg-surface p-4"
      >
        <legend className="px-1 text-sm font-semibold text-ink">
          Contextual memory
        </legend>
        <label className={`flex items-start gap-2 ${memoryToggleDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
          <input
            type="checkbox"
            checked={runMode === "blind-memory" ? true : useMemory}
            disabled={memoryToggleDisabled}
            onChange={(event) => onUseMemoryChange(event.target.checked)}
            className="mt-1 accent-accent"
          />
          <span>
            <span className="text-sm font-medium text-ink">Use contextual memory</span>
            <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
              {runMode === "blind-memory"
                ? "Blind memory comparison always tests both memory on and memory off."
                : "Applies to Single analysis and Blind 4-model comparison. When enabled for four-model comparison, memories are selected once and shared across all four models."}
            </span>
          </span>
        </label>
      </fieldset>
    </div>
  );
}
