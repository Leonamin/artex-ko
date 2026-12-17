import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";

import messages from "../../../../messages/ko.json";
import SetupPage from "./page";

const { authStatus, initPassword, router } = vi.hoisted(() => ({
  authStatus: vi.fn(),
  initPassword: vi.fn(),
  router: { replace: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/api", () => ({ api: { authStatus, initPassword } }));

function showSetup() {
  render(
    <NextIntlClientProvider locale="ko" messages={messages} timeZone="UTC">
      <SetupPage />
    </NextIntlClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it.each(["offline", "malformed"])("keeps the form closed when status is %s", async (mode) => {
  if (mode === "offline") authStatus.mockRejectedValueOnce(new Error("private internal detail"));
  else authStatus.mockResolvedValueOnce({});
  showSetup();
  await screen.findByText(messages.auth.setup.unavailableTitle);
  expect(screen.queryByLabelText(messages.auth.setup.setupToken)).toBeNull();
  expect(screen.queryByText("private internal detail")).toBeNull();
  expect(initPassword).not.toHaveBeenCalled();
});

it("does not show setup during login redirection", async () => {
  authStatus.mockResolvedValueOnce({ initialized: true });
  showSetup();
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
  expect(screen.queryByLabelText(messages.auth.setup.setupToken)).toBeNull();
});

it("counts UTF-8 bytes before submitting a password", async () => {
  authStatus.mockResolvedValueOnce({ initialized: false });
  showSetup();
  const labels = messages.auth.setup;
  fireEvent.change(await screen.findByLabelText(labels.setupToken), { target: { value: "test-only" } });
  for (const label of [labels.newPassword, labels.confirmPassword]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: "한".repeat(25) } });
  }
  fireEvent.click(screen.getByRole("button", { name: labels.submit }));
  await screen.findByText(labels.errorTooLong);
  expect(initPassword).not.toHaveBeenCalled();
});
