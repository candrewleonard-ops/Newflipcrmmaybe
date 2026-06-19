import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/** A bottom sheet for quick, focused actions (forms, pickers). */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative mx-auto flex max-h-[88%] w-full max-w-md animate-slide-up flex-col rounded-t-3xl bg-white shadow-sheet">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <div className="mx-auto mb-1 h-1.5 w-10 rounded-full bg-slate-200" />
        </div>
        {title && (
          <div className="flex items-center justify-between px-5 pb-2">
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <button
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-2">
          {children}
        </div>
        {footer && (
          <div className="border-t border-slate-100 px-5 pb-[calc(1rem+var(--safe-bottom))] pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
