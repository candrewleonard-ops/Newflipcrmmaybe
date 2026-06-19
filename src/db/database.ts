import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Photo, PhotoBlob, Project, Task } from "@/types";

interface SiteShotDB extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: { updatedAt: number };
  };
  photos: {
    key: string;
    value: Photo;
    indexes: { projectId: string; takenAt: number };
  };
  blobs: {
    key: string;
    value: PhotoBlob;
  };
  tasks: {
    key: string;
    value: Task;
    indexes: { projectId: string };
  };
}

const DB_NAME = "siteshot";
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<SiteShotDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<SiteShotDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const projects = db.createObjectStore("projects", { keyPath: "id" });
          projects.createIndex("updatedAt", "updatedAt");

          const photos = db.createObjectStore("photos", { keyPath: "id" });
          photos.createIndex("projectId", "projectId");
          photos.createIndex("takenAt", "takenAt");

          db.createObjectStore("blobs", { keyPath: "id" });
        }
        if (oldVersion < 2) {
          const tasks = db.createObjectStore("tasks", { keyPath: "id" });
          tasks.createIndex("projectId", "projectId");
        }
      },
    });
  }
  return dbPromise;
}

/* ----------------------------- Projects ----------------------------- */

export async function getAllProjects(): Promise<Project[]> {
  const db = await getDB();
  const all = await db.getAll("projects");
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<Project | undefined> {
  const db = await getDB();
  return db.get("projects", id);
}

export async function putProject(project: Project): Promise<void> {
  const db = await getDB();
  await db.put("projects", project);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    ["projects", "photos", "blobs", "tasks"],
    "readwrite",
  );
  const photoIds = await tx
    .objectStore("photos")
    .index("projectId")
    .getAllKeys(id);
  const taskIds = await tx
    .objectStore("tasks")
    .index("projectId")
    .getAllKeys(id);
  await Promise.all([
    tx.objectStore("projects").delete(id),
    ...photoIds.map((pid) => tx.objectStore("photos").delete(pid)),
    ...photoIds.map((pid) => tx.objectStore("blobs").delete(pid as string)),
    ...taskIds.map((tid) => tx.objectStore("tasks").delete(tid)),
  ]);
  await tx.done;
}

/* ------------------------------ Photos ------------------------------ */

export async function getPhotosForProject(projectId: string): Promise<Photo[]> {
  const db = await getDB();
  const photos = await db.getAllFromIndex("photos", "projectId", projectId);
  return photos.sort((a, b) => b.takenAt - a.takenAt);
}

export async function getAllPhotos(): Promise<Photo[]> {
  const db = await getDB();
  const photos = await db.getAll("photos");
  return photos.sort((a, b) => b.takenAt - a.takenAt);
}

export async function getPhoto(id: string): Promise<Photo | undefined> {
  const db = await getDB();
  return db.get("photos", id);
}

export async function putPhoto(photo: Photo): Promise<void> {
  const db = await getDB();
  await db.put("photos", photo);
}

export async function addPhotoWithBlob(
  photo: Photo,
  blob: PhotoBlob,
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(["photos", "blobs", "projects"], "readwrite");
  await Promise.all([
    tx.objectStore("photos").put(photo),
    tx.objectStore("blobs").put(blob),
  ]);
  // Bump the parent project's activity timestamp + cover.
  const project = await tx.objectStore("projects").get(photo.projectId);
  if (project) {
    project.updatedAt = Date.now();
    if (!project.coverPhotoId) project.coverPhotoId = photo.id;
    await tx.objectStore("projects").put(project);
  }
  await tx.done;
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await getDB();
  const photo = await db.get("photos", id);
  const tx = db.transaction(["photos", "blobs", "projects"], "readwrite");
  await Promise.all([
    tx.objectStore("photos").delete(id),
    tx.objectStore("blobs").delete(id),
  ]);
  // If this was the cover photo, hand the cover to the next most recent shot.
  if (photo) {
    const project = await tx.objectStore("projects").get(photo.projectId);
    if (project && project.coverPhotoId === id) {
      const remaining = await tx
        .objectStore("photos")
        .index("projectId")
        .getAll(photo.projectId);
      remaining.sort((a, b) => b.takenAt - a.takenAt);
      project.coverPhotoId = remaining[0]?.id;
      project.updatedAt = Date.now();
      await tx.objectStore("projects").put(project);
    }
  }
  await tx.done;
}

export async function getBlob(id: string): Promise<PhotoBlob | undefined> {
  const db = await getDB();
  return db.get("blobs", id);
}

export async function getAllBlobs(): Promise<PhotoBlob[]> {
  const db = await getDB();
  return db.getAll("blobs");
}

export async function putBlob(blob: PhotoBlob): Promise<void> {
  const db = await getDB();
  await db.put("blobs", blob);
}

/* ------------------------------ Counts ------------------------------ */

export async function countPhotosByProject(): Promise<Record<string, number>> {
  const db = await getDB();
  const counts: Record<string, number> = {};
  let cursor = await db.transaction("photos").store.index("projectId").openKeyCursor();
  while (cursor) {
    counts[cursor.key] = (counts[cursor.key] ?? 0) + 1;
    cursor = await cursor.continue();
  }
  return counts;
}

/* ------------------------------- Tasks ------------------------------ */

export async function getAllTasks(): Promise<Task[]> {
  const db = await getDB();
  return db.getAll("tasks");
}

export async function getTasksForProject(projectId: string): Promise<Task[]> {
  const db = await getDB();
  return db.getAllFromIndex("tasks", "projectId", projectId);
}

export async function putTask(task: Task): Promise<void> {
  const db = await getDB();
  await db.put("tasks", task);
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("tasks", id);
}

/* --------------------------- Backup / wipe -------------------------- */

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(
    ["projects", "photos", "blobs", "tasks"],
    "readwrite",
  );
  await Promise.all([
    tx.objectStore("projects").clear(),
    tx.objectStore("photos").clear(),
    tx.objectStore("blobs").clear(),
    tx.objectStore("tasks").clear(),
  ]);
  await tx.done;
}
