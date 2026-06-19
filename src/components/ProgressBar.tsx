export function ProgressBar({
  value,
  className = "",
  showLabel = false,
}: {
  value: number;
  className?: string;
  showLabel?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, value));
  const tone =
    pct >= 100
      ? "bg-emerald-500"
      : pct >= 50
        ? "bg-brand-600"
        : "bg-amber-500";
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full ${tone} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="w-9 text-right text-xs font-semibold tabular-nums text-slate-500">
          {pct}%
        </span>
      )}
    </div>
  );
}
