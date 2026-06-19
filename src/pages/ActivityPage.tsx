import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Activity, Camera } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { PhotoThumb } from "@/components/PhotoThumb";
import { PhaseBadge } from "@/components/PhaseBadge";
import { EmptyState } from "@/components/EmptyState";
import { clockTime, dayHeading, dayKey } from "@/lib/format";
import type { Photo } from "@/types";

export function ActivityPage() {
  const photos = useStore((s) => s.photos);
  const projects = useStore((s) => s.projects);
  const openCapture = useUI((s) => s.openCapture);

  const projectName = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [projects]);

  const groups = useMemo(() => {
    const map = new Map<string, { key: string; ts: number; photos: Photo[] }>();
    for (const photo of photos) {
      const key = dayKey(photo.takenAt);
      const existing = map.get(key);
      if (existing) existing.photos.push(photo);
      else map.set(key, { key, ts: photo.takenAt, photos: [photo] });
    }
    return Array.from(map.values()).sort((a, b) => b.ts - a.ts);
  }, [photos]);

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 bg-slate-50/90 px-4 pb-3 pt-[calc(0.75rem+var(--safe-top))] backdrop-blur">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Activity
        </h1>
        <p className="text-sm text-slate-500">
          Every shot across your sites, newest first.
        </p>
      </header>

      <div className="flex-1 px-4 pb-28">
        {photos.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No activity yet"
            description="Photos you capture will show up here as a running progress feed."
            action={
              <button onClick={() => openCapture()} className="btn-primary">
                <Camera size={18} /> Capture photo
              </button>
            }
          />
        ) : (
          <div className="space-y-5 pt-1">
            {groups.map((group) => (
              <div key={group.key}>
                <h3 className="mb-2 text-sm font-bold text-slate-700">
                  {dayHeading(group.ts)}
                </h3>
                <div className="space-y-2">
                  {group.photos.map((photo) => (
                    <Link
                      key={photo.id}
                      to={`/project/${photo.projectId}/photo/${photo.id}`}
                      className="card flex items-center gap-3 p-2.5 transition active:scale-[0.99]"
                    >
                      <PhotoThumb
                        photo={photo}
                        className="h-14 w-14 shrink-0"
                        rounded="rounded-lg"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-semibold text-slate-800">
                          {projectName.get(photo.projectId) ?? "Project"}
                        </p>
                        <p className="line-clamp-1 text-xs text-slate-500">
                          {photo.caption || "No caption"}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <PhaseBadge phase={photo.phase} />
                          <span className="text-[11px] text-slate-400">
                            {clockTime(photo.takenAt)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
