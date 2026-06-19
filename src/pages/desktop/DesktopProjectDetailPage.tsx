import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ImageIcon,
  MapPin,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  useStore,
  projectProgress,
  phaseBreakdown,
} from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { PhotoThumb } from "@/components/PhotoThumb";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState } from "@/components/EmptyState";
import { Sheet } from "@/components/Sheet";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { TasksPanel } from "@/components/TasksPanel";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { groupPhotosByDay } from "@/lib/group";
import { dayHeading } from "@/lib/format";
import { formatCoords, mapsUrl } from "@/lib/geo";
import { PHASES, type Phase } from "@/types";

type Filter = "all" | Phase;

export function DesktopProjectDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const project = useStore((s) => s.projects.find((p) => p.id === id));
  const photos = useStore((s) => s.photos);
  const updateProject = useStore((s) => s.updateProject);
  const removeProject = useStore((s) => s.removeProject);
  const openCapture = useUI((s) => s.openCapture);
  const toast = useUI((s) => s.toast);

  const [filter, setFilter] = useState<Filter>("all");
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const projectPhotos = useMemo(
    () =>
      photos
        .filter((p) => p.projectId === id)
        .sort((a, b) => b.takenAt - a.takenAt),
    [photos, id],
  );
  const visible = useMemo(
    () =>
      filter === "all"
        ? projectPhotos
        : projectPhotos.filter((p) => p.phase === filter),
    [projectPhotos, filter],
  );
  const groups = useMemo(() => groupPhotosByDay(visible), [visible]);
  const counts = useMemo(() => phaseBreakdown(projectPhotos), [projectPhotos]);

  if (!project) {
    return (
      <div className="mx-auto max-w-2xl p-10">
        <EmptyState
          icon={ImageIcon}
          title="Project not found"
          description="It may have been deleted."
          action={
            <Link to="/" className="btn-primary">
              Back to projects
            </Link>
          }
        />
      </div>
    );
  }

  const progress = projectProgress(project.status, projectPhotos);
  const coords = formatCoords(project.lat, project.lng);
  const isComplete = project.status === "complete";

  async function toggleComplete() {
    await updateProject(id, { status: isComplete ? "active" : "complete" });
    toast(isComplete ? "Project reopened" : "Project marked complete", "success");
  }

  async function doDelete() {
    await removeProject(id);
    navigate("/");
  }

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <div className="border-b border-slate-200 bg-white px-8 py-4">
        <Link
          to="/"
          className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-700"
        >
          <ChevronLeft size={16} /> Projects
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {project.name}
              </h1>
              {isComplete && (
                <span className="chip bg-emerald-100 text-emerald-700">
                  Complete
                </span>
              )}
            </div>
            {(coords || project.address) &&
              (coords ? (
                <a
                  href={mapsUrl(project.lat!, project.lng!)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 flex items-center gap-1 text-sm text-brand-600"
                >
                  <MapPin size={14} /> {project.address || coords}
                </a>
              ) : (
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                  <MapPin size={14} /> {project.address}
                </p>
              ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => openCapture(id)} className="btn-primary">
              <Camera size={17} /> Add photos
            </button>
            {projectPhotos.length >= 2 && (
              <Link to={`/project/${id}/compare`} className="btn-ghost">
                <ArrowLeftRight size={16} /> Compare
              </Link>
            )}
            <button onClick={toggleComplete} className="btn-ghost">
              {isComplete ? (
                <>
                  <RotateCcw size={16} /> Reopen
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} /> Complete
                </>
              )}
            </button>
            <button
              onClick={() => setEditing(true)}
              className="btn-ghost px-3"
              aria-label="Edit project"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="btn-danger px-3"
              aria-label="Delete project"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Progress strip */}
        <div className="mt-4 flex items-center gap-6">
          <div className="flex-1">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-400">
              <span className="uppercase tracking-wide">
                {isComplete ? "Completed" : "Progress"}
              </span>
              <span className="tabular-nums text-slate-600">{progress}%</span>
            </div>
            <ProgressBar value={progress} />
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
            {PHASES.map((p) => (
              <span key={p.value} className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    p.value === "before"
                      ? "bg-slate-400"
                      : p.value === "progress"
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                  }`}
                />
                {counts[p.value]} {p.short}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Body: photos + tasks */}
      <div className="flex flex-1 gap-6 overflow-hidden px-8 py-6">
        {/* Photos */}
        <section className="flex min-w-0 flex-1 flex-col">
          <div className="mb-3 flex items-center gap-2">
            <FilterChip
              active={filter === "all"}
              onClick={() => setFilter("all")}
              label="All"
              count={projectPhotos.length}
            />
            {PHASES.map((p) => (
              <FilterChip
                key={p.value}
                active={filter === p.value}
                onClick={() => setFilter(p.value)}
                label={p.label}
                count={counts[p.value]}
              />
            ))}
          </div>

          <div className="no-scrollbar flex-1 overflow-y-auto pr-1">
            {projectPhotos.length === 0 ? (
              <div className="rounded-2xl bg-white shadow-card">
                <EmptyState
                  icon={Camera}
                  title="No photos yet"
                  description="Add the first shot to start this project's progress timeline."
                  action={
                    <button
                      onClick={() => openCapture(id)}
                      className="btn-primary"
                    >
                      <Camera size={18} /> Add photos
                    </button>
                  }
                />
              </div>
            ) : visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">
                No {filter} photos yet.
              </p>
            ) : (
              <div className="space-y-6">
                {groups.map((group) => (
                  <div key={group.key}>
                    <h3 className="mb-2 text-sm font-bold text-slate-700">
                      {dayHeading(group.ts)}
                      <span className="ml-2 text-xs font-medium text-slate-400">
                        {group.photos.length}
                      </span>
                    </h3>
                    <div className="grid grid-cols-3 gap-2 lg:grid-cols-4 xl:grid-cols-5">
                      {group.photos.map((photo) => (
                        <button
                          key={photo.id}
                          onClick={() => setLightboxId(photo.id)}
                          className="relative aspect-square overflow-hidden rounded-lg transition hover:opacity-90"
                        >
                          <PhotoThumb
                            photo={photo}
                            rounded="rounded-lg"
                            className="h-full w-full"
                          />
                          <span
                            className={`absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-white/80 ${
                              photo.phase === "before"
                                ? "bg-slate-400"
                                : photo.phase === "progress"
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Tasks */}
        <aside className="flex w-[380px] shrink-0 flex-col rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
          <TasksPanel projectId={id} onOpenPhoto={(pid) => setLightboxId(pid)} />
        </aside>
      </div>

      <PhotoLightbox
        projectId={id}
        photoId={lightboxId}
        onNavigate={setLightboxId}
        onClose={() => setLightboxId(null)}
      />

      <EditProjectSheet
        open={editing}
        projectId={id}
        onClose={() => setEditing(false)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this project?"
        message={
          <>
            This permanently removes <strong>{project.name}</strong>, its photos,
            and its tasks. This can't be undone.
          </>
        }
        confirmLabel="Delete"
        destructive
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
        active ? "bg-slate-900 text-white" : "bg-white text-slate-500 shadow-card"
      }`}
    >
      {label}
      <span className={active ? "ml-1.5 text-white/60" : "ml-1.5 text-slate-300"}>
        {count}
      </span>
    </button>
  );
}

function EditProjectSheet({
  open,
  projectId,
  onClose,
}: {
  open: boolean;
  projectId: string;
  onClose: () => void;
}) {
  const project = useStore((s) => s.projects.find((p) => p.id === projectId));
  const updateProject = useStore((s) => s.updateProject);
  const toast = useUI((s) => s.toast);
  const [name, setName] = useState(project?.name ?? "");
  const [address, setAddress] = useState(project?.address ?? "");

  // Re-seed fields whenever the sheet opens.
  useEffect(() => {
    if (open && project) {
      setName(project.name);
      setAddress(project.address ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!project) return null;

  async function save() {
    await updateProject(projectId, {
      name: name.trim() || project!.name,
      address: address.trim() || undefined,
    });
    onClose();
    toast("Project updated", "success");
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Edit project"
      footer={
        <button onClick={save} className="btn-primary w-full py-3">
          Save changes
        </button>
      }
    >
      <div className="space-y-4 pb-2">
        <div>
          <label className="label">Project name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label className="label">Address</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="input"
            placeholder="Street, city"
          />
        </div>
      </div>
    </Sheet>
  );
}
