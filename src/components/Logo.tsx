import { Aperture } from "lucide-react";

export function Logo({
  size = "md",
  withWordmark = true,
}: {
  size?: "sm" | "md" | "lg";
  withWordmark?: boolean;
}) {
  const box =
    size === "lg" ? "h-11 w-11" : size === "sm" ? "h-7 w-7" : "h-9 w-9";
  const icon = size === "lg" ? 26 : size === "sm" ? 16 : 20;
  const text =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`grid ${box} place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-float`}
      >
        <Aperture size={icon} strokeWidth={2.25} />
      </div>
      {withWordmark && (
        <span className={`font-bold tracking-tight text-slate-900 ${text}`}>
          Site<span className="text-brand-600">Shot</span>
        </span>
      )}
    </div>
  );
}
