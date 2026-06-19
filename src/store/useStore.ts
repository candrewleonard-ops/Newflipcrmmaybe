import { create } from "zustand";
import type { Phase, Photo, Project, ProjectStatus, Task } from "@/types";
import * as db from "@/db/database";
import { processImage } from "@/lib/image";
import { uid } from "@/lib/id";
import { revokePhotoUrls } from "@/lib/blobCache";

export type CompleteResult = "completed" | "reopened" | "needs-photo";

interface NewProjectInput {
  name: string;
  address?: string;
  lat?: number;
  lng?: number;
}

interface NewPhotoInput {
  projectId: string;
  source: Blob;
  phase?: Phase;
  caption?: string;
  tags?: string[];
  lat?: number;
  lng?: number;
  takenAt?: number;
}

interface NewTaskInput {
  projectId: string;
  title: string;
  description?: string;
  requirePhoto?: boolean;
}

interface StoreState {
  projects: Project[];
  photos: Photo[];
  tasks: Task[];
  loaded: boolean;

  load: () => Promise<void>;

  createProject: (input: NewProjectInput) => Promise<Project>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  removeProject: (id: string) => Promise<void>;

  addPhoto: (input: NewPhotoInput) => Promise<Photo>;
  updatePhoto: (id: string, patch: Partial<Photo>) => Promise<void>;
  removePhoto: (id: string) => Promise<void>;

  addTask: (input: NewTaskInput) => Promise<Task>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  /** Toggle completion, enforcing the photo requirement. */
  requestCompleteTask: (id: string) => Promise<CompleteResult>;
  /** Attach a freshly captured photo as proof and mark the task complete. */
  completeTaskWithPhoto: (id: string, source: Blob) => Promise<void>;

  clearData: () => Promise<void>;
}

