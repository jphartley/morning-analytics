export interface GeminiModel {
  id: string;
  displayName: string;
  description: string;
  thinking?: {
    supported: boolean;
    level?: GeminiThinkingLevel;
  };
}

export type GeminiThinkingLevel = "minimal" | "low" | "medium" | "high";

export const GEMINI_MODELS: GeminiModel[] = [
  {
    id: "gemini-3.1-pro-preview",
    displayName: "Gemini 3.1 Pro Preview",
    description: "Current baseline; default",
    thinking: {
      supported: true,
      level: "high",
    },
  },
  {
    id: "gemini-helium",
    displayName: "Gemini Helium",
    description: "Fast, efficient Gemini 4 workhorse",
    thinking: {
      supported: true,
      level: "medium",
    },
  },
  {
    id: "gemini-4-neon",
    displayName: "Gemini Neon",
    description: "Fast frontier Gemini 4 reasoning",
    thinking: {
      supported: true,
      level: "high",
    },
  },
  {
    id: "gemini-4-carbon",
    displayName: "Gemini Carbon",
    description: "Deepest Gemini 4 reasoning",
    thinking: {
      supported: true,
      level: "medium",
    },
  },
];

export const DEFAULT_MODEL_ID = "gemini-3.1-pro-preview";

export function getGeminiModelById(modelId?: string): GeminiModel | null {
  if (!modelId) {
    return null;
  }

  return GEMINI_MODELS.find((model) => model.id === modelId) || null;
}

export function getSupportedGeminiModel(modelId?: string): GeminiModel {
  return getGeminiModelById(modelId) || getGeminiModelById(DEFAULT_MODEL_ID)!;
}
