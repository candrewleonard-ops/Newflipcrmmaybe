import { beforeEach, describe, expect, it } from "vitest";
import { useStore, taskProgress } from "@/store/useStore";
import { clearAllData, getTasksForProject } from "@/db/database";

function store() {
  return useStore.getState();
}

beforeEach(async () => {
  await clearAllData();
  useStore.setState({ projects: [], photos: [], tasks: [], loaded: false });
});

describe("photo-verified tasks", () => {
  it("blocks completion of a photo-required task until proof exists", async () => {
    const project = await store().createProject({ name: "Reroof" });
    const task = await store().addTask({
      projectId: project.id,
      title: "Install step flashing",
      requirePhoto: true,
    });
    expect(task.status).toBe("open");
    expect(task.requirePhoto).toBe(true);

    // No proof yet → completion is refused.
    const blocked = await store().requestCompleteTask(task.id);
    expect(blocked).toBe("needs-photo");
    expect(store().tasks.find((t) => t.id === task.id)?.status).toBe("open");

    // Attach proof (a real photo id would come from completeTaskWithPhoto).
    await store().updateTask(task.id, { proofPhotoIds: ["pho_proof"] });
    const ok = await store().requestCompleteTask(task.id);
    expect(ok).toBe("completed");
    expect(store().tasks.find((t) => t.id === task.id)?.status).toBe("complete");
  });

  it("completes a task that does not require a photo immediately", async () => {
    const project = await store().createProject({ name: "Cleanup" });
    const task = await store().addTask({
      projectId: project.id,
      title: "Sweep the site",
      requirePhoto: false,
    });
    expect(await store().requestCompleteTask(task.id)).toBe("completed");
  });

  it("reopens a completed task", async () => {
    const project = await store().createProject({ name: "X" });
    const task = await store().addTask({
      projectId: project.id,
      title: "Demo wall",
      requirePhoto: false,
    });
    await store().requestCompleteTask(task.id);
    const reopened = await store().requestCompleteTask(task.id);
    expect(reopened).toBe("reopened");
    expect(store().tasks.find((t) => t.id === task.id)?.status).toBe("open");
  });

  it("cascades task deletion when the project is removed", async () => {
    const project = await store().createProject({ name: "Temp" });
    await store().addTask({ projectId: project.id, title: "a" });
    await store().addTask({ projectId: project.id, title: "b" });
    expect(store().tasks).toHaveLength(2);

    await store().removeProject(project.id);
    expect(store().tasks).toHaveLength(0);
    // Confirm the DB really dropped them too.
    expect(await getTasksForProject(project.id)).toHaveLength(0);
  });

  it("defaults requirePhoto to true", async () => {
    const project = await store().createProject({ name: "Defaults" });
    const task = await store().addTask({
      projectId: project.id,
      title: "Anything",
    });
    expect(task.requirePhoto).toBe(true);
  });
});

describe("taskProgress", () => {
  it("computes done / total / pct", () => {
    expect(taskProgress([])).toEqual({ done: 0, total: 0, pct: 0 });
    const base = {
      projectId: "p",
      title: "t",
      requirePhoto: false,
      proofPhotoIds: [],
      createdAt: 0,
    };
    const result = taskProgress([
      { ...base, id: "1", status: "complete" },
      { ...base, id: "2", status: "open" },
      { ...base, id: "3", status: "open" },
      { ...base, id: "4", status: "complete" },
    ]);
    expect(result).toEqual({ done: 2, total: 4, pct: 50 });
  });
});
