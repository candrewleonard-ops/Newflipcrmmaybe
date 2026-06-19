import { useEffect, type ReactNode } from "react";
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { DesktopShell } from "@/components/DesktopShell";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { ProjectDetailPage } from "@/pages/ProjectDetailPage";
import { PhotoDetailPage } from "@/pages/PhotoDetailPage";
import { ComparePage } from "@/pages/ComparePage";
import { ActivityPage } from "@/pages/ActivityPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { DesktopProjectsPage } from "@/pages/desktop/DesktopProjectsPage";
import { DesktopProjectDetailPage } from "@/pages/desktop/DesktopProjectDetailPage";
import { Logo } from "@/components/Logo";
import { Spinner } from "@/components/Spinner";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";

export default function App() {
  const loaded = useStore((s) => s.loaded);
  const load = useStore((s) => s.load);
  const mode = useUI((s) => s.mode);

  useEffect(() => {
    load();
  }, [load]);

  if (!loaded) {
    return (
      <div className="app-shell items-center justify-center gap-5">
        <Logo size="lg" />
        <Spinner />
      </div>
    );
  }

  return <Router>{mode === "desktop" ? <DesktopRoutes /> : <MobileRoutes />}</Router>;
}

function MobileRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ProjectsPage />} />
        <Route path="activity" element={<ActivityPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="project/:id" element={<ProjectDetailPage />} />
        <Route
          path="project/:id/photo/:photoId"
          element={<PhotoDetailPage />}
        />
        <Route path="project/:id/compare" element={<ComparePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function DesktopRoutes() {
  return (
    <Routes>
      <Route element={<DesktopShell />}>
        <Route index element={<DesktopProjectsPage />} />
        <Route path="project/:id" element={<DesktopProjectDetailPage />} />
        <Route
          path="project/:id/compare"
          element={
            <FillHeight>
              <ComparePage />
            </FillHeight>
          }
        />
        <Route
          path="activity"
          element={
            <Centered>
              <ActivityPage />
            </Centered>
          }
        />
        <Route
          path="settings"
          element={
            <Centered>
              <SettingsPage />
            </Centered>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

/** Constrain a reused mobile page to a readable column in desktop mode. */
function Centered({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-3xl">{children}</div>;
}

/** Give full-bleed pages (the compare slider) a definite height to fill. */
function FillHeight({ children }: { children: ReactNode }) {
  return <div className="flex h-full flex-col">{children}</div>;
}
