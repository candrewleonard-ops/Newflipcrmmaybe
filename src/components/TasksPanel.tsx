import { useMemo, useState } from "react";
import {
  Camera,
  Check,
  CheckCircle2,
  Circle,
  ListChecks,
  Plus,
  Trash2,
} from "lucide-react";
import { useStore, tasksForProject, taskProgress } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { ProgressBar } from "./ProgressBar";
import { PhotoThumb } from "./PhotoThumb";
import { TaskProofModal } from "./TaskProofModal";
import type { Photo, Task } from "@/types";

export function TasksPanel({
  projectId,
  onOpenPhoto,
}: {
  projectId: string;
  onOpenPhoto: (photoId: string) => void;
}) {
  const allTasks = useStore((s) => s.tasks);
  const photos = useStore((s) => s.photos);
  const addTask = useStore((s) => s.addTask);
  const removeTask = useStore((s) => s.removeTask);
  const requestCompleteTask = useStore((s) => s.requestCompleteTask);
  const toast = useUI((s) => s.toast);

  const [title, setTitle] = useState("");
  const [requirePhoto, setRequirePhoto] = useState(true);
  const [proofTask, setProofTask] = useState<Task | null>(null);

  const tasks = useMemo(
    () => tasksForProject(allTasks, projectId),
    [allTasks, projectId],
  );
  const progress = taskProgress(tasks);

  const photoById = useMemo(() => {
    const map = new Map<string, Photo>();
    for (const p of photos) map.set(p.id, p);
    return map;
  }, [photos]);

  async function add() {
    if (!title.trim()) return;
    await addTask({ projectId, title, requirePhoto });
    setTitle("");
  }

  async function complete(task: Task) {
    const result = await requestCompleteTask(task.id);
    if (result === "needs-photo") {
      setProofTask(task);
    } else if (result === "completed") {
      toast("Task complete", "success");
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <ListChecks size={18} className="text-brand-600" /> Punch list
        </h2>
        {progress.total > 0 && (
          <span className="text-sm font-semibold tabular-nums text-slate-500">
            {progress.done}/{progress.total}
          </span>
        )}
      </div>

      {progress.total > 0 && (
        <ProgressBar value={progress.pct} className="mb-4" />
      )}

      {/* Add task */}
      <div className="card mb-4 p-3">
        <div className="flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Add a task…"
            className="input py-2.5"
          />
          <button
            onClick={add}
            disabled={!title.trim()}
            className="btn-primary shrink-0 px-3"
            aria-label="Add task"
          >
            <Plus size={18} />
          </button>
        </div>
        <button
          onClick={() => setRequirePhoto((v) => !v)}
          className={`mt-2.5 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            requirePhoto
              ? "text-brand-700"
              : "text-slate-400"
          }`}
        >
          <span
            className={`grid h-5 w-5 place-items-center rounded-md ${
              requirePhoto ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-400"
            }`}
          >
            {requirePhoto && <Check size={13} />}
          </span>
          <Camera size={14} />
          Require photo to complete
        </button>
      </div>

      {/* List */}
      <div className="flex-1 space-y-2 overflow-y-auto">
        {tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
            No tasks yet. Add the first punch-list item above.
          </div>
        ) : (
          tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              proofPhotos={task.proofPhotoIds
                .map((id) => photoById.get(id))
                .filter((p): p is Photo => !!p)}
              onComplete={() => complete(task)}
              onDelete={() => removeTask(task.id)}
              onAddProof={() => setProofTask(task)}
              onOpenPhoto={onOpenPhoto}
            />
          ))
        )}
      </div>

      <TaskProofModal task={proofTask} onClose={() => setProofTask(null)} />
    </div>
  );
}

function TaskRow({
  task,
  proofPhotos,
  onComplete,
  onDelete,
  onAddProof,
  onOpenPhoto,
}: {
  task: Task;
  proofPhotos: Photo[];
  onComplete: () => void;
  onDelete: () => void;
  onAddProof: () => void;
  onOpenPhoto: (photoId: string) => void;
}) {
  const done = task.status === "complete";
  return (
    <div
      className={`group card p-3 transition ${done ? "opacity-70" : ""}`}
    >
      <div className="flex items-start gap-2.5">
        <button
          onClick={onComplete}
          className="mt-0.5 shrink-0"
          aria-label={done ? "Reopen task" : "Complete task"}
        >
          {done ? (
            <CheckCircle2 size={22} className="text-emerald-500" />
          ) : (
            <Circle size={22} className="text-slate-300 hover:text-brand-500" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={`text-sm font-semibold ${
              done ? "text-slate-400 line-through" : "text-slate-800"
            }`}
          >
            {task.title}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {task.requirePhoto && (
              <span
                className={`chip ${
                  proofPhotos.length > 0
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                <Camera size={12} />
                {proofPhotos.length > 0 ? "Verified" : "Photo required"}
              </span>
            )}
          </div>

          {/* Proof thumbnails */}
          {proofPhotos.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {proofPhotos.map((photo) => (
                <button
                  key={photo.id}
                  onClick={() => onOpenPhoto(photo.id)}
                  className="overflow-hidden rounded-md ring-1 ring-slate-200 transition hover:ring-brand-400"
                >
                  <PhotoThumb
                    photo={photo}
                    className="h-12 w-12"
                    rounded="rounded-md"
                  />
                </button>
              ))}
              {!done && (
                <button
                  onClick={onAddProof}
                  className="grid h-12 w-12 place-items-center rounded-md border border-dashed border-slate-300 text-slate-400 transition hover:border-brand-400 hover:text-brand-500"
                  aria-label="Add another photo"
                >
                  <Plus size={16} />
                </button>
              )}
            </div>
          )}
        </div>

        <button
          onClick={onDelete}
          className="shrink-0 text-slate-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
          aria-label="Delete task"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}
