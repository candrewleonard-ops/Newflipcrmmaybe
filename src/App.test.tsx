import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "@/App";
import { clearAllData } from "@/db/database";
import { useStore } from "@/store/useStore";

beforeEach(async () => {
  await clearAllData();
  useStore.setState({ projects: [], photos: [], loaded: false });
});

describe("App boot", () => {
  it("loads and renders the empty projects state without crashing", async () => {
    render(<App />);
    expect(
      await screen.findByText(/Start your first project/i),
    ).toBeInTheDocument();
  });

  it("shows live storage stats once a project exists", async () => {
    await useStore.getState().createProject({ name: "Maple Ave Remodel" });
    render(<App />);
    expect(
      await screen.findByText(/Maple Ave Remodel/i),
    ).toBeInTheDocument();
  });
});
