import { useEffect, useState } from "react";
import { getBlob } from "@/db/database";

/**
 * Object-URL cache for stored photo blobs.
 *
 * IndexedDB hands back `Blob`s; the DOM needs object URLs. Creating one per
 * render would leak memory fast, so we memoise a single URL per photo+variant
 * for the life of the session and only revoke when a photo is deleted.
 */

type Variant = "thumb" | "full";

const urlCache = new Map<string, string>();
const inflight = new Map<string, Promise<string | null>>();

function cacheKey(id: string, variant: Variant) {
  return `${id}:${variant}`;
}

export async function loadPhotoUrl(
  id: string,
  variant: Variant,
): Promise<string | null> {
  const key = cacheKey(id, variant);
  const cached = urlCache.get(key);
  if (cached) return cached;

  const existing = inflight.get(key);
  if (existing) return existing;

  const promise = (async () => {
    const record = await getBlob(id);
    if (!record) return null;
    const blob = variant === "full" ? record.full : record.thumb;
    const url = URL.createObjectURL(blob);
    urlCache.set(key, url);
    inflight.delete(key);
    return url;
  })();

  inflight.set(key, promise);
  return promise;
}

export function revokePhotoUrls(id: string) {
  (["thumb", "full"] as Variant[]).forEach((variant) => {
    const key = cacheKey(id, variant);
    const url = urlCache.get(key);
    if (url) {
      URL.revokeObjectURL(url);
      urlCache.delete(key);
    }
  });
}

/** React hook: resolve a stored photo to a displayable object URL. */
export function usePhotoUrl(
  id: string | undefined,
  variant: Variant = "thumb",
): string | null {
  const [url, setUrl] = useState<string | null>(() =>
    id ? urlCache.get(cacheKey(id, variant)) ?? null : null,
  );

  useEffect(() => {
    if (!id) {
      setUrl(null);
      return;
    }
    const immediate = urlCache.get(cacheKey(id, variant));
    if (immediate) {
      setUrl(immediate);
      return;
    }
    let active = true;
    setUrl(null);
    loadPhotoUrl(id, variant).then((resolved) => {
      if (active) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [id, variant]);

  return url;
}
