import { useState } from "react";
import { CameraView } from "./CameraView";
import { Spinner } from "./Spinner";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import type { Task } from "@/types";

/**
 * Capture-or-upload flow that turns a photo into completion proof for a task.
 * Reuses the same camera surface as everywhere else, so the photo also lands
 * in the project timeline.
 */
export function TaskProofModal({
  task,
  onClose,
}: {
  task: Task | null;
  onClose: () => void;
}) {
  const completeTaskWithPhoto = useStore((s) => s.completeTaskWithPhoto);
  const toast = useUI((s) => s.toast);
  const [saving, setSaving] = useState(false);

  if (!task) return null;

  async function onCapture(blob: Blob) {
    setSaving(true);
    try {
      await completeTaskWithPhoto(task!.id, blob);
      toast("Task completed with photo proof", "success");
      onClose();
    } catch (err) {
      console.error(err);
      toast("Couldn't save proof photo", "error");
      setSaving(false);
    }
  }

  if (saving) {
    return (
      <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center gap-3 bg-black/85 text-white">
        <Spinner size={30} className="text-white" />
        <p className="text-sm font-medium">Saving proof…</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80]">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[90] flex justify-center pt-[calc(4.5rem+var(--safe-top))]">
        <span className="rounded-full bg-black/55 px-4 py-1.5 text-sm font-semibold text-white backdrop-blur">
          📸 Proof for: {task.title}
        </span>
      </div>
      <CameraView onCapture={onCapture} onClose={onClose} />
    </div>
  );
}
