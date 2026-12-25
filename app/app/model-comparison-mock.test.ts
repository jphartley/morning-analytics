import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testActor } from "@/test/actor";
import { GEMINI_MODELS } from "@/lib/models";

const mocks = vi.hoisted(() => ({
  requireActor: vi.fn(),
}));

vi.mock("@/lib/server-authorization", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/server-authorization")>(),
  requireActor: mocks.requireActor,
}));
vi.mock("@/lib/analytics-storage", () => ({
  saveAnalysis: vi.fn(),
  updateAnalysisImageGeneration: vi.fn(),
  deleteAnalysisWithImages: vi.fn(),
}));
vi.mock("@/lib/authorized-image-storage", () => ({
  allocateAnalysisResource: vi.fn(),
  ownedImageResource: vi.fn(),
  recordGeneratedImages: vi.fn(),
  assertImagePaths: vi.fn(),
}));
vi.mock("@/lib/image-generation-orchestrator", () => ({
  executeImageGeneration: vi.fn(),
}));
vi.mock("@/lib/image-providers/registry", () => ({
  resolveImageGenerationSelection: vi.fn(),
}));
vi.mock("@/lib/memory-service", () => ({
  selectMemoryContext: vi.fn(),
  updateMemoryForSavedAnalysis: vi.fn(),
}));
vi.mock("@/lib/memory-storage", () => ({
  getNewestEntriesForReplay: vi.fn(),
  listMemoriesWithEvidence: vi.fn(),
  listMemoryCatalog: vi.fn(),
  resetMemoryStore: vi.fn(),
}));
vi.mock("@/lib/memory-rebuild", () => ({
  normalizeMemoryRebuildCount: vi.fn(),
  rebuildMemoryStore: vi.fn(),
}));

import { runModelComparisonTurn } from "./actions";
import { executeImageGeneration } from "@/lib/image-generation-orchestrator";
import { saveAnalysis } from "@/lib/analytics-storage";
import { updateMemoryForSavedAnalysis } from "@/lib/memory-service";

describe("blind four-model comparison in mock mode", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv("USE_AI_MOCKS", "true");
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_TEST_VIEW_ENABLED", "true");
    mocks.requireActor.mockResolvedValue(testActor());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("fills every comparison turn from mock analysis without a Gemini API key", async () => {
    const turns = Promise.all(GEMINI_MODELS.map((model) => runModelComparisonTurn({
      journalText: "A mocked morning pages entry.",
      modelId: model.id,
      persona: "jungian",
      useMemory: false,
    })));

    await vi.advanceTimersByTimeAsync(2000);
    const results = await turns;

    expect(results).toHaveLength(4);
    for (const [index, result] of results.entries()) {
      expect(result.success).toBe(true);
      expect(result.modelId).toBe(GEMINI_MODELS[index].id);
      expect(result.analysisText).toContain("Ah, welcome, soul-friend.");
      expect(result.imagePrompt).toContain("Georgia O'Keeffe");
      expect(result.durationMs).toEqual(expect.any(Number));
    }
    expect(executeImageGeneration).not.toHaveBeenCalled();
    expect(saveAnalysis).not.toHaveBeenCalled();
    expect(updateMemoryForSavedAnalysis).not.toHaveBeenCalled();
  });
});
