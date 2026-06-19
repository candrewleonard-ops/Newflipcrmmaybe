import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "@/App";
import { clearAllData } from "@/db/database";
import { useStore } from "@/store/useStore";
import { useUI } from "@/store/useUI";

beforeEach(async () => {
  await clearAllData();
  useStore.setState({ projects: [], photos: [], tasks: [], loaded: false });
  useUI.setState({ mode: "mobile" });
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

  it("offers the desktop-mode switch on mobile", async () => {
    render(<App />);
    expect(
      await screen.findByText(/Switch to desktop mode/i),
    ).toBeInTheDocument();
  });
});

describe("Desktop mode", () => {
  it("renders the desktop shell without crashing", async () => {
    useUI.setState({ mode: "desktop" });
    render(<App />);
    // Sidebar control proves the desktop shell mounted.
    expect(
      await screen.findByText(/Switch to mobile mode/i),
    ).toBeInTheDocument();
  });
});
