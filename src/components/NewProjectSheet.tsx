import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin } from "lucide-react";
import { Sheet } from "./Sheet";
import { Spinner } from "./Spinner";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { getCurrentLocation, type Coords } from "@/lib/geo";

export function NewProjectSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const createProject = useStore((s) => s.createProject);
  const toast = useUI((s) => s.toast);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  function reset() {
    setName("");
    setAddress("");
    setCoords(null);
    setLocating(false);
    setSaving(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function locate() {
    setLocating(true);
    const c = await getCurrentLocation();
    setLocating(false);
    if (c) {
      setCoords(c);
      toast("Location pinned", "success");
    } else {
      toast("Couldn't get location", "error");
    }
  }

  async function create() {
    if (!name.trim() || saving) return;
    setSaving(true);
    const project = await createProject({
      name,
      address,
      lat: coords?.lat,
      lng: coords?.lng,
    });
    reset();
    onClose();
    navigate(`/project/${project.id}`);
  }

  return (
    <Sheet
      open={open}
      onClose={handleClose}
      title="New project"
      footer={
        <button
          onClick={create}
          disabled={!name.trim() || saving}
          className="btn-primary w-full py-3.5 text-base"
        >
          {saving ? <Spinner size={18} className="text-white" /> : "Create project"}
        </button>
      }
    >
      <div className="space-y-4 pb-2">
        <div>
          <label className="label">Project name</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. 142 Oak St. Reroof"
            className="input"
            onKeyDown={(e) => e.key === "Enter" && create()}
          />
        </div>
        <div>
          <label className="label">Address (optional)</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, city"
            className="input"
          />
        </div>
        <button
          onClick={locate}
          className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left ring-1 ring-inset transition ${
            coords
              ? "bg-brand-50 ring-brand-200"
              : "bg-white ring-slate-200 hover:bg-slate-50"
          }`}
        >
          <div
            className={`grid h-9 w-9 place-items-center rounded-lg ${
              coords ? "bg-brand-100 text-brand-600" : "bg-slate-100 text-slate-400"
            }`}
          >
            {locating ? <Spinner size={16} /> : <MapPin size={18} />}
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-800">
              {coords ? "Location pinned" : "Pin current location"}
            </p>
            <p className="text-xs text-slate-500">
              {coords
                ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
                : "Optional — helps you find the site later"}
            </p>
          </div>
        </button>
      </div>
    </Sheet>
  );
}
