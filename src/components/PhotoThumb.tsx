import { usePhotoUrl } from "@/lib/blobCache";
import type { Photo } from "@/types";

export function PhotoThumb({
  photo,
  variant = "thumb",
  className = "",
  rounded = "rounded-xl",
}: {
  photo: Photo;
  variant?: "thumb" | "full";
  className?: string;
  rounded?: string;
}) {
  const url = usePhotoUrl(photo.id, variant);

  return (
    <div
      className={`relative overflow-hidden bg-slate-200 ${rounded} ${className}`}
    >
      {url ? (
        <img
          src={url}
          alt={photo.caption || "Site photo"}
          loading="lazy"
          className="h-full w-full animate-fade-in object-cover"
          draggable={false}
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-slate-200" />
      )}
    </div>
  );
}
