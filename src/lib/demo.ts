/**
 * Demo seeder.
 *
 * Generates a sample project with canvas-drawn "progress" photos so a brand
 * new install has something to explore — including the before/after slider —
 * without the user needing to capture anything first.
 */
import { useStore } from "@/store/useStore";
import type { Phase } from "@/types";

const DAY = 24 * 60 * 60 * 1000;

interface Shot {
  daysAgo: number;
  phase: Phase;
  caption: string;
  progress: number; // 0..1 — drives the generated illustration
}

const SHOTS: Shot[] = [
  { daysAgo: 21, phase: "before", caption: "Existing roof — full tear-off needed", progress: 0.1 },
  { daysAgo: 18, phase: "before", caption: "Decking exposed, inspecting for rot", progress: 0.25 },
  { daysAgo: 14, phase: "progress", caption: "Underlayment down, dried in", progress: 0.45 },
  { daysAgo: 9, phase: "progress", caption: "Shingles started on the south face", progress: 0.62 },
  { daysAgo: 4, phase: "progress", caption: "Ridge cap and flashing in", progress: 0.82 },
  { daysAgo: 1, phase: "complete", caption: "Final cleanup — job complete", progress: 1 },
];

export async function seedDemoProject(): Promise<string> {
  const store = useStore.getState();
  const project = await store.createProject({
    name: "142 Oak St. Reroof",
    address: "142 Oak Street, Springfield",
  });

  // Oldest first so the timeline + cover ordering land correctly.
  const photoIdByIndex: Record<number, string> = {};
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    const shot = SHOTS[i];
    const blob = await makeProgressImage(shot.progress, i);
    const photo = await store.addPhoto({
      projectId: project.id,
      source: blob,
      phase: shot.phase,
      caption: shot.caption,
      takenAt: Date.now() - shot.daysAgo * DAY,
    });
    photoIdByIndex[i] = photo.id;
  }

  // A photo-verified punch list: two items already documented, two pending.
  const tearOff = await store.addTask({
    projectId: project.id,
    title: "Tear off existing roof",
    requirePhoto: true,
  });
  await store.updateTask(tearOff.id, {
    status: "complete",
    completedAt: Date.now() - 18 * DAY,
    proofPhotoIds: [photoIdByIndex[1]],
  });

  const dryIn = await store.addTask({
    projectId: project.id,
    title: "Dry-in with underlayment",
    requirePhoto: true,
  });
  await store.updateTask(dryIn.id, {
    status: "complete",
    completedAt: Date.now() - 14 * DAY,
    proofPhotoIds: [photoIdByIndex[2]],
  });

  await store.addTask({
    projectId: project.id,
    title: "Install ridge cap & flashing",
    requirePhoto: true,
  });
  await store.addTask({
    projectId: project.id,
    title: "Final site cleanup & nail sweep",
    requirePhoto: true,
  });

  return project.id;
}

/** Draw a flat-illustration jobsite that "builds up" with progress. */
function makeProgressImage(progress: number, seed: number): Promise<Blob> {
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Sky — warms up as the job nears completion.
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
  const top = progress >= 1 ? "#38bdf8" : "#7dd3fc";
  const bottom = progress >= 1 ? "#e0f2fe" : "#bae6fd";
  sky.addColorStop(0, top);
  sky.addColorStop(1, bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sun
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(W - 220, 240, 90, 0, Math.PI * 2);
  ctx.fill();

  // Ground
  ctx.fillStyle = "#86895f";
  ctx.fillRect(0, H * 0.78, W, H * 0.22);
  ctx.fillStyle = "#9ca36b";
  ctx.fillRect(0, H * 0.78, W, 28);

  const groundY = H * 0.78;
  const houseW = 640;
  const houseX = (W - houseW) / 2;
  const fullWallH = 520;
  const wallH = 130 + fullWallH * Math.min(1, progress * 1.2);
  const wallY = groundY - wallH;

  // Walls
  ctx.fillStyle = progress >= 1 ? "#fef3c7" : "#e7e2d6";
  ctx.fillRect(houseX, wallY, houseW, wallH);
  ctx.strokeStyle = "rgba(0,0,0,0.08)";
  ctx.lineWidth = 4;
  ctx.strokeRect(houseX, wallY, houseW, wallH);

  // Roof (appears past the halfway mark)
  if (progress >= 0.5) {
    ctx.fillStyle = progress >= 1 ? "#334155" : "#64748b";
    ctx.beginPath();
    ctx.moveTo(houseX - 40, wallY);
    ctx.lineTo(houseX + houseW / 2, wallY - 180);
    ctx.lineTo(houseX + houseW + 40, wallY);
    ctx.closePath();
    ctx.fill();
  }

  // Door
  if (progress >= 0.35) {
    ctx.fillStyle = "#92611f";
    ctx.fillRect(houseX + houseW / 2 - 60, groundY - 200, 120, 200);
  }

  // Windows
  if (progress >= 0.45) {
    ctx.fillStyle = progress >= 1 ? "#bae6fd" : "#cbd5e1";
    ctx.fillRect(houseX + 70, wallY + 70, 120, 120);
    ctx.fillRect(houseX + houseW - 190, wallY + 70, 120, 120);
  }

  // Scaffolding while in progress
  if (progress > 0.2 && progress < 1) {
    ctx.strokeStyle = "rgba(120,90,40,0.8)";
    ctx.lineWidth = 8;
    for (let x = houseX - 20; x <= houseX + houseW + 20; x += houseW + 40) {
      ctx.beginPath();
      ctx.moveTo(x, wallY - 40);
      ctx.lineTo(x, groundY);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(houseX - 20, wallY + 120);
    ctx.lineTo(houseX + houseW + 20, wallY + 120);
    ctx.stroke();
  }

  // Subtle grain so each shot differs a touch.
  ctx.globalAlpha = 0.04;
  for (let i = 0; i < 60; i++) {
    const r = (seed * 53 + i * 97) % 255;
    ctx.fillStyle = `rgb(${r},${r},${r})`;
    ctx.fillRect((i * 211) % W, (i * 307) % H, 3, 3);
  }
  ctx.globalAlpha = 1;

  return new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.9),
  );
}
