<div align="center">

# 📸 SiteShot

### Document the work. Show the progress.

A simple, **progress-driven** photo documentation app for the field — a focused take on
[CompanyCam](https://companycam.com). Snap a photo, and it's automatically organized into the
right job site, stamped with the time and place, and slotted into that project's
**Before → In Progress → Complete** timeline.

No accounts. No setup. Works offline. Everything stays on your device.

</div>

---

## Why it's built this way

Two principles drove every decision:

- **Simplicity** — The whole loop is one tap: open the camera, shoot, done. The app figures out
  the timestamp, location, compression, and thumbnails so the person on the ladder never has to.
- **Progress** — A job site is a story told over time. Every photo carries a *phase*, so a project
  turns into a living progress timeline and a swipeable **before/after** with zero busywork.

To stay true to "simplicity," SiteShot is a **100% client-side PWA**. There's no backend to stand
up, no login wall, and it keeps working with no signal — exactly the conditions a field crew
actually works in. Photos live in **IndexedDB** on the device, and a one-file backup moves
everything between phones.

## Features

| | |
|---|---|
| 📷 **One-tap capture** | Live camera (`getUserMedia`) with an automatic fallback to the system photo picker, so capture works on *any* device. |
| 🗂️ **Projects** | Each job site is a project with an address + pinned GPS location. |
| 📈 **Progress timeline** | Photos auto-group by day and carry a Before / In Progress / Complete phase. A project's progress % is inferred from the phase mix. |
| ✅ **Photo-verified tasks** | Every project has a punch list. Flag a task **"require photo,"** and it *cannot* be marked complete until a photo is attached as proof — "done" becomes "documented as done." |
| 🖥️ **Mobile & desktop modes** | One tap switches between a phone-first capture UI and a full desktop workspace (sidebar + photo grid + punch-list panel). Your choice is remembered. |
| 🔀 **Before / After** | A draggable slider compares any two photos in a project to show how far it's come. |
| 🏷️ **Captions, tags & geotags** | Annotate any photo; tap a location to open it in Maps. |
| 🔔 **Activity feed** | A reverse-chronological feed of every shot across all sites. |
| 💾 **Backup & restore** | Export everything (projects, photos, tasks) to a single portable JSON file and re-import it anywhere. |
| 📦 **Installable & offline** | Full PWA — installs to the home screen and runs offline. |
| 🔒 **Private by default** | No account, no server, no telemetry. Data never leaves the device unless *you* export it. |

### Two modes, one data store

SiteShot remembers a layout preference and renders one of two experiences over the
same on-device data:

- **Mobile mode** — a phone-first shell with a bottom tab bar and a big shutter button.
  Top-left is a **"Switch to desktop mode"** button.
- **Desktop mode** — a sidebar workspace. Each project opens to a wide photo grid on the
  left and a **photo-verified punch list** on the right; click any photo for a full
  lightbox. The sidebar has **"Switch to mobile mode."**

### How photo-verified tasks work

1. In desktop mode, open a project and add a task to its punch list.
2. Leave **"Require photo to complete"** on (the default).
3. Clicking the task's circle opens the camera/upload sheet — the photo is saved to the
   project timeline *and* attached to the task as proof, which marks it complete and
   flips its badge from **Photo required** → **Verified**.
4. Tasks without the requirement complete with a single click.

## Tech stack

- **React 18 + TypeScript** (strict) on **Vite**
- **Tailwind CSS** design system, **lucide-react** icons
- **Zustand** for state, **idb** for a typed IndexedDB layer
- **vite-plugin-pwa** (Workbox) for installability + offline
- **Vitest + Testing Library + fake-indexeddb** for tests

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
```

> 💡 The live camera requires a **secure context**. `localhost` counts, so the dev server works.
> When deploying, serve over **HTTPS** or the app falls back to the system file picker.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc --noEmit`) and build for production |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Type-check only |

### Try it instantly

Open **Settings → Explore → Load a sample project** to seed a reroof job with a full progress
timeline, a before/after slider, and a half-finished **photo-verified punch list** — no camera
required. Switch to **desktop mode** to work the punch list.

## Architecture

```
src/
├── types.ts              # Domain model: Project, Photo, Task, Phase
├── db/database.ts        # Typed IndexedDB (idb): projects, photos, blobs, tasks
├── store/
│   ├── useStore.ts       # Data store + progress / phase / task selectors
│   └── useUI.ts          # Layout mode (persisted), capture overlay, toasts
├── lib/
│   ├── image.ts          # Downscale + thumbnail pipeline (canvas)
│   ├── blobCache.ts      # Object-URL cache + usePhotoUrl() hook
│   ├── group.ts          # Day-grouping for timelines
│   ├── geo.ts            # Geolocation helpers
│   ├── backup.ts         # JSON export / import (incl. tasks)
│   ├── demo.ts           # Canvas-generated sample project + punch list
│   └── format.ts         # Date / size formatting
├── components/
│   ├── DesktopShell.tsx    # Sidebar layout for desktop mode
│   ├── TasksPanel.tsx      # Photo-verified punch list
│   ├── TaskProofModal.tsx  # Capture / upload proof for a task
│   ├── PhotoLightbox.tsx   # Desktop photo viewer + editor
│   └── …                   # Camera, sheets, cards, primitives
└── pages/
    ├── ProjectsPage, ProjectDetailPage, PhotoDetailPage,
    │   ComparePage, ActivityPage, SettingsPage   # mobile
    └── desktop/            # DesktopProjectsPage, DesktopProjectDetailPage
```

**Data model.** Photo *metadata* (small) lives in one store and is held in memory for instant
queries; the heavy *binary* blobs (a compressed full image + a thumbnail) live in a separate store
and are loaded on demand through a session object-URL cache. Capturing a photo bumps its project's
activity timestamp and cover image in the same transaction.

**Image pipeline.** Every capture is decoded with EXIF-aware orientation, then re-encoded to a
≤1600px JPEG plus a ≤480px thumbnail — keeping grids fast and storage lean without the user ever
thinking about it.

## Testing

```bash
npm test
```

Covers the progress/phase logic, the **photo-verified task rules** (completion is blocked
until proof exists), the IndexedDB-backed project lifecycle (create → persist → update →
delete, with task cascades), layout-mode persistence, and app-boot smoke tests for **both
the mobile and desktop shells** — all under jsdom with a faked IndexedDB.

## Roadmap

- Team sharing & shareable client galleries
- Photo annotations (draw/markup on the image)
- PDF / report export per project
- Map view of all sites

---

<div align="center">
<sub>Built mobile-first for the people doing the work.</sub>
</div>
