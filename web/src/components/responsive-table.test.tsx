import { act, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { Table } from "./ui/table";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("adds a keyboard scroll stop only while a table overflows its container", () => {
  const observe = vi.fn();
  const disconnect = vi.fn();
  let resize: () => void = () => undefined;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
  const { getByRole, unmount } = render(<Table aria-label="기록" />);
  const table = getByRole("table", { name: "기록" });
  const container = table.parentElement as HTMLElement;
  expect(observe).toHaveBeenCalledWith(container);
  expect(observe).toHaveBeenCalledWith(table);
  let width = 680;
  Object.defineProperties(container, { clientWidth: { get: () => width }, scrollWidth: { get: () => 680 } });
  act(resize);
  expect(container.hasAttribute("tabindex")).toBe(false);
  width = 390;
  act(resize);
  expect(container.tabIndex).toBe(0);
  expect(container.dataset.scrollable).toBe("true");
  width = 680;
  act(resize);
  expect(container.hasAttribute("tabindex")).toBe(false);
  expect(container.hasAttribute("data-scrollable")).toBe(false);
  unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});