export const useStore = create<StoreState>((set, get) => ({
  projects: [],
  photos: [],
  tasks: [],
  loaded: false,

  async load() {
    const [projects, photos, tasks] = await Promise.all([
      db.getAllProjects(),
      db.getAllPhotos(),
      db.getAllTasks(),
    ]);
    set({ projects, photos, tasks, loaded: true });
  },

  async createProject(input) {
    const now = Date.now();
    const project: Project = {
      id: uid("prj"),
      name: input.name.trim() || "Untitled project",
      address: input.address?.trim() || undefined,
      lat: input.lat,
      lng: input.lng,
      status: "active",
      createdAt: now,
      updatedAt: now,
    };
    await db.putProject(project);
    set((s) => ({ projects: [project, ...s.projects] }));
    return project;
  },

  async updateProject(id, patch) {
    const existing = get().projects.find((p) => p.id === id);
    if (!existing) return;
    const updated: Project = { ...existing, ...patch, updatedAt: Date.now() };
    await db.putProject(updated);
    set((s) => ({
      projects: s.projects
        .map((p) => (p.id === id ? updated : p))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    }));
  },

  async removeProject(id) {
    const photoIds = get()
      .photos.filter((p) => p.projectId === id)
      .map((p) => p.id);
    await db.deleteProject(id);
    photoIds.forEach(revokePhotoUrls);
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      photos: s.photos.filter((p) => p.projectId !== id),
      tasks: s.tasks.filter((t) => t.projectId !== id),
    }));
  },

  async addPhoto(input) {
    const processed = await processImage(input.source);
    const now = Date.now();
    const photo: Photo = {
      id: uid("pho"),
      projectId: input.projectId,
      caption: input.caption?.trim() ?? "",
      tags: input.tags ?? [],
      phase: input.phase ?? "progress",
      takenAt: input.takenAt ?? now,
      createdAt: now,
      lat: input.lat,
      lng: input.lng,
      width: processed.width,
      height: processed.height,
      bytes: processed.bytes,
    };
    await db.addPhotoWithBlob(photo, {
      id: photo.id,
      full: processed.full,
      thumb: processed.thumb,
    });

    // Pull the (possibly cover/timestamp-updated) project back from the DB.
    const refreshedProject = await db.getProject(input.projectId);
    set((s) => ({
      photos: [photo, ...s.photos].sort((a, b) => b.takenAt - a.takenAt),
      projects: refreshedProject
        ? s.projects
            .map((p) => (p.id === refreshedProject.id ? refreshedProject : p))
            .sort((a, b) => b.updatedAt - a.updatedAt)
        : s.projects,
    }));
    return photo;
  },

  async updatePhoto(id, patch) {
    const existing = get().photos.find((p) => p.id === id);
    if (!existing) return;
    const updated: Photo = { ...existing, ...patch };
    await db.putPhoto(updated);
    set((s) => ({
      photos: s.photos.map((p) => (p.id === id ? updated : p)),
    }));
  },

  async removePhoto(id) {
    await db.deletePhoto(id);
    revokePhotoUrls(id);
    const refreshedProjects = await db.getAllProjects();
    // Detach the deleted photo from any task that used it as proof.
    const affected = get().tasks.filter((t) => t.proofPhotoIds.includes(id));
    await Promise.all(
      affected.map((t) =>
        db.putTask({
          ...t,
          proofPhotoIds: t.proofPhotoIds.filter((p) => p !== id),
        }),
      ),
    );
    set((s) => ({
      photos: s.photos.filter((p) => p.id !== id),
      projects: refreshedProjects.length ? refreshedProjects : s.projects,
      tasks: s.tasks.map((t) =>
        t.proofPhotoIds.includes(id)
          ? { ...t, proofPhotoIds: t.proofPhotoIds.filter((p) => p !== id) }
          : t,
      ),
    }));
  },

  async addTask(input) {
    const task: Task = {
      id: uid("tsk"),
      projectId: input.projectId,
      title: input.title.trim() || "Untitled task",
      description: input.description?.trim() || undefined,
      requirePhoto: input.requirePhoto ?? true,
      status: "open",
      proofPhotoIds: [],
      createdAt: Date.now(),
    };
    await db.putTask(task);
    set((s) => ({ tasks: [...s.tasks, task] }));
    return task;
  },

  async updateTask(id, patch) {
    const existing = get().tasks.find((t) => t.id === id);
    if (!existing) return;
    const updated: Task = { ...existing, ...patch };
    await db.putTask(updated);
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? updated : t)) }));
  },

  async removeTask(id) {
    await db.deleteTask(id);
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
  },

  async requestCompleteTask(id) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return "reopened";
    if (task.status === "complete") {
      await get().updateTask(id, { status: "open", completedAt: undefined });
      return "reopened";
    }
    // The core rule: no photo, no completion.
    if (task.requirePhoto && task.proofPhotoIds.length === 0) {
      return "needs-photo";
    }
    await get().updateTask(id, { status: "complete", completedAt: Date.now() });
    return "completed";
  },

  async completeTaskWithPhoto(id, source) {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    const photo = await get().addPhoto({
      projectId: task.projectId,
      source,
      phase: "complete",
      caption: task.title,
    });
    await get().updateTask(id, {
      status: "complete",
      completedAt: Date.now(),
      proofPhotoIds: [...task.proofPhotoIds, photo.id],
    });
  },

  async clearData() {
    get().photos.forEach((p) => revokePhotoUrls(p.id));
    await db.clearAllData();
    set({ projects: [], photos: [], tasks: [] });
  },
}));

/* --------------------------- Derived helpers --------------------------- */

export function photosForProject(photos: Photo[], projectId: string): Photo[] {
  return photos.filter((p) => p.projectId === projectId);
}

export function tasksForProject(tasks: Task[], projectId: string): Task[] {
  return tasks
    .filter((t) => t.projectId === projectId)
    .sort((a, b) => {
      // Open tasks first, then by creation order.
      if (a.status !== b.status) return a.status === "open" ? -1 : 1;
      return a.createdAt - b.createdAt;
    });
}

export function taskProgress(tasks: Task[]): {
  done: number;
  total: number;
  pct: number;
} {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "complete").length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return { done, total, pct };
}

export function phaseBreakdown(photos: Photo[]): Record<Phase, number> {
  return photos.reduce(
    (acc, p) => {
      acc[p.phase] += 1;
      return acc;
    },
    { before: 0, progress: 0, complete: 0 } as Record<Phase, number>,
  );
}

/**
 * A lightweight 0–100 progress signal for a project. A finished project reads
 * 100%. Otherwise we infer momentum from the phase mix so the dashboard can
 * show motion without the user maintaining a manual percentage.
 */
export function projectProgress(
  status: ProjectStatus,
  photos: Photo[],
): number {
  if (status === "complete") return 100;
  if (photos.length === 0) return 0;
  const counts = phaseBreakdown(photos);
  const weighted =
    counts.before * 0.15 + counts.progress * 0.55 + counts.complete * 1;
  const pct = Math.round((weighted / photos.length) * 100);
  return Math.min(99, Math.max(5, pct));
}
