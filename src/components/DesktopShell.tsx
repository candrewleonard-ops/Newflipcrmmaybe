import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  Camera,
  FolderKanban,
  Settings,
  Smartphone,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Logo } from "./Logo";
import { CaptureFlow } from "./CaptureFlow";
import { Toaster } from "./Toaster";
import { useUI } from "@/store/useUI";
import { useStore } from "@/store/useStore";

export function DesktopShell() {
  const openCapture = useUI((s) => s.openCapture);
  const setMode = useUI((s) => s.setMode);
  const projectCount = useStore((s) => s.projects.length);
  const photoCount = useStore((s) => s.photos.length);

  return (
    <div className="flex h-full w-full bg-slate-100">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white px-3 py-4">
        <div className="px-2 pb-5">
          <Logo />
        </div>

        <button
          onClick={() => openCapture()}
          className="btn-primary mb-5 w-full py-3 shadow-float"
        >
          <Camera size={18} /> Capture photo
        </button>

        <nav className="flex flex-1 flex-col gap-1">
          <SideLink to="/" icon={FolderKanban} label="Projects" end />
          <SideLink to="/activity" icon={Activity} label="Activity" />
          <SideLink to="/settings" icon={Settings} label="Settings" />
        </nav>

        <div className="space-y-3 border-t border-slate-100 pt-3">
          <div className="px-3 text-xs text-slate-400">
            <p className="font-semibold text-slate-500">
              {projectCount} projects · {photoCount} photos
            </p>
            <p>Stored on this device</p>
          </div>
          <button
            onClick={() => setMode("mobile")}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            <Smartphone size={17} className="text-brand-600" />
            Switch to mobile mode
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      <CaptureFlow />
      <Toaster />
    </div>
  );
}

function SideLink({
  to,
  icon: Icon,
  label,
  end,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
          isActive
            ? "bg-brand-50 text-brand-700"
            : "text-slate-600 hover:bg-slate-100"
        }`
      }
    >
      <Icon size={19} />
      {label}
    </NavLink>
  );
}
