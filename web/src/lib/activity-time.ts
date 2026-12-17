// Server clocks can be ahead of the browser. Preserve that timestamp instead of
// inventing a negative elapsed time or treating it as a recent activity.
export function createActivityTimeFormatter(locale: string) {
  const relative = new Intl.RelativeTimeFormat(locale);
  const absolute = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  return (value?: number | string, now = Date.now()): string => {
    if (!value) return "—";
    const time = typeof value === "number" ? value * 1000 : Date.parse(value);
    if (!Number.isFinite(new Date(time).getTime())) return "—";
    if (time > now) return absolute.format(time);

    const seconds = Math.floor((now - time) / 1000);
    if (seconds < 60) return relative.format(-seconds, "second");
    if (seconds < 3600) return relative.format(-Math.floor(seconds / 60), "minute");
    if (seconds < 86400) return relative.format(-Math.floor(seconds / 3600), "hour");
    return relative.format(-Math.floor(seconds / 86400), "day");
  };
}
