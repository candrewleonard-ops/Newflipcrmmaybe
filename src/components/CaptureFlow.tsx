import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronLeft, FolderPlus, MapPin, Plus } from "lucide-react";
import { CameraView } from "./CameraView";
import { Spinner } from "./Spinner";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { PHASES, type Phase } from "@/types";
import { getCurrentLocation, type Coords } from "@/lib/geo";

export function CaptureFlow() {
  const open = useUI((s) => s.captureOpen);
  const presetProjectId = useUI((s) => s.capturePresetProjectId);
  const close = useUI((s) => s.closeCapture);

  if (!open) return null;
  return (
    <CaptureFlowInner
      key={presetProjectId ?? "global"}
      presetProjectId={presetProjectId}
      onClose={close}
    />
  );
}

function CaptureFlowInner({
  presetProjectId,
  onClose,
}: {
  presetProjectId: string | null;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const projects = useStore((s) => s.projects);
  const addPhoto = useStore((s) => s.addPhoto);
  const createProject = useStore((s) => s.createProject);
  const toast = useUI((s) => s.toast);

  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | null>(presetProjectId);
  const [newProjectName, setNewProjectName] = useState("");
  const [creatingNew, setCreatingNew] = useState(false);
  const [phase, setPhase] = useState<Phase>("progress");
  const [caption, setCaption] = useState("");
  const [useLocation, setUseLocation] = useState(true);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [saving, setSaving] = useState(false);

  const presetProject = useMemo(
    () => projects.find((p) => p.id === presetProjectId),
    [projects, presetProjectId],
  );

  // Build a preview URL for the captured frame.
  useEffect(() => {
    if (!blob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  // Grab location in the background once we reach the details step.
  useEffect(() => {
    if (!blob || !useLocation || coords) return;
    let active = true;
    getCurrentLocation().then((c) => active && c && setCoords(c));
    return () => {
      active = false;
    };
  }, [blob, useLocation, coords]);

  const canSave =
    !!blob && (creatingNew ? newProjectName.trim().length > 0 : !!projectId);

  async function save() {
    if (!blob || saving) return;
    setSaving(true);
    try {
      let targetId = projectId;
      let createdNew = false;
      if (creatingNew || !targetId) {
        const created = await createProject({
          name: newProjectName.trim() || "New project",
          lat: useLocation ? coords?.lat : undefined,
          lng: useLocation ? coords?.lng : undefined,
        });
        targetId = created.id;
        createdNew = true;
      }
      await addPhoto({
        projectId: targetId,
        source: blob,
        phase,
        caption,
        lat: useLocation ? coords?.lat : undefined,
        lng: useLocation ? coords?.lng : undefined,
      });
      toast("Photo added", "success");
      onClose();
      if (createdNew || targetId !== presetProjectId) {
        navigate(`/project/${targetId}`);
      }
    } catch (err) {
      console.error(err);
      toast("Couldn't save photo", "error");
      setSaving(false);
    }
  }

  // Step 1 — camera.
  if (!blob) {
    return <CameraView onCapture={setBlob} onClose={onClose} />;
  }

  // Step 2 — details.
  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-slate-900">
      {previewUrl && (
        <div className="relative">
          <img
            src={previewUrl}
            alt="Captured preview"
            className="max-h-[42vh] w-full object-cover"
          />
          <button
            onClick={() => setBlob(null)}
            className="absolute left-4 top-[calc(1rem+var(--safe-top))] flex items-center gap-1 rounded-full bg-black/45 py-2 pl-2 pr-3.5 text-sm font-semibold text-white backdrop-blur"
          >
            <ChevronLeft size={18} /> Retake
          </button>
        </div>
      )}

      <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto rounded-t-3xl bg-slate-50 px-5 pb-32 pt-5">
        {/* Project */}
        <div>
          <p className="label">Project</p>
          {presetProject ? (
            <div className="card flex items-center gap-3 px-4 py-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <FolderPlus size={18} />
              </div>
              <span className="font-semibold text-slate-800">
                {presetProject.name}
              </span>
            </div>
          ) : (
            <ProjectPicker
              projects={projects}
              selectedId={creatingNew ? null : projectId}
              creatingNew={creatingNew}
              newProjectName={newProjectName}
              onSelect={(id) => {
                setProjectId(id);
                setCreatingNew(false);
              }}
              onStartNew={() => {
                setCreatingNew(true);
                setProjectId(null);
              }}
              onChooseExisting={() => setCreatingNew(false)}
              onNameChange={setNewProjectName}
            />
          )}
        </div>

        {/* Phase */}
        <div>
          <p className="label">Phase</p>
          <div className="grid grid-cols-3 gap-2">
            {PHASES.map((p) => {
              const active = phase === p.value;
              return (
                <button
                  key={p.value}
                  onClick={() => setPhase(p.value)}
                  className={`rounded-xl border-2 px-2 py-3 text-sm font-semibold transition ${
                    active
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-transparent bg-white text-slate-500 shadow-card"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Caption */}
        <div>
          <p className="label">Caption (optional)</p>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={2}
            placeholder="e.g. North wall framing complete"
            className="input resize-none"
          />
        </div>

        {/* Location */}
        <button
          onClick={() => setUseLocation((v) => !v)}
          className="card flex w-full items-center gap-3 px-4 py-3 text-left"
        >
          <div
            className={`grid h-9 w-9 place-items-center rounded-lg ${
              useLocation
                ? "bg-brand-50 text-brand-600"
                : "bg-slate-100 text-slate-400"
            }`}
          >
            <MapPin size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-800">
              Tag location
            </p>
            <p className="text-xs text-slate-500">
              {useLocation
                ? coords
                  ? "Location captured"
                  : "Getting location…"
                : "Off"}
            </p>
          </div>
          <span
            className={`relative h-6 w-10 rounded-full transition ${
              useLocation ? "bg-brand-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                useLocation ? "left-[1.125rem]" : "left-0.5"
              }`}
            />
          </span>
        </button>
      </div>

      {/* Save bar */}
      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-md border-t border-slate-200 bg-white px-5 pb-[calc(1rem+var(--safe-bottom))] pt-3">
        <button
          onClick={save}
          disabled={!canSave || saving}
          className="btn-primary w-full py-3.5 text-base"
        >
          {saving ? (
            <>
              <Spinner size={18} className="text-white" /> Saving…
            </>
          ) : (
            <>
              <Check size={18} /> Save photo
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function ProjectPicker({
  projects,
  selectedId,
  creatingNew,
  newProjectName,
  onSelect,
  onStartNew,
  onChooseExisting,
  onNameChange,
}: {
  projects: { id: string; name: string }[];
  selectedId: string | null;
  creatingNew: boolean;
  newProjectName: string;
  onSelect: (id: string) => void;
  onStartNew: () => void;
  onChooseExisting: () => void;
  onNameChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      {creatingNew ? (
        <input
          autoFocus
          value={newProjectName}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="New project name"
          className="input"
        />
      ) : (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => onSelect(p.id)}
              className={`shrink-0 rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold transition ${
                selectedId === p.id
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-transparent bg-white text-slate-600 shadow-card"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
      {creatingNew ? (
        projects.length > 0 && (
          <button
            onClick={onChooseExisting}
            className="flex items-center gap-1 text-sm font-semibold text-slate-500"
          >
            <ChevronLeft size={16} /> Choose existing project
          </button>
        )
      ) : (
        <button
          onClick={onStartNew}
          className="flex items-center gap-1.5 text-sm font-semibold text-brand-600"
        >
          <Plus size={16} /> New project
        </button>
      )}
    </div>
  );
}
