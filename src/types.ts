/**
 * Core domain model for SiteShot.
 *
 * The app is built around two ideas that map directly to how field crews work:
 *  - A `Project` is a job site you document over time.
 *  - A `Photo` is a single timestamped record of progress on that site.
 *
 * Every photo carries a `phase` so a project naturally tells a Before →
 * In&nbsp;Progress → Complete story without any manual bookkeeping.
 */

export type Phase = "before" | "progress" | "complete";

export type ProjectStatus = "active" | "complete" | "archived";

export interface Project {
  id: string;
  name: string;
  address?: string;
  /** Optional capture location for the site itself. */
  lat?: number;
  lng?: number;
  status: ProjectStatus;
  /** Photo id used as the cover; falls back to the most recent photo. */
  coverPhotoId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Photo {
  id: string;
  projectId: string;
  caption: string;
  tags: string[];
  phase: Phase;
  /** When the photo was actually captured (may differ from createdAt on import). */
  takenAt: number;
  createdAt: number;
  lat?: number;
  lng?: number;
  width: number;
  height: number;
  /** Byte size of the stored full-resolution blob, for storage reporting. */
  bytes: number;
}

/** Binary payloads live in a separate store so metadata queries stay cheap. */
export interface PhotoBlob {
  id: string; // matches Photo.id
  full: Blob;
  thumb: Blob;
}

export type TaskStatus = "open" | "complete";

/**
 * A unit of work on a job site — a punch-list item.
 *
 * When `requirePhoto` is set, the task cannot be marked complete until at least
 * one photo is attached as proof, turning "done" into "documented as done".
 */
export interface Task {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  /** If true, completing the task demands photographic proof. */
  requirePhoto: boolean;
  status: TaskStatus;
  /** Photos captured/attached as evidence of completion. */
  proofPhotoIds: string[];
  createdAt: number;
  completedAt?: number;
}

export const PHASES: { value: Phase; label: string; short: string }[] = [
  { value: "before", label: "Before", short: "Before" },
  { value: "progress", label: "In Progress", short: "Progress" },
  { value: "complete", label: "Complete", short: "Done" },
];

export const PHASE_META: Record<
  Phase,
  { label: string; dot: string; chip: string; ring: string }
> = {
  before: {
    label: "Before",
    dot: "bg-slate-400",
    chip: "bg-slate-100 text-slate-600",
    ring: "ring-slate-200",
  },
  progress: {
    label: "In Progress",
    dot: "bg-amber-500",
    chip: "bg-amber-100 text-amber-700",
    ring: "ring-amber-200",
  },
  complete: {
    label: "Complete",
    dot: "bg-emerald-500",
    chip: "bg-emerald-100 text-emerald-700",
    ring: "ring-emerald-200",
  },
};
