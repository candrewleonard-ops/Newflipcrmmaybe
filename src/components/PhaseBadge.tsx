import { PHASE_META, type Phase } from "@/types";

export function PhaseBadge({
  phase,
  className = "",
}: {
  phase: Phase;
  className?: string;
}) {
  const meta = PHASE_META[phase];
  return (
    <span className={`chip ${meta.chip} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
