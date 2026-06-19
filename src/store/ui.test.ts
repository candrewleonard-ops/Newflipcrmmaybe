import { beforeEach, describe, expect, it } from "vitest";
import { useUI } from "@/store/useUI";

beforeEach(() => {
  localStorage.clear();
  useUI.setState({ mode: "mobile" });
});

describe("layout mode", () => {
  it("persists the chosen mode to localStorage", () => {
    useUI.getState().setMode("desktop");
    expect(useUI.getState().mode).toBe("desktop");
    expect(localStorage.getItem("siteshot-mode")).toBe("desktop");
  });

  it("toggles between mobile and desktop", () => {
    expect(useUI.getState().mode).toBe("mobile");
    useUI.getState().toggleMode();
    expect(useUI.getState().mode).toBe("desktop");
    useUI.getState().toggleMode();
    expect(useUI.getState().mode).toBe("mobile");
  });
});
