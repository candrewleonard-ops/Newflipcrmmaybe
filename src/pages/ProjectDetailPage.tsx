import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ImageIcon,
  ListChecks,
  MapPin,
  MoreVertical,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  useStore,
  projectProgress,
  phaseBreakdown,
  tasksForProject,
  taskProgress,
} from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { PhotoThumb } from "@/components/PhotoThumb";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState } from "@/components/EmptyState";
import { Sheet } from "@/components/Sheet";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { dayHeading } from "@/lib/format";
import { groupPhotosByDay } from "@/lib/group";
import { formatCoords, mapsUrl } from "@/lib/geo";
import { PHASES, type Phase } from "@/types";

type Filter = "all" | Phase;

export function ProjectDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const project = useStore((s) => s.projects.find((p) => p.id === id));
  const photos = useStore((s) => s.photos);
  const tasks = useStore((s) => s.tasks);
  const openCapture = useUI((s) => s.openCapture);

  const [filter, setFilter] = useState<Filter>("all");
  const [menuOpen, setMenuOpen] = useState(false);

  const projectPhotos = useMemo(
    () => photos.filter((p) => p.projectId === id),
    [photos, id],
  );

  const tp = useMemo(
    () => taskProgress(tasksForProject(tasks, id)),
    [tasks, id],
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
      <div className="flex flex-1 flex-col">
        <SimpleHeader title="Project" />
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

  return (
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center gap-2 bg-slate-50/90 px-2 pb-2 pt-[calc(0.5rem+var(--safe-top))] backdrop-blur">
        <button
          onClick={() => navigate(-1)}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-200"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="line-clamp-1 flex-1 text-lg font-bold text-slate-900">
          {project.name}
        </h1>
        <button
          onClick={() => setMenuOpen(true)}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-200"
          aria-label="Project options"
        >
          <MoreVertical size={20} />
        </button>
      </header>

      <div className="flex-1 px-4 pb-28">
        {/* Summary */}
        <section className="card mb-4 space-y-3 p-4">
          {coords ? (
            <a
              href={mapsUrl(project.lat!, project.lng!)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 text-sm text-brand-600"
            >
              <MapPin size={15} />
              {project.address || coords}
            </a>
          ) : project.address ? (
            <p className="flex items-center gap-1.5 text-sm text-slate-500">
              <MapPin size={15} /> {project.address}
            </p>
          ) : null}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {project.status === "complete" ? "Completed" : "Progress"}
              </span>
              <span className="text-sm font-bold tabular-nums text-slate-700">
                {progress}%
              </span>
            </div>
            <ProgressBar value={progress} />
          </div>

          <div className="flex items-center gap-3 pt-1 text-xs font-medium text-slate-500">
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

          {tp.total > 0 && (
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <ListChecks size={14} className="text-brand-600" /> Punch list
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-500">
                  {tp.done}/{tp.total} done
                </span>
              </div>
              <ProgressBar value={tp.pct} />
              <p className="mt-2 text-[11px] text-slate-400">
                Add &amp; verify tasks in desktop mode.
              </p>
            </div>
          )}

          {projectPhotos.length >= 2 && (
            <Link
              to={`/project/${project.id}/compare`}
              className="btn-ghost w-full"
            >
              <ArrowLeftRight size={17} /> Compare before &amp; after
            </Link>
          )}
        </section>

        {/* Filter */}
        {projectPhotos.length > 0 && (
          <div className="no-scrollbar -mx-1 mb-3 flex gap-2 overflow-x-auto px-1">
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
        )}

        {/* Timeline */}
        {projectPhotos.length === 0 ? (
          <EmptyState
            icon={Camera}
            title="No photos yet"
            description="Tap the camera to capture the first shot and start this project's progress timeline."
            action={
              <button onClick={() => openCapture(project.id)} className="btn-primary">
                <Camera size={18} /> Capture photo
              </button>
            }
          />
        ) : visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No {filter} photos yet.
          </p>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <div key={group.key}>
                <h3 className="mb-2 text-sm font-bold text-slate-700">
                  {dayHeading(group.ts)}
                  <span className="ml-2 text-xs font-medium text-slate-400">
                    {group.photos.length}
                  </span>
                </h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {group.photos.map((photo) => (
                    <Link
                      key={photo.id}
                      to={`/project/${project.id}/photo/${photo.id}`}
                      className="relative aspect-square overflow-hidden rounded-lg active:scale-[0.98]"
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
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Capture FAB */}
      <button
        onClick={() => openCapture(project.id)}
        className="absolute bottom-6 right-5 z-20 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-float active:scale-95"
        aria-label="Capture photo"
      >
        <Camera size={24} />
      </button>

      <ProjectMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        projectId={project.id}
      />
    </div>
  );
}

function SimpleHeader({ title }: { title: string }) {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-10 flex items-center gap-2 bg-slate-50/90 px-2 pb-2 pt-[calc(0.5rem+var(--safe-top))] backdrop-blur">
      <button
        onClick={() => navigate("/")}
        className="grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-200"
        aria-label="Back"
      >
        <ChevronLeft size={22} />
      </button>
      <h1 className="text-lg font-bold text-slate-900">{title}</h1>
    </header>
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
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
        active
          ? "bg-slate-900 text-white"
          : "bg-white text-slate-500 shadow-card"
      }`}
    >
      {label}
      <span className={active ? "ml-1.5 text-white/60" : "ml-1.5 text-slate-300"}>
        {count}
      </span>
    </button>
  );
}

/* ----------------------- Project actions menu ----------------------- */

function ProjectMenu({
  open,
  onClose,
  projectId,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
}) {
  const navigate = useNavigate();
  const project = useStore((s) => s.projects.find((p) => p.id === projectId));
  const updateProject = useStore((s) => s.updateProject);
  const removeProject = useStore((s) => s.removeProject);
  const toast = useUI((s) => s.toast);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project?.name ?? "");
  const [address, setAddress] = useState(project?.address ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!project) return null;

  const isComplete = project.status === "complete";

  async function toggleComplete() {
    await updateProject(projectId, {
      status: isComplete ? "active" : "complete",
    });
    toast(isComplete ? "Project reopened" : "Project marked complete", "success");
    onClose();
  }

  async function saveEdits() {
    await updateProject(projectId, {
      name: name.trim() || project!.name,
      address: address.trim() || undefined,
    });
    setEditing(false);
    onClose();
    toast("Project updated", "success");
  }

  async function doDelete() {
    setDeleting(true);
    await removeProject(projectId);
    navigate("/");
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={() => {
          setEditing(false);
          onClose();
        }}
        title={editing ? "Edit project" : project.name}
      >
        {editing ? (
          <div className="space-y-4 pb-4">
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
            <div className="flex gap-3">
              <button
                onClick={() => setEditing(false)}
                className="btn-ghost flex-1"
              >
                Cancel
              </button>
              <button onClick={saveEdits} className="btn-primary flex-1">
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1 pb-4">
            <MenuRow
              icon={Pencil}
              label="Edit details"
              onClick={() => {
                setName(project.name);
                setAddress(project.address ?? "");
                setEditing(true);
              }}
            />
            <MenuRow
              icon={isComplete ? RotateCcw : CheckCircle2}
              label={isComplete ? "Reopen project" : "Mark as complete"}
              onClick={toggleComplete}
            />
            <MenuRow
              icon={Trash2}
              label="Delete project"
              destructive
              onClick={() => setConfirmDelete(true)}
            />
          </div>
        )}
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this project?"
        message={
          <>
            This permanently removes <strong>{project.name}</strong> and all of
            its photos. This can't be undone.
          </>
        }
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        destructive
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}

function MenuRow({
  icon: Icon,
  label,
  onClick,
  destructive = false,
}: {
  icon: typeof Pencil;
  label: string;
  onClick: () => void;
  destructive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-left text-sm font-semibold transition hover:bg-slate-50 ${
        destructive ? "text-red-600" : "text-slate-700"
      }`}
    >
      <Icon size={19} />
      {label}
    </button>
  );
}

