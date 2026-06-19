import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Spinner } from "@/components/Spinner";
import { fullTimestamp, formatBytes } from "@/lib/format";
import { formatCoords, mapsUrl } from "@/lib/geo";
import { PHASES, type Phase } from "@/types";

export function PhotoDetailPage() {
  const { id = "", photoId = "" } = useParams();
  const navigate = useNavigate();
  const photos = useStore((s) => s.photos);
  const updatePhoto = useStore((s) => s.updatePhoto);
  const removePhoto = useStore((s) => s.removePhoto);
  const toast = useUI((s) => s.toast);

  const projectPhotos = useMemo(
    () => photos.filter((p) => p.projectId === id),
    [photos, id],
  );
  const index = projectPhotos.findIndex((p) => p.id === photoId);
  const photo = projectPhotos[index];

  const url = usePhotoUrl(photo?.id, "full");
  const [caption, setCaption] = useState(photo?.caption ?? "");
  const [tagDraft, setTagDraft] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Keep local caption synced when navigating between photos.
  useEffect(() => {
    setCaption(photo?.caption ?? "");
    setTagDraft("");
  }, [photo?.id]);

  if (!photo) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-black text-white">
        <p>Photo not available.</p>
        <button onClick={() => navigate(`/project/${id}`)} className="btn bg-white text-slate-900">
          Back to project
        </button>
      </div>
    );
  }

  const prev = projectPhotos[index - 1];
  const next = projectPhotos[index + 1];
  const coords = formatCoords(photo.lat, photo.lng);

  function go(target?: { id: string }) {
    if (target) navigate(`/project/${id}/photo/${target.id}`, { replace: true });
  }

  function saveCaption() {
    if (caption !== photo!.caption) updatePhoto(photo!.id, { caption });
  }

  function setPhase(phase: Phase) {
    updatePhoto(photo!.id, { phase });
  }

  function addTag() {
    const t = tagDraft.trim().toLowerCase();
    if (t && !photo!.tags.includes(t)) {
      updatePhoto(photo!.id, { tags: [...photo!.tags, t] });
    }
    setTagDraft("");
  }

  function removeTag(tag: string) {
    updatePhoto(photo!.id, { tags: photo!.tags.filter((t) => t !== tag) });
  }

  async function doDelete() {
    await removePhoto(photo!.id);
    toast("Photo deleted", "success");
    if (next) go(next);
    else if (prev) go(prev);
    else navigate(`/project/${id}`);
  }

  return (
    <div className="flex flex-1 flex-col bg-slate-900">
      {/* Top bar */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 pt-[calc(0.75rem+var(--safe-top))]">
        <button
          onClick={() => navigate(`/project/${id}`)}
          className="grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
          aria-label="Close"
        >
          <X size={22} />
        </button>
        <span className="rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          {index + 1} / {projectPhotos.length}
        </span>
        <button
          onClick={() => setConfirmDelete(true)}
          className="grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
          aria-label="Delete photo"
        >
          <Trash2 size={19} />
        </button>
      </header>

      {/* Image */}
      <div className="relative flex min-h-[44vh] flex-1 items-center justify-center overflow-hidden bg-black">
        {url ? (
          <img
            src={url}
            alt={photo.caption || "Site photo"}
            className="max-h-full max-w-full animate-fade-in object-contain"
          />
        ) : (
          <Spinner size={28} className="text-white" />
        )}

        {prev && (
          <button
            onClick={() => go(prev)}
            className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur"
            aria-label="Previous photo"
          >
            <ChevronLeft size={24} />
          </button>
        )}
        {next && (
          <button
            onClick={() => go(next)}
            className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur"
            aria-label="Next photo"
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>

      {/* Info panel */}
      <div className="no-scrollbar max-h-[46%] space-y-4 overflow-y-auto rounded-t-3xl bg-white px-5 pb-[calc(1.25rem+var(--safe-bottom))] pt-4">
        {/* Phase */}
        <div className="grid grid-cols-3 gap-2">
          {PHASES.map((p) => {
            const active = photo.phase === p.value;
            return (
              <button
                key={p.value}
                onClick={() => setPhase(p.value)}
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

        {/* Caption */}
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onBlur={saveCaption}
          rows={2}
          placeholder="Add a caption…"
          className="input resize-none"
        />

        {/* Tags */}
        <div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {photo.tags.map((tag) => (
              <button
                key={tag}
                onClick={() => removeTag(tag)}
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

        {/* Meta */}
        <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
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
      </div>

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
