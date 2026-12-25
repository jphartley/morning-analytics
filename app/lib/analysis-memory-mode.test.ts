import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_TEST_RUN_MODE,
  DEFAULT_USE_MEMORY,
  dispatchTestSubmission,
  getEffectiveTestSubmission,
  type TestRunMode,
} from "./analysis-memory-mode";
import { shouldAutoAnalyzePastedJournal } from "./journal-submission";

describe("test-view run mode and memory workflow", () => {
  it("defaults to single analysis with memory and forces it outside enabled Test view", () => {
    expect(DEFAULT_TEST_RUN_MODE).toBe("single");
    expect(DEFAULT_USE_MEMORY).toBe(true);
    expect(getEffectiveTestSubmission("quiet", true, "blind-memory", false))
      .toEqual({ runMode: "single", memoryMode: "with-memory", useMemory: true });
    expect(getEffectiveTestSubmission("insight", true, "single", false))
      .toEqual({ runMode: "single", memoryMode: "with-memory", useMemory: true });
    expect(getEffectiveTestSubmission("test", false, "blind-models", false))
      .toEqual({ runMode: "single", memoryMode: "with-memory", useMemory: true });
  });

  it("forces every normal-user submission onto the memory-free single-analysis path", () => {
    expect(getEffectiveTestSubmission("quiet", true, "single", true, false))
      .toEqual({ runMode: "single", memoryMode: "without-memory", useMemory: false });
    expect(getEffectiveTestSubmission("insight", true, "blind-memory", true, false))
      .toEqual({ runMode: "single", memoryMode: "without-memory", useMemory: false });
  });

  it("resolves Test-view single analysis from the independent memory toggle", () => {
    expect(getEffectiveTestSubmission("test", true, "single", true))
      .toEqual({ runMode: "single", memoryMode: "with-memory", useMemory: true });
    expect(getEffectiveTestSubmission("test", true, "single", false))
      .toEqual({ runMode: "single", memoryMode: "without-memory", useMemory: false });
  });

  it("always tests both memory conditions in blind memory comparison", () => {
    expect(getEffectiveTestSubmission("test", true, "blind-memory", false))
      .toEqual({ runMode: "blind-memory", memoryMode: "with-memory", useMemory: true });
  });

  it("passes the independent memory toggle through to blind four-model comparison", () => {
    expect(getEffectiveTestSubmission("test", true, "blind-models", true))
      .toEqual({ runMode: "blind-models", memoryMode: "with-memory", useMemory: true });
    expect(getEffectiveTestSubmission("test", true, "blind-models", false))
      .toEqual({ runMode: "blind-models", memoryMode: "without-memory", useMemory: false });
  });

  it.each([
    ["with-memory", true],
    ["without-memory", false],
  ] as const)("routes Analyze in single mode with memory %s to one analysis", (expected, useMemory) => {
    const runSingle = vi.fn();
    const runBlindComparison = vi.fn();
    const runBlindModelComparison = vi.fn();

    dispatchTestSubmission(
      getEffectiveTestSubmission("test", true, "single", useMemory),
      { runSingle, runBlindComparison, runBlindModelComparison }
    );

    expect(runSingle).toHaveBeenCalledWith(expected);
    expect(runBlindComparison).not.toHaveBeenCalled();
    expect(runBlindModelComparison).not.toHaveBeenCalled();
  });

  it("routes Analyze in blind memory mode only to the comparison path", () => {
    const runSingle = vi.fn();
    const runBlindComparison = vi.fn();
    const runBlindModelComparison = vi.fn();

    dispatchTestSubmission(
      getEffectiveTestSubmission("test", true, "blind-memory", false),
      { runSingle, runBlindComparison, runBlindModelComparison }
    );

    expect(runSingle).not.toHaveBeenCalled();
    expect(runBlindComparison).toHaveBeenCalledTimes(1);
    expect(runBlindModelComparison).not.toHaveBeenCalled();
  });

  it.each([true, false])("routes Analyze in blind four-model mode with memory %s", (useMemory) => {
    const runSingle = vi.fn();
    const runBlindComparison = vi.fn();
    const runBlindModelComparison = vi.fn();

    dispatchTestSubmission(
      getEffectiveTestSubmission("test", true, "blind-models", useMemory),
      { runSingle, runBlindComparison, runBlindModelComparison }
    );

    expect(runSingle).not.toHaveBeenCalled();
    expect(runBlindComparison).not.toHaveBeenCalled();
    expect(runBlindModelComparison).toHaveBeenCalledWith(useMemory);
  });

  it.each([
    ["single", true],
    ["single", false],
    ["blind-memory", true],
    ["blind-models", true],
    ["blind-models", false],
  ] as Array<[TestRunMode, boolean]>)("routes a qualifying paste through %s with memory %s", (runMode, useMemory) => {
    const journalText = Array.from({ length: 300 }, () => "word").join(" ");
    const runSingle = vi.fn();
    const runBlindComparison = vi.fn();
    const runBlindModelComparison = vi.fn();
    const submission = getEffectiveTestSubmission("test", true, runMode, useMemory);

    if (shouldAutoAnalyzePastedJournal(journalText, false)) {
      dispatchTestSubmission(submission, { runSingle, runBlindComparison, runBlindModelComparison });
    }

    if (runMode === "blind-memory") {
      expect(runBlindComparison).toHaveBeenCalledTimes(1);
      expect(runSingle).not.toHaveBeenCalled();
      expect(runBlindModelComparison).not.toHaveBeenCalled();
    } else if (runMode === "blind-models") {
      expect(runBlindModelComparison).toHaveBeenCalledWith(useMemory);
      expect(runSingle).not.toHaveBeenCalled();
      expect(runBlindComparison).not.toHaveBeenCalled();
    } else {
      expect(runSingle).toHaveBeenCalledWith(useMemory ? "with-memory" : "without-memory");
      expect(runBlindComparison).not.toHaveBeenCalled();
      expect(runBlindModelComparison).not.toHaveBeenCalled();
    }
  });
});
