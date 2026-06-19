import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Database,
  Download,
  HardDrive,
  Sparkles,
  Trash2,
  Upload,
  WifiOff,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Spinner } from "@/components/Spinner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";
import { exportBackup, importBackup } from "@/lib/backup";
import { seedDemoProject } from "@/lib/demo";
import { formatBytes } from "@/lib/format";

export function SettingsPage() {
  const navigate = useNavigate();
  const projects = useStore((s) => s.projects);
  const photos = useStore((s) => s.photos);
  const load = useStore((s) => s.load);
  const clearData = useStore((s) => s.clearData);
  const toast = useUI((s) => s.toast);

  const fileRef = useRef<HTMLInputElement>(null);
  const [usage, setUsage] = useState<number | null>(null);
  const [busy, setBusy] = useState<null | "export" | "import" | "demo">(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => setUsage(e.usage ?? null));
  }, [photos.length]);

  async function onExport() {
    if (photos.length === 0) {
      toast("Nothing to export yet", "info");
      return;
    }
    setBusy("export");
    try {
      await exportBackup();
      toast("Backup downloaded", "success");
    } catch {
      toast("Export failed", "error");
    } finally {
      setBusy(null);
    }
  }

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("import");
    try {
      const res = await importBackup(file);
      await load();
      toast(`Restored ${res.projects} projects · ${res.photos} photos`, "success");
    } catch {
      toast("That doesn't look like a SiteShot backup", "error");
    } finally {
      setBusy(null);
    }
  }

  async function onSeedDemo() {
    setBusy("demo");
    try {
      const projectId = await seedDemoProject();
      toast("Sample project added", "success");
      navigate(`/project/${projectId}`);
    } catch {
      toast("Couldn't create sample", "error");
    } finally {
      setBusy(null);
    }
  }

  async function onClear() {
    await clearData();
    setConfirmClear(false);
    toast("All data cleared", "success");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-2 bg-slate-50/90 px-2 pb-2 pt-[calc(0.5rem+var(--safe-top))] backdrop-blur">
        <button
          onClick={() => navigate("/")}
          className="grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-200"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-lg font-bold text-slate-900">Settings</h1>
      </header>

      <div className="flex-1 space-y-6 px-4 pb-28 pt-2">
        {/* Storage */}
        <Section title="Storage">
          <Row
            icon={HardDrive}
            title="On this device"
            subtitle={`${projects.length} projects · ${photos.length} photos${
              usage != null ? ` · ${formatBytes(usage)} used` : ""
            }`}
          />
          <p className="px-4 pb-3 text-xs text-slate-400">
            Everything is stored privately on your device — no account, no
            cloud. Export a backup to move between devices.
          </p>
        </Section>

        {/* Data */}
        <Section title="Backup">
          <ActionRow
            icon={Download}
            title="Export backup"
            subtitle="Download all projects & photos as a file"
            loading={busy === "export"}
            onClick={onExport}
          />
          <ActionRow
            icon={Upload}
            title="Import backup"
            subtitle="Restore from a SiteShot backup file"
            loading={busy === "import"}
            onClick={() => fileRef.current?.click()}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={onImport}
          />
        </Section>

        {/* Demo */}
        <Section title="Explore">
          <ActionRow
            icon={Sparkles}
            title="Load a sample project"
            subtitle="See a finished reroof timeline + before/after"
            loading={busy === "demo"}
            onClick={onSeedDemo}
          />
        </Section>

        {/* Danger */}
        <Section title="Danger zone">
          <ActionRow
            icon={Trash2}
            title="Clear all data"
            subtitle="Permanently delete every project and photo"
            destructive
            onClick={() => setConfirmClear(true)}
          />
        </Section>

        {/* About */}
        <div className="flex flex-col items-center gap-2 pt-4 text-center">
          <Logo size="sm" />
          <p className="text-xs text-slate-400">
            Document the work. Show the progress.
          </p>
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <WifiOff size={13} /> Works fully offline · v1.0
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear all data?"
        message="This permanently deletes every project and photo on this device. Export a backup first if you want to keep them."
        confirmLabel="Delete everything"
        destructive
        onConfirm={onClear}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-slate-400">
        {title}
      </h2>
      <div className="card divide-y divide-slate-100 overflow-hidden">
        {children}
      </div>
    </section>
  );
}

function Row({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: typeof Database;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

function ActionRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
  loading,
  destructive,
}: {
  icon: typeof Database;
  title: string;
  subtitle?: string;
  onClick: () => void;
  loading?: boolean;
  destructive?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 disabled:opacity-60"
    >
      <div
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
          destructive ? "bg-red-50 text-red-500" : "bg-brand-50 text-brand-600"
        }`}
      >
        {loading ? <Spinner size={18} /> : <Icon size={18} />}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-semibold ${
            destructive ? "text-red-600" : "text-slate-800"
          }`}
        >
          {title}
        </p>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
    </button>
  );
}
