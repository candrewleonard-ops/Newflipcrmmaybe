import { useMemo, useState } from "react";
import { Camera, FolderKanban, Plus, Search } from "lucide-react";
import { ProjectCard } from "@/components/ProjectCard";
import { EmptyState } from "@/components/EmptyState";
import { NewProjectSheet } from "@/components/NewProjectSheet";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import type { Photo } from "@/types";

export function DesktopProjectsPage() {
  const projects = useStore((s) => s.projects);
  const photos = useStore((s) => s.photos);
  const tasks = useStore((s) => s.tasks);
  const openCapture = useUI((s) => s.openCapture);
  const [query, setQuery] = useState("");
  const [newOpen, setNewOpen] = useState(false);

  const photosByProject = useMemo(() => {
    const map = new Map<string, Photo[]>();
    for (const p of photos) {
      const list = map.get(p.projectId);
      if (list) list.push(p);
      else map.set(p.projectId, [p]);
    }
    return map;
  }, [photos]);

  const weekCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return photos.filter((p) => p.takenAt >= weekAgo).length;
  }, [photos]);

  const openTasks = useMemo(
    () => tasks.filter((t) => t.status === "open").length,
    [tasks],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.address?.toLowerCase().includes(q),
    );
  }, [projects, query]);

  return (
    <div className="mx-auto w-full max-w-6xl px-8 py-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Projects
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Every job site, its progress, and its punch list.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects"
              className="input w-64 pl-10"
            />
          </div>
          <button onClick={() => setNewOpen(true)} className="btn-primary shrink-0">
            <Plus size={18} /> New project
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Projects" value={projects.length} />
        <StatTile label="Photos" value={photos.length} />
        <StatTile label="This week" value={weekCount} accent />
        <StatTile label="Open tasks" value={openTasks} />
      </div>

      {/* Grid */}
      <div className="mt-7">
        {projects.length === 0 ? (
          <div className="rounded-2xl bg-white shadow-card">
            <EmptyState
              icon={FolderKanban}
              title="Start your first project"
              description="A project is a job site you document over time. Create one, then add photos and a photo-verified punch list."
              action={
                <div className="flex gap-2">
                  <button
                    onClick={() => setNewOpen(true)}
                    className="btn-primary"
                  >
                    <Plus size={18} /> New project
                  </button>
                  <button onClick={() => openCapture()} className="btn-ghost">
                    <Camera size={18} /> Just take a photo
                  </button>
                </div>
              }
            />
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-400">
            No projects match “{query}”.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                photos={photosByProject.get(project.id) ?? []}
              />
            ))}
          </div>
        )}
      </div>

      <NewProjectSheet open={newOpen} onClose={() => setNewOpen(false)} />
    </div>
  );
}

function StatTile({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className="card flex items-center justify-between px-4 py-3.5">
      <span className="text-sm font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <span
        className={`text-2xl font-extrabold tabular-nums ${
          accent ? "text-amber-500" : "text-slate-900"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
