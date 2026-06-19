import { useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useStore } from "@/store/useStore";
import { usePhotoUrl } from "@/lib/blobCache";
import { PhotoThumb } from "@/components/PhotoThumb";
import { EmptyState } from "@/components/EmptyState";
import { ArrowLeftRight } from "lucide-react";
import { format } from "date-fns";
import type { Photo } from "@/types";

export function ComparePage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const photos = useStore((s) => s.photos);

  const projectPhotos = useMemo(
    // Oldest → newest reads naturally as a progress story.
    () =>
      photos
        .filter((p) => p.projectId === id)
        .sort((a, b) => a.takenAt - b.takenAt),
    [photos, id],
  );

  const [leftId, setLeftId] = useState(() => projectPhotos[0]?.id);
  const [rightId, setRightId] = useState(
    () => projectPhotos[projectPhotos.length - 1]?.id,
  );
  const [pct, setPct] = useState(50);
  const areaRef = useRef<HTMLDivElement>(null);

  const left = projectPhotos.find((p) => p.id === leftId);
  const right = projectPhotos.find((p) => p.id === rightId);
  const leftUrl = usePhotoUrl(left?.id, "full");
  const rightUrl = usePhotoUrl(right?.id, "full");

  function onDrag(clientX: number) {
    const el = areaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    setPct(Math.min(100, Math.max(0, x)));
  }

  if (projectPhotos.length < 2) {
    return (
      <div className="flex flex-1 flex-col bg-slate-900 text-white">
        <Header onBack={() => navigate(`/project/${id}`)} />
        <EmptyState
          icon={ArrowLeftRight}
          title="Need two photos"
          description="Capture at least two photos to compare progress side by side."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col bg-slate-900">
      <Header onBack={() => navigate(`/project/${id}`)} />

      {/* Comparison */}
      <div
        ref={areaRef}
        className="relative flex-1 touch-none select-none overflow-hidden bg-black"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          onDrag(e.clientX);
        }}
        onPointerMove={(e) => e.buttons === 1 && onDrag(e.clientX)}
      >
        {/* After (base) */}
        {rightUrl && (
          <img
            src={rightUrl}
            alt="After"
            className="absolute inset-0 h-full w-full object-contain"
            draggable={false}
          />
        )}
        {/* Before (clipped overlay) */}
        {leftUrl && (
          <img
            src={leftUrl}
            alt="Before"
            className="absolute inset-0 h-full w-full object-contain"
            style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
            draggable={false}
          />
        )}

        {/* Labels */}
        {left && (
          <Badge className="left-3 top-3">
            Before · {format(left.takenAt, "MMM d")}
          </Badge>
        )}
        {right && (
          <Badge className="right-3 top-3">
            After · {format(right.takenAt, "MMM d")}
          </Badge>
        )}

        {/* Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white"
          style={{ left: `${pct}%` }}
        >
          <div className="absolute top-1/2 -ml-5 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-700 shadow-lg">
            <ArrowLeftRight size={18} />
          </div>
        </div>
      </div>

      {/* Pickers */}
      <div className="space-y-3 bg-white px-4 pb-[calc(1rem+var(--safe-bottom))] pt-3">
        <Filmstrip
          label="Before"
          photos={projectPhotos}
          selectedId={leftId}
          onSelect={setLeftId}
        />
        <Filmstrip
          label="After"
          photos={projectPhotos}
          selectedId={rightId}
          onSelect={setRightId}
        />
      </div>
    </div>
  );
}

function Header({ onBack }: { onBack: () => void }) {
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 p-3 pt-[calc(0.75rem+var(--safe-top))]">
      <button
        onClick={onBack}
        className="grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
        aria-label="Back"
      >
        <ChevronLeft size={22} />
      </button>
      <h1 className="font-bold text-white drop-shadow">Before / After</h1>
    </header>
  );
}

function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`absolute z-10 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur ${className}`}
    >
      {children}
    </span>
  );
}

function Filmstrip({
  label,
  photos,
  selectedId,
  onSelect,
}: {
  label: string;
  photos: Photo[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {photos.map((photo) => (
          <button
            key={photo.id}
            onClick={() => onSelect(photo.id)}
            className={`shrink-0 overflow-hidden rounded-lg ring-2 transition ${
              selectedId === photo.id
                ? "ring-brand-600"
                : "ring-transparent opacity-70"
            }`}
          >
            <PhotoThumb photo={photo} className="h-14 w-14" rounded="rounded-lg" />
          </button>
        ))}
      </div>
    </div>
  );
}
