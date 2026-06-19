import { create } from "zustand";
import type { Phase, Photo, Project, ProjectStatus } from "@/types";
import * as db from "@/db/database";
import { processImage } from "@/lib/image";
import { uid } from "@/lib/id";
import { revokePhotoUrls } from "@/lib/blobCache";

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

interface StoreState {
  projects: Project[];
  photos: Photo[];
  loaded: boolean;

  load: () => Promise<void>;

  createProject: (input: NewProjectInput) => Promise<Project>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  removeProject: (id: string) => Promise<void>;

  addPhoto: (input: NewPhotoInput) => Promise<Photo>;
  updatePhoto: (id: string, patch: Partial<Photo>) => Promise<void>;
  removePhoto: (id: string) => Promise<void>;

  clearData: () => Promise<void>;
}

export const useStore = create<StoreState>((set, get) => ({
  projects: [],
  photos: [],
  loaded: false,

  async load() {
    const [projects, photos] = await Promise.all([
      db.getAllProjects(),
      db.getAllPhotos(),
    ]);
    set({ projects, photos, loaded: true });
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
    set((s) => ({
      photos: s.photos.filter((p) => p.id !== id),
      projects: refreshedProjects.length ? refreshedProjects : s.projects,
    }));
  },

  async clearData() {
    get().photos.forEach((p) => revokePhotoUrls(p.id));
    await db.clearAllData();
    set({ projects: [], photos: [] });
  },
}));

/* --------------------------- Derived helpers --------------------------- */

export function photosForProject(photos: Photo[], projectId: string): Photo[] {
  return photos.filter((p) => p.projectId === projectId);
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
