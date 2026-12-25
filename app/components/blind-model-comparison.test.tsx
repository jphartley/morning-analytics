import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GEMINI_MODELS } from "@/lib/models";
import {
  assignBlindModelSlots,
  BlindModelComparison,
  BlindModelComparisonView,
  formatDurationSeconds,
  type BlindModelSlot,
} from "./BlindModelComparison";

function readySlots(): BlindModelSlot[] {
  return assignBlindModelSlots(GEMINI_MODELS, () => 0).map((slot, index) => ({
    ...slot,
    status: "ready" as const,
    analysisText: `Analysis ${index + 1}`,
    imagePrompt: `Prompt ${index + 1}`,
    durationMs: 1200 + index * 100,
  }));
}

describe("blind model comparison", () => {
  it("assigns four models to randomized blind slots", () => {
    const first = assignBlindModelSlots(GEMINI_MODELS, () => 0);
    const second = assignBlindModelSlots(GEMINI_MODELS, () => 0.99);

    expect(first.map((slot) => slot.label)).toEqual(["Model A", "Model B", "Model C", "Model D"]);
    expect(first.map((slot) => slot.model.id).sort()).toEqual(GEMINI_MODELS.map((model) => model.id).sort());
    expect(second.map((slot) => slot.model.id)).not.toEqual(first.map((slot) => slot.model.id));
  });

  it("hides model names and timings before reveal", () => {
    const html = renderToStaticMarkup(
      <BlindModelComparison
        slots={readySlots()}
        revealed={false}
        useMemory={false}
        memoryContext={[]}
        onReveal={() => undefined}
        onBack={() => undefined}
      />
    );

    expect(html).toContain("Reveal all models");
    expect(html).toContain("Model A");
    expect(html).toContain("Model D");
    expect(html).toContain("Model names stay hidden until you reveal them.");
    expect(html).not.toContain("Gemini Helium");
    expect(html).not.toContain("Gemini Carbon");
    expect(html).not.toContain("1.2s");
    expect(html).toContain("Analysis 1");
  });

  it("reveals every model name and elapsed time from one header action", () => {
    const html = renderToStaticMarkup(
      <BlindModelComparisonView
        slots={readySlots()}
        revealed
        useMemory
        memoryContext={[{
          id: "00000000-0000-4000-8000-000000000001",
          version: 1,
          title: "India holiday",
          summary: "Upcoming travel.",
        }]}
        onReveal={() => undefined}
        onBack={() => undefined}
        activeIndex={0}
        onSelectTab={() => undefined}
      />
    );

    expect(html).not.toContain("Reveal all models");
    expect(html).toContain("Model names and timings are now visible.");
    expect(html).not.toContain("Model names stay hidden until you reveal them.");
    expect(html).toContain("Gemini 3.1 Pro Preview");
    expect(html).toContain("Gemini Helium");
    expect(html).toContain("Gemini Neon");
    expect(html).toContain("Gemini Carbon");
    expect(html).toContain("1.2s");
    expect(html).toContain("Shared memory context");
    expect(html).toContain("India holiday: Upcoming travel.");
  });

  it("shows an isolated error on a failed tab without hiding the others", () => {
    const slots = readySlots();
    slots[1] = { ...slots[1], status: "error", error: "This model could not complete the analysis.", analysisText: undefined };

    const html = renderToStaticMarkup(
      <BlindModelComparisonView
        slots={slots}
        revealed={false}
        useMemory={false}
        memoryContext={[]}
        onReveal={() => undefined}
        onBack={() => undefined}
        activeIndex={1}
        onSelectTab={() => undefined}
      />
    );

    expect(html).toContain("This model could not complete the analysis.");
    expect(html).toContain("title=\"Failed\"");
    expect(html).toContain("title=\"Ready\"");
    expect(html).toContain("sr-only");
  });

  it("shows a spinner on tabs that are still generating", () => {
    const slots = readySlots();
    slots[2] = { ...slots[2], status: "loading", analysisText: undefined, imagePrompt: undefined };

    const html = renderToStaticMarkup(
      <BlindModelComparisonView
        slots={slots}
        revealed={false}
        useMemory={false}
        memoryContext={[]}
        onReveal={() => undefined}
        onBack={() => undefined}
        activeIndex={2}
        onSelectTab={() => undefined}
      />
    );

    expect(html).toContain("Loading");
    expect(html).toContain("animate-spin");
    expect(html).toContain("This model is still generating an analysis.");
    expect(html).not.toContain(">Loading...<");
  });

  it("formats elapsed durations in seconds", () => {
    expect(formatDurationSeconds(4200)).toBe("4.2s");
    expect(formatDurationSeconds(undefined)).toBeNull();
  });
});
