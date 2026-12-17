import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";

import messages from "../../../../../../../messages/ko.json";
import { ReportTab } from "./report-tab";

const report = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api: { report } }));
vi.mock("@/components/markdown", () => ({ Markdown: ({ text }: { text: string }) => <p>{text}</p> }));

function view(id: string) {
  return (
    <NextIntlClientProvider locale="ko" messages={messages} timeZone="UTC">
      <ReportTab taskId={id} />
    </NextIntlClientProvider>
  );
}
const labels = messages.taskDetail.report;
afterEach(() => {
  cleanup();
  report.mockReset();
});

it("distinguishes a failed load from an empty report on retry", async () => {
  report.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce("");
  render(view("a"));
  expect(screen.getByRole("status")).toBeDefined();
  await screen.findByRole("alert");
  expect(screen.queryByText(labels.empty)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: labels.retry }));
  await screen.findByText(labels.empty);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(report).toHaveBeenCalledTimes(2);
});

it("ignores a late response and clears the prior report on a change", async () => {
  const first = Promise.withResolvers<string>();
  report.mockReturnValueOnce(first.promise).mockResolvedValueOnce("current").mockResolvedValueOnce("");
  const { rerender } = render(view("a"));
  rerender(view("b"));
  await screen.findByText("current");
  await act(async () => first.resolve("stale"));
  expect(screen.queryByText("stale")).toBeNull();
  expect(screen.getByText("current")).toBeDefined();
  rerender(view("c"));
  expect(screen.queryByText("current")).toBeNull();
  expect(screen.queryByRole("button", { name: labels.copy })).toBeNull();
  await screen.findByText(labels.empty);
});
