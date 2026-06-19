import { create } from "zustand";
import { uid } from "@/lib/id";

export type ToastKind = "success" | "error" | "info";

export interface Toast {
  id: string;
  message: string;
  kind: ToastKind;
}

export type AppMode = "mobile" | "desktop";

const MODE_KEY = "siteshot-mode";

function readMode(): AppMode {
  try {
    return localStorage.getItem(MODE_KEY) === "desktop" ? "desktop" : "mobile";
  } catch {
    return "mobile";
  }
}

function persistMode(mode: AppMode) {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* storage unavailable — fall back to in-memory only */
  }
}

interface UIState {
  /** Layout mode — persisted across sessions. */
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  toggleMode: () => void;

  /** Capture overlay. When open, `capturePresetProjectId` may pin a project. */
  captureOpen: boolean;
  capturePresetProjectId: string | null;
  openCapture: (projectId?: string) => void;
  closeCapture: () => void;

  toasts: Toast[];
  toast: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: string) => void;
}

export const useUI = create<UIState>((set) => ({
  mode: readMode(),
  setMode: (mode) => {
    persistMode(mode);
    set({ mode });
  },
  toggleMode: () =>
    set((s) => {
      const mode: AppMode = s.mode === "mobile" ? "desktop" : "mobile";
      persistMode(mode);
      return { mode };
    }),

  captureOpen: false,
  capturePresetProjectId: null,
  openCapture: (projectId) =>
    set({ captureOpen: true, capturePresetProjectId: projectId ?? null }),
  closeCapture: () =>
    set({ captureOpen: false, capturePresetProjectId: null }),

  toasts: [],
  toast: (message, kind = "info") => {
    const id = uid("t");
    set((s) => ({ toasts: [...s.toasts, { id, message, kind }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
