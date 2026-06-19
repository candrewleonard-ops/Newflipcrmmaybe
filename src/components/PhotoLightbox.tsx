import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { usePhotoUrl } from "@/lib/blobCache";
import { ConfirmDialog } from "./ConfirmDialog";
import { Spinner } from "./Spinner";
import { fullTimestamp, formatBytes } from "@/lib/format";
import { formatCoords, mapsUrl } from "@/lib/geo";
import { PHASES, type Phase } from "@/types";

/** Desktop photo viewer: large image with an editable detail panel. */
export function PhotoLightbox({
  projectId,
  photoId,
  onNavigate,
  onClose,
}: {
  projectId: string;
  photoId: string | null;
  onNavigate: (photoId: string | null) => void;
  onClose: () => void;
}) {
  const photos = useStore((s) => s.photos);
  const updatePhoto = useStore((s) => s.updatePhoto);
  const removePhoto = useStore((s) => s.removePhoto);
  const toast = useUI((s) => s.toast);

  const projectPhotos = useMemo(
    () =>
      photos
        .filter((p) => p.projectId === projectId)
        .sort((a, b) => b.takenAt - a.takenAt),
    [photos, projectId],
  );
  const index = projectPhotos.findIndex((p) => p.id === photoId);
  const photo = projectPhotos[index];

  const url = usePhotoUrl(photo?.id, "full");
  const [caption, setCaption] = useState(photo?.caption ?? "");
  const [tagDraft, setTagDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const prev = projectPhotos[index - 1];
  const next = projectPhotos[index + 1];

  useEffect(() => {
    setCaption(photo?.caption ?? "");
    setTagDraft("");
  }, [photo?.id]);

  useEffect(() => {
    if (!photoId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && prev) onNavigate(prev.id);
      if (e.key === "ArrowRight" && next) onNavigate(next.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [photoId, prev, next, onClose, onNavigate]);

  if (!photoId || !photo) return null;

  const coords = formatCoords(photo.lat, photo.lng);

  function saveCaption() {
    if (caption !== photo!.caption) updatePhoto(photo!.id, { caption });
  }

  function addTag() {
    const t = tagDraft.trim().toLowerCase();
    if (t && !photo!.tags.includes(t)) {
      updatePhoto(photo!.id, { tags: [...photo!.tags, t] });
    }
    setTagDraft("");
  }

  async function doDelete() {
    setConfirmDelete(false);
    await removePhoto(photo!.id);
    toast("Photo deleted", "success");
    if (next) onNavigate(next.id);
    else if (prev) onNavigate(prev.id);
    else onClose();
  }

  return (
    <div className="fixed inset-0 z-[70] flex animate-fade-in bg-slate-900/95">
      {/* Image area */}
      <div className="relative flex flex-1 items-center justify-center p-6">
        <button
          onClick={onClose}
          className="absolute left-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Close"
        >
          <X size={22} />
        </button>
        <span className="absolute top-5 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-white">
          {index + 1} / {projectPhotos.length}
        </span>

        {url ? (
          <img
            src={url}
            alt={photo.caption || "Site photo"}
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
          />
        ) : (
          <Spinner size={30} className="text-white" />
        )}

        {prev && (
          <button
            onClick={() => onNavigate(prev.id)}
            className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Previous"
          >
            <ChevronLeft size={26} />
          </button>
        )}
        {next && (
          <button
            onClick={() => onNavigate(next.id)}
            className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Next"
          >
            <ChevronRight size={26} />
          </button>
        )}
      </div>

      {/* Detail panel */}
      <aside className="flex w-[360px] shrink-0 flex-col overflow-y-auto bg-white p-5">
        <div className="grid grid-cols-3 gap-2">
          {PHASES.map((p) => {
            const active = photo.phase === p.value;
            return (
              <button
                key={p.value}
                onClick={() => updatePhoto(photo.id, { phase: p.value as Phase })}
                className={`rounded-xl border-2 py-2 text-sm font-semibold transition ${
                  active
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-transparent bg-slate-100 text-slate-500"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onBlur={saveCaption}
          rows={3}
          placeholder="Add a caption…"
          className="input mt-4 resize-none"
        />

        <div className="mt-4">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {photo.tags.map((tag) => (
              <button
                key={tag}
                onClick={() =>
                  updatePhoto(photo.id, {
                    tags: photo.tags.filter((t) => t !== tag),
                  })
                }
                className="chip bg-slate-100 text-slate-600"
              >
                {tag}
                <X size={12} />
              </button>
            ))}
          </div>
          <div className="relative">
            <Tag
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTag()}
              onBlur={addTag}
              placeholder="Add tag"
              className="input py-2.5 pl-9 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <p>{fullTimestamp(photo.takenAt)}</p>
          {coords && (
            <a
              href={mapsUrl(photo.lat!, photo.lng!)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-brand-600"
            >
              <MapPin size={13} /> {coords}
            </a>
          )}
          <p>
            {photo.width}×{photo.height} · {formatBytes(photo.bytes)}
          </p>
        </div>

        <button
          onClick={() => setConfirmDelete(true)}
          className="btn-danger mt-5"
        >
          <Trash2 size={16} /> Delete photo
        </button>
      </aside>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this photo?"
        message="This permanently removes the photo from the project."
        confirmLabel="Delete"
        destructive
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
