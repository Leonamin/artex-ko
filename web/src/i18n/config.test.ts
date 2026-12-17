import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_LOCALE, LOCALES, resolveLocale } from "./config";

describe("Korean locale defaults", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("retains Korean as the default", () => {
    expect(DEFAULT_LOCALE).toBe("ko");
    expect(LOCALES).toContain("ko");
    expect(LOCALES).toContain("zh");
  });

  it.each(LOCALES)("accepts the supported locale %s", (locale) => {
    vi.stubEnv("NEXT_PUBLIC_LOCALE", locale);
    expect(resolveLocale()).toBe(locale);
  });

  it.each([undefined, "", "unknown"])("falls back to Korean for %s", (locale) => {
    vi.stubEnv("NEXT_PUBLIC_LOCALE", locale);
    expect(resolveLocale()).toBe("ko");
  });
});
