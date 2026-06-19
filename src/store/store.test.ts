import { beforeEach, describe, expect, it } from "vitest";
import { useStore } from "@/store/useStore";
import { clearAllData } from "@/db/database";

beforeEach(async () => {
  await clearAllData();
  useStore.setState({ projects: [], photos: [], loaded: false });
});

describe("project lifecycle (persisted to IndexedDB)", () => {
  it("creates a project and reads it back from the database", async () => {
    const created = await useStore
      .getState()
      .createProject({ name: "Test Site", address: "1 Main St" });
    expect(created.id).toBeTruthy();
    expect(created.status).toBe("active");
    expect(useStore.getState().projects).toHaveLength(1);

    // Reload purely from IndexedDB to prove persistence.
    useStore.setState({ projects: [], photos: [] });
    await useStore.getState().load();
    const reloaded = useStore.getState().projects;
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0].name).toBe("Test Site");
    expect(reloaded[0].address).toBe("1 Main St");
  });

  it("marks a project complete", async () => {
    const p = await useStore.getState().createProject({ name: "Reroof" });
    await useStore.getState().updateProject(p.id, { status: "complete" });
    expect(
      useStore.getState().projects.find((x) => x.id === p.id)?.status,
    ).toBe("complete");
  });

  it("deletes a project", async () => {
    const p = await useStore.getState().createProject({ name: "Temp" });
    await useStore.getState().removeProject(p.id);
    expect(useStore.getState().projects.find((x) => x.id === p.id)).toBeUndefined();
    useStore.setState({ projects: [] });
    await useStore.getState().load();
    expect(useStore.getState().projects).toHaveLength(0);
  });

  it("trims blank names to a sensible default", async () => {
    const p = await useStore.getState().createProject({ name: "   " });
    expect(p.name).toBe("Untitled project");
  });
});
