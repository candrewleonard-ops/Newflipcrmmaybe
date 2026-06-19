import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Camera, FolderKanban, Activity } from "lucide-react";
import { useUI } from "@/store/useUI";
import { CaptureFlow } from "./CaptureFlow";
import { Toaster } from "./Toaster";

export function AppShell() {
  const openCapture = useUI((s) => s.openCapture);
  const { pathname } = useLocation();

  // Hide the chrome on full-bleed photo/compare views.
  const immersive =
    /\/photo\//.test(pathname) || /\/compare$/.test(pathname);

  return (
    <div className="app-shell relative">
      <main className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
        <Outlet />
      </main>

      {!immersive && (
        <nav className="relative z-20 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 pb-[calc(0.5rem+var(--safe-bottom))] pt-2 backdrop-blur">
          <TabLink to="/" icon={FolderKanban} label="Projects" end />

          <button
            onClick={() => openCapture()}
            className="-mt-7 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-float ring-4 ring-slate-50 transition active:scale-95"
            aria-label="Capture photo"
          >
            <Camera size={26} strokeWidth={2.25} />
          </button>

          <TabLink to="/activity" icon={Activity} label="Activity" />
        </nav>
      )}

      <CaptureFlow />
      <Toaster />
    </div>
  );
}

function TabLink({
  to,
  icon: Icon,
  label,
  end,
}: {
  to: string;
  icon: typeof Camera;
  label: string;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className="flex w-20 flex-col items-center gap-1 py-1"
    >
      {({ isActive }) => (
        <>
          <Icon
            size={22}
            strokeWidth={isActive ? 2.5 : 2}
            className={isActive ? "text-brand-600" : "text-slate-400"}
          />
          <span
            className={`text-[11px] font-semibold ${
              isActive ? "text-brand-600" : "text-slate-400"
            }`}
          >
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}
