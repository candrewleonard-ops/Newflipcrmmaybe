import { describe, expect, it } from "vitest";
import { phaseBreakdown, projectProgress } from "@/store/useStore";
import { formatBytes } from "@/lib/format";
import { formatCoords } from "@/lib/geo";
import type { Phase, Photo } from "@/types";

function photo(phase: Phase): Photo {
  return {
    id: Math.random().toString(36),
    projectId: "p",
    caption: "",
    tags: [],
    phase,
    takenAt: Date.now(),
    createdAt: Date.now(),
    width: 100,
    height: 100,
    bytes: 1000,
  };
}

describe("projectProgress", () => {
  it("is 100% for a completed project", () => {
    expect(projectProgress("complete", [])).toBe(100);
    expect(projectProgress("complete", [photo("before")])).toBe(100);
  });

  it("is 0% with no photos", () => {
    expect(projectProgress("active", [])).toBe(0);
  });

  it("rises as phases advance", () => {
    const early = projectProgress("active", [photo("before"), photo("before")]);
    const mid = projectProgress("active", [photo("progress"), photo("progress")]);
    const late = projectProgress("active", [photo("complete"), photo("progress")]);
    expect(early).toBeLessThan(mid);
    expect(mid).toBeLessThan(late);
    expect(late).toBeLessThanOrEqual(99); // active never reads as fully done
  });
});

describe("phaseBreakdown", () => {
  it("counts each phase", () => {
    const counts = phaseBreakdown([
      photo("before"),
      photo("progress"),
      photo("progress"),
      photo("complete"),
    ]);
    expect(counts).toEqual({ before: 1, progress: 2, complete: 1 });
  });
});

describe("formatBytes", () => {
  it("formats human-readable sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});

describe("formatCoords", () => {
  it("returns null without coordinates", () => {
    expect(formatCoords(undefined, undefined)).toBeNull();
  });
  it("formats hemispheres", () => {
    expect(formatCoords(40.1234, -74.5)).toBe("40.1234°N, 74.5000°W");
  });
});
