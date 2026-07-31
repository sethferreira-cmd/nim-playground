import { create } from "zustand";
import { DEFAULT_MODEL_IDS } from "./models";

export type PanelStatus = "idle" | "streaming" | "done" | "error";

export interface PanelState {
  modelId: string;
  status: PanelStatus;
  content: string;
  error: string | null;
  startedAt: number | null;
  firstTokenAt: number | null;
  endedAt: number | null;
  tokenCount: number;
}

export interface HistoryEntry {
  id: string;
  prompt: string;
  timestamp: number;
  modelIds: string[];
  results: {
    modelId: string;
    latencyMs: number | null;
    tokensPerSec: number | null;
    tokenCount: number;
  }[];
}

interface NimStore {
  prompt: string;
  temperature: number;
  selectedModelIds: string[];
  runId: number;
  activePrompt: string;
  panels: Record<string, PanelState>;
  history: HistoryEntry[];

  setPrompt: (p: string) => void;
  setTemperature: (t: number) => void;
  toggleModel: (id: string) => void;
  canRun: () => boolean;
  submit: () => void;
  updatePanel: (modelId: string, patch: Partial<PanelState>) => void;
  resetPanel: (modelId: string) => void;
  addHistoryEntry: (entry: HistoryEntry) => void;
  loadHistory: () => void;
  clearHistory: () => void;
}

function freshPanel(modelId: string): PanelState {
  return {
    modelId,
    status: "idle",
    content: "",
    error: null,
    startedAt: null,
    firstTokenAt: null,
    endedAt: null,
    tokenCount: 0,
  };
}

const HISTORY_KEY = "nim-playground-history";
const MAX_MODELS = 4;

export const useNimStore = create<NimStore>((set, get) => ({
  prompt: "",
  temperature: 0.7,
  selectedModelIds: DEFAULT_MODEL_IDS,
  runId: 0,
  activePrompt: "",
  panels: {},
  history: [],

  setPrompt: (p) => set({ prompt: p }),
  setTemperature: (t) => set({ temperature: t }),

  toggleModel: (id) =>
    set((state) => {
      const isSelected = state.selectedModelIds.includes(id);
      if (isSelected) {
        return {
          selectedModelIds: state.selectedModelIds.filter((m) => m !== id),
        };
      }
      if (state.selectedModelIds.length >= MAX_MODELS) return state;
      return { selectedModelIds: [...state.selectedModelIds, id] };
    }),

  canRun: () => {
    const { prompt, selectedModelIds } = get();
    return prompt.trim().length > 0 && selectedModelIds.length >= 2;
  },

  submit: () => {
    const { prompt, selectedModelIds, runId } = get();
    if (prompt.trim().length === 0 || selectedModelIds.length < 2) return;
    const panels: Record<string, PanelState> = {};
    selectedModelIds.forEach((id) => {
      panels[id] = freshPanel(id);
    });
    set({
      runId: runId + 1,
      activePrompt: prompt,
      panels,
    });
  },

  updatePanel: (modelId, patch) =>
    set((state) => ({
      panels: {
        ...state.panels,
        [modelId]: { ...state.panels[modelId], ...patch },
      },
    })),

  resetPanel: (modelId) =>
    set((state) => ({
      panels: { ...state.panels, [modelId]: freshPanel(modelId) },
    })),

  addHistoryEntry: (entry) =>
    set((state) => {
      const history = [entry, ...state.history].slice(0, 25);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
        } catch {
          // localStorage unavailable (private browsing, quota) — ignore
        }
      }
      return { history };
    }),

  loadHistory: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY);
      if (raw) set({ history: JSON.parse(raw) });
    } catch {
      // ignore malformed/unavailable storage
    }
  },

  clearHistory: () => {
    set({ history: [] });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(HISTORY_KEY);
      } catch {
        // ignore
      }
    }
  },
}));

export const MAX_SELECTABLE_MODELS = MAX_MODELS;
