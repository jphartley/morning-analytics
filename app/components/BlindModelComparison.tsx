"use client";

import { useState } from "react";
import { AnalysisPanel } from "./AnalysisPanel";
import { ImagePromptDisclosure } from "./ImagePromptDisclosure";
import type { GeminiModel } from "@/lib/models";
import type { MemoryContextItem } from "@/lib/memory-types";

export const BLIND_MODEL_SLOT_LABELS = ["Model A", "Model B", "Model C", "Model D"] as const;

export type BlindModelSlotStatus = "loading" | "ready" | "error";

export interface BlindModelSlot {
  label: (typeof BLIND_MODEL_SLOT_LABELS)[number];
  model: GeminiModel;
  status: BlindModelSlotStatus;
  analysisText?: string;
  imagePrompt?: string;
  durationMs?: number;
  error?: string;
}

export function assignBlindModelSlots(
  models: GeminiModel[],
  randomFn: () => number = Math.random
): BlindModelSlot[] {
  const shuffled = [...models];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(randomFn() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled.slice(0, BLIND_MODEL_SLOT_LABELS.length).map((model, index) => ({
    label: BLIND_MODEL_SLOT_LABELS[index],
    model,
    status: "loading",
  }));
}

export function formatDurationSeconds(durationMs?: number): string | null {
  if (typeof durationMs !== "number" || Number.isNaN(durationMs)) return null;
  return `${(durationMs / 1000).toFixed(1)}s`;
}

interface BlindModelComparisonProps {
  slots: BlindModelSlot[];
  revealed: boolean;
  useMemory: boolean;
  memoryContext: MemoryContextItem[];
  memoryWarning?: string | null;
  onReveal: () => void;
  onBack: () => void;
}

interface BlindModelComparisonViewProps extends BlindModelComparisonProps {
  activeIndex: number;
  onSelectTab: (index: number) => void;
}

function slotStatusLabel(status: BlindModelSlotStatus): string {
  if (status === "ready") return "Ready";
  if (status === "error") return "Failed";
  return "Loading";
}

function SlotStatusIcon({ status }: { status: BlindModelSlotStatus }) {
  const label = slotStatusLabel(status);

  if (status === "loading") {
    return (
      <span className="inline-flex items-center" title={label}>
        <span
          className="h-4 w-4 rounded-full border-2 border-accent-soft border-t-accent animate-spin"
          aria-hidden="true"
        />
        <span className="sr-only">{label}</span>
      </span>
    );
  }

  if (status === "error") {
    return (
      <span className="inline-flex items-center text-red-600" title={label}>
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <circle cx="12" cy="12" r="9" strokeWidth={2} />
          <path strokeLinecap="round" strokeWidth={2} d="M9 9l6 6M15 9l-6 6" />
        </svg>
        <span className="sr-only">{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center text-accent" title={label}>
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <circle cx="12" cy="12" r="9" strokeWidth={2} />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.5 12.5l2.5 2.5 4.5-5" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function BlindModelComparisonView({
  slots,
  revealed,
  useMemory,
  memoryContext,
  memoryWarning,
  onReveal,
  onBack,
  activeIndex,
  onSelectTab,
}: BlindModelComparisonViewProps) {
  const readyCount = slots.filter((slot) => slot.status === "ready" || slot.status === "error").length;
  const activeSlot = slots[activeIndex] || slots[0];

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-outline bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-ink">
              {revealed ? "4-model comparison" : "Blind 4-model comparison"}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {readyCount} of {slots.length} ready.{" "}
              {revealed
                ? "Model names and timings are now visible."
                : "Model names stay hidden until you reveal them."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!revealed && (
              <button
                type="button"
                onClick={onReveal}
                className="rounded-md bg-accent px-4 py-2 font-medium text-white hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
              >
                Reveal all models
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="rounded-md border border-outline bg-page px-4 py-2 text-ink hover:bg-accent-soft focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2"
            >
              Back to editor
            </button>
          </div>
        </div>
        {memoryWarning && (
          <p className="mt-3 text-sm text-ink" role="status">{memoryWarning}</p>
        )}
        {revealed && useMemory && (
          <div className="mt-3 rounded-md border border-outline bg-accent-soft p-3 text-sm text-ink">
            <p className="font-semibold">Shared memory context</p>
            {memoryContext.length === 0 ? (
              <p className="mt-1 text-ink-muted">No memory was relevant.</p>
            ) : (
              <ul className="mt-1 space-y-1 text-ink-muted">
                {memoryContext.map((memory) => (
                  <li key={`${memory.id}-${memory.version}`}>{memory.title}: {memory.summary}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div role="tablist" aria-label="Model comparison results" className="flex flex-wrap gap-2">
        {slots.map((slot, index) => {
          const selected = index === activeIndex;
          const duration = revealed ? formatDurationSeconds(slot.durationMs) : null;
          const tabLabel = revealed
            ? `${slot.model.displayName}${duration && slot.status !== "loading" ? ` (${duration})` : ""}`
            : slot.label;

          return (
            <button
              key={slot.label}
              type="button"
              role="tab"
              id={`model-comparison-tab-${index}`}
              aria-selected={selected}
              aria-controls={`model-comparison-panel-${index}`}
              onClick={() => onSelectTab(index)}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${
                selected
                  ? "border-accent bg-accent-soft text-ink"
                  : "border-outline bg-surface text-ink-muted hover:bg-page"
              }`}
            >
              <span className="font-medium">{tabLabel}</span>
              <SlotStatusIcon status={slot.status} />
            </button>
          );
        })}
      </div>

      {activeSlot && (
        <section
          role="tabpanel"
          id={`model-comparison-panel-${activeIndex}`}
          aria-labelledby={`model-comparison-tab-${activeIndex}`}
          className="rounded-lg border border-outline bg-page p-4"
        >
          {activeSlot.status === "loading" && (
            <div className="flex items-center gap-3 text-sm text-ink-muted" role="status">
              <span
                className="h-4 w-4 rounded-full border-2 border-accent-soft border-t-accent animate-spin"
                aria-hidden="true"
              />
              <p>This model is still generating an analysis.</p>
            </div>
          )}
          {activeSlot.status === "error" && (
            <p className="text-sm text-ink">{activeSlot.error || "This model could not complete the analysis."}</p>
          )}
          {activeSlot.status === "ready" && (
            <div className="space-y-4">
              <AnalysisPanel analysisText={activeSlot.analysisText || ""} showReadingMetadata={false} />
              {activeSlot.imagePrompt && <ImagePromptDisclosure imagePrompt={activeSlot.imagePrompt} />}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function BlindModelComparison(props: BlindModelComparisonProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <BlindModelComparisonView
      {...props}
      activeIndex={activeIndex}
      onSelectTab={setActiveIndex}
    />
  );
}
