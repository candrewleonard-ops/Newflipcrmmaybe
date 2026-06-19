import { Link } from "react-router-dom";
import { ImageIcon, MapPin } from "lucide-react";
import type { Photo, Project } from "@/types";
import { PhotoThumb } from "./PhotoThumb";
import { ProgressBar } from "./ProgressBar";
import { projectProgress } from "@/store/useStore";
import { relativeTime } from "@/lib/format";

export function ProjectCard({
  project,
  photos,
}: {
  project: Project;
  photos: Photo[];
}) {
  const cover =
    photos.find((p) => p.id === project.coverPhotoId) ?? photos[0];
  const progress = projectProgress(project.status, photos);

  return (
    <Link
      to={`/project/${project.id}`}
      className="card group block overflow-hidden transition active:scale-[0.99]"
    >
      <div className="relative aspect-[16/10] w-full">
        {cover ? (
          <PhotoThumb photo={cover} rounded="rounded-none" className="h-full w-full" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-300">
            <ImageIcon size={32} />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent p-3 pt-8">
          <h3 className="line-clamp-1 font-bold text-white drop-shadow">
            {project.name}
          </h3>
        </div>
        {project.status === "complete" && (
          <span className="chip absolute right-2.5 top-2.5 bg-emerald-500 text-white">
            Complete
          </span>
        )}
      </div>

      <div className="space-y-2.5 p-3.5">
        {project.address && (
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <MapPin size={13} className="shrink-0" />
            <span className="line-clamp-1">{project.address}</span>
          </p>
        )}
        <ProgressBar value={progress} showLabel />
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span className="flex items-center gap-1">
            <ImageIcon size={13} />
            {photos.length} {photos.length === 1 ? "photo" : "photos"}
          </span>
          <span>{relativeTime(project.updatedAt)}</span>
        </div>
      </div>
    </Link>
  );
}
