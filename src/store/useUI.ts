import { create } from "zustand";
import { uid } from "@/lib/id";

export type ToastKind = "success" | "error" | "info";

export interface Toast {
  id: string;
  message: string;
  kind: ToastKind;
}

interface UIState {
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
