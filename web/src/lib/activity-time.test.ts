import { describe, expect, it } from "vitest";

import { createActivityTimeFormatter } from "./activity-time";

describe("dashboard activity times", () => {
  const now = new Date(2026, 7, 1, 19, 0).getTime();
  const ko = createActivityTimeFormatter("ko");

  it("formats Unix seconds and ISO strings using the selected language", () => {
    expect(ko(now / 1000 - 5, now)).toBe("5초 전");
    expect(ko(new Date(now - 60000).toISOString(), now)).toBe("1분 전");
    expect(createActivityTimeFormatter("zh")(now / 1000 - 7200, now)).toBe("2小时前");
  });

  it("changes units at the minute, hour and day boundaries", () => {
    expect(ko(now / 1000, now)).toBe("0초 전");
    expect(ko(now / 1000 - 59, now)).toBe("59초 전");
    expect(ko(now / 1000 - 3599, now)).toBe("59분 전");
    expect(ko(now / 1000 - 3600, now)).toBe("1시간 전");
    expect(ko(now / 1000 - 86399, now)).toBe("23시간 전");
    expect(ko(now / 1000 - 86400, now)).toBe("1일 전");
  });

  it("uses a local calendar date and time when the server clock is ahead", () => {
    const future = new Date(2026, 7, 2, 10, 12);
    const result = ko(future.getTime() / 1000, now);
    expect(result).toMatch(/2026.*08.*02.*10:12/);
    expect(result).not.toContain("전");
    expect(ko(future.toISOString(), now)).toBe(result);
  });

  it("renders a dash for absent, invalid or unsupported dates", () => {
    for (const value of [undefined, "", 0, "invalid", Number.NaN, Number.POSITIVE_INFINITY, 1e18]) {
      expect(ko(value, now)).toBe("—");
    }
  });
});
