import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { SidebarProvider, useSidebar } from "./ui/sidebar";

function SidebarState() {
  const { state, toggleSidebar, isMobile, openMobile } = useSidebar();
  const drawerState = openMobile ? "drawer open" : "drawer closed";
  return (
    <button type="button" data-testid="sidebar-state" onClick={toggleSidebar}>
      {isMobile ? drawerState : state}
    </button>
  );
}

function mockViewport() {
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query.includes("min-width") ? innerWidth >= 768 && innerWidth < 1100 : innerWidth < 768;
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  return function resize(width: number) {
    vi.stubGlobal("innerWidth", width);
    act(() => {
      for (const fn of [...listeners]) fn();
    });
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps a user's collapsed desktop preference after a tablet resize", () => {
  const resize = mockViewport();
  const save = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => undefined);
  resize(1440);
  render(
    <SidebarProvider defaultOpen={false}>
      <SidebarState />
    </SidebarProvider>,
  );
  resize(1024);
  resize(1440);
  expect(screen.getByTestId("sidebar-state").textContent).toBe("collapsed");
  expect(save).not.toHaveBeenCalledWith(expect.stringContaining("sidebar_state=true"));
});

it("uses a separate tablet state without changing the saved desktop state", () => {
  const resize = mockViewport();
  const cookie = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => undefined);
  resize(1440);
  render(
    <SidebarProvider>
      <SidebarState />
    </SidebarProvider>,
  );
  const el = screen.getByTestId("sidebar-state");
  expect(el.textContent).toBe("expanded");
  resize(1099);
  expect(el.textContent).toBe("collapsed");
  fireEvent.click(el);
  expect(el.textContent).toBe("expanded");
  fireEvent.click(el);
  resize(1100);
  expect(el.textContent).toBe("expanded");
  expect(cookie).not.toHaveBeenCalled();
  fireEvent.click(el);
  expect(cookie).toHaveBeenCalledWith(expect.stringContaining("sidebar_state=false"));
  resize(768);
  fireEvent.click(el);
  resize(1440);
  expect(el.textContent).toBe("collapsed");
  expect(cookie).toHaveBeenCalledTimes(1);
});

it("closes a phone drawer on leaving mobile without changing the desktop preference", () => {
  const resize = mockViewport();
  const cookie = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(() => undefined);
  resize(390);
  render(
    <SidebarProvider>
      <SidebarState />
    </SidebarProvider>,
  );
  const el = screen.getByTestId("sidebar-state");
  expect(el.textContent).toBe("drawer closed");
  fireEvent.click(el);
  expect(el.textContent).toBe("drawer open");
  resize(768);
  expect(el.textContent).toBe("collapsed");
  resize(1440);
  expect(el.textContent).toBe("expanded");
  resize(390);
  expect(el.textContent).toBe("drawer closed");
  expect(cookie).not.toHaveBeenCalled();
});
