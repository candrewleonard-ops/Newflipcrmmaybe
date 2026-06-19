import { dayKey } from "@/lib/format";
import type { Photo } from "@/types";

export interface DayGroup {
  key: string;
  ts: number;
  photos: Photo[];
}

/** Bucket photos into day groups, newest day first. */
export function groupPhotosByDay(photos: Photo[]): DayGroup[] {
  const map = new Map<string, DayGroup>();
  for (const photo of photos) {
    const key = dayKey(photo.takenAt);
    const existing = map.get(key);
    if (existing) existing.photos.push(photo);
    else map.set(key, { key, ts: photo.takenAt, photos: [photo] });
  }
  return Array.from(map.values()).sort((a, b) => b.ts - a.ts);
}
