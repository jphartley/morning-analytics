import type { ViewDensityMode } from "@/lib/top-bar-presets";

export const TEST_RUN_MODES = [
  "single",
  "blind-memory",
  "blind-models",
] as const;

export type TestRunMode = (typeof TEST_RUN_MODES)[number];

export const DEFAULT_TEST_RUN_MODE: TestRunMode = "single";
export const DEFAULT_USE_MEMORY = true;

export type SingleAnalysisMemoryMode = "with-memory" | "without-memory";

export interface EffectiveTestSubmission {
  runMode: TestRunMode;
  memoryMode: SingleAnalysisMemoryMode;
  useMemory: boolean;
}

export function getEffectiveTestSubmission(
  viewMode: ViewDensityMode,
  testViewEnabled: boolean,
  selectedRunMode: TestRunMode,
  useMemory: boolean,
  contextualMemoryEnabled: boolean = true
): EffectiveTestSubmission {
  if (!contextualMemoryEnabled) {
    return { runMode: "single", memoryMode: "without-memory", useMemory: false };
  }

  if (viewMode !== "test" || !testViewEnabled) {
    return { runMode: "single", memoryMode: "with-memory", useMemory: true };
  }

  if (selectedRunMode === "single") {
    return {
      runMode: "single",
      memoryMode: useMemory ? "with-memory" : "without-memory",
      useMemory,
    };
  }

  if (selectedRunMode === "blind-memory") {
    return { runMode: "blind-memory", memoryMode: "with-memory", useMemory: true };
  }

  return {
    runMode: "blind-models",
    memoryMode: useMemory ? "with-memory" : "without-memory",
    useMemory,
  };
}

export function dispatchTestSubmission<Result>(
  submission: EffectiveTestSubmission,
  handlers: {
    runSingle: (mode: SingleAnalysisMemoryMode) => Result;
    runBlindComparison: () => Result;
    runBlindModelComparison: (useMemory: boolean) => Result;
  }
): Result {
  if (submission.runMode === "blind-memory") {
    return handlers.runBlindComparison();
  }

  if (submission.runMode === "blind-models") {
    return handlers.runBlindModelComparison(submission.useMemory);
  }

  return handlers.runSingle(submission.memoryMode);
}
