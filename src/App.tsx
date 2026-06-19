import { useEffect } from "react";
import {
  Navigate,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { ProjectDetailPage } from "@/pages/ProjectDetailPage";
import { PhotoDetailPage } from "@/pages/PhotoDetailPage";
import { ComparePage } from "@/pages/ComparePage";
import { ActivityPage } from "@/pages/ActivityPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { Logo } from "@/components/Logo";
import { Spinner } from "@/components/Spinner";
import { useStore } from "@/store/useStore";

export default function App() {
  const loaded = useStore((s) => s.loaded);
  const load = useStore((s) => s.load);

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

  return (
    <Router>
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
    </Router>
  );
}
