import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FolderKanban,
  Monitor,
  Plus,
  Search,
  Settings,
  Camera,
} from "lucide-react";
import { ProjectCard } from "@/components/ProjectCard";
import { EmptyState } from "@/components/EmptyState";
import { NewProjectSheet } from "@/components/NewProjectSheet";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import type { Photo } from "@/types";

export function ProjectsPage() {
  const projects = useStore((s) => s.projects);
  const photos = useStore((s) => s.photos);
  const openCapture = useUI((s) => s.openCapture);
  const setMode = useUI((s) => s.setMode);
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
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-slate-50/90 px-4 pb-3 pt-[calc(0.75rem+var(--safe-top))] backdrop-blur">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setMode("desktop")}
            className="flex items-center gap-1.5 rounded-full bg-white py-1.5 pl-2 pr-3 text-xs font-semibold text-slate-600 shadow-card ring-1 ring-inset ring-slate-200 transition active:scale-95"
          >
            <Monitor size={15} className="text-brand-600" />
            Switch to desktop mode
          </button>
          <Link
            to="/settings"
            className="grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-200"
            aria-label="Settings"
          >
            <Settings size={20} />
          </Link>
        </div>
      </header>

      <div className="flex-1 space-y-4 px-4 pb-28">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <StatTile label="Projects" value={projects.length} />
          <StatTile label="Photos" value={photos.length} />
          <StatTile label="This week" value={weekCount} accent />
        </div>

        {/* Search + New */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects"
              className="input pl-10"
            />
          </div>
          <button
            onClick={() => setNewOpen(true)}
            className="btn-primary shrink-0 px-3.5"
            aria-label="New project"
          >
            <Plus size={20} />
          </button>
        </div>

        {/* Projects */}
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="Start your first project"
            description="A project is a job site you document over time. Create one, then snap photos to build its progress timeline."
            action={
              <div className="flex flex-col gap-2">
                <button onClick={() => setNewOpen(true)} className="btn-primary">
                  <Plus size={18} /> New project
                </button>
                <button
                  onClick={() => openCapture()}
                  className="btn-ghost"
                >
                  <Camera size={18} /> Just take a photo
                </button>
              </div>
            }
          />
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No projects match “{query}”.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
    <div className="card flex flex-col items-center justify-center py-3">
      <span
        className={`text-2xl font-extrabold tabular-nums ${
          accent ? "text-amber-500" : "text-slate-900"
        }`}
      >
        {value}
      </span>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
    </div>
  );
}
