import { Loader2 } from "lucide-react";

export function Spinner({
  size = 20,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Loader2
      size={size}
      className={`animate-spin text-brand-600 ${className}`}
    />
  );
}

export function FullScreenLoader({ label }: { label?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-slate-400">
      <Spinner size={28} />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  );
}
