import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useUI } from "@/store/useUI";

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const TONES = {
  success: "text-emerald-400",
  error: "text-red-400",
  info: "text-brand-300",
};

export function Toaster() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismissToast);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(0.75rem+var(--safe-top))] z-[70] mx-auto flex max-w-md flex-col items-center gap-2 px-4">
      {toasts.map((t) => {
        const Icon = ICONS[t.kind];
        return (
          <button
            key={t.id}
            onClick={() => dismiss(t.id)}
            className="pointer-events-auto flex w-full animate-slide-up items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-left text-sm font-medium text-white shadow-lg"
          >
            <Icon size={18} className={TONES[t.kind]} />
            <span className="flex-1">{t.message}</span>
          </button>
        );
      })}
    </div>
  );
}
