/**
 * Backup & restore.
 *
 * Because everything lives on-device, a single JSON export is the user's
 * insurance policy. Blobs are inlined as data URLs so a backup is one
 * self-contained, re-importable file.
 */
import * as db from "@/db/database";
import { dataUrlToBlob } from "@/lib/image";
import type { Photo, Project, Task } from "@/types";

interface BackupFile {
  app: "siteshot";
  version: 1;
  exportedAt: number;
  projects: Project[];
  photos: Photo[];
  tasks: Task[];
  blobs: { id: string; full: string; thumb: string }[];
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function exportBackup(): Promise<void> {
  const [projects, photos, tasks, blobs] = await Promise.all([
    db.getAllProjects(),
    db.getAllPhotos(),
    db.getAllTasks(),
    db.getAllBlobs(),
  ]);

  const encodedBlobs = await Promise.all(
    blobs.map(async (b) => ({
      id: b.id,
      full: await blobToDataUrl(b.full),
      thumb: await blobToDataUrl(b.thumb),
    })),
  );

  const backup: BackupFile = {
    app: "siteshot",
    version: 1,
    exportedAt: Date.now(),
    projects,
    photos,
    tasks,
    blobs: encodedBlobs,
  };

  const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `siteshot-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackup(
  file: File,
): Promise<{ projects: number; photos: number }> {
  const text = await file.text();
  const data = JSON.parse(text) as BackupFile;
  if (data.app !== "siteshot" || !Array.isArray(data.projects)) {
    throw new Error("Not a valid SiteShot backup file");
  }

  await Promise.all(data.projects.map((p) => db.putProject(p)));

  for (const encoded of data.blobs) {
    const [full, thumb] = await Promise.all([
      dataUrlToBlob(encoded.full),
      dataUrlToBlob(encoded.thumb),
    ]);
    await db.putBlob({ id: encoded.id, full, thumb });
  }

  await Promise.all(data.photos.map((p) => db.putPhoto(p)));
  if (Array.isArray(data.tasks)) {
    await Promise.all(data.tasks.map((t) => db.putTask(t)));
  }

  return { projects: data.projects.length, photos: data.photos.length };
}
