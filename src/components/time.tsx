"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const never = () => () => undefined;

/** False on the server and during hydration, true afterwards. */
const useInBrowser = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

const STYLES = {
  full: { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" },
  long: { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" },
  date: { day: "numeric", month: "short", year: "numeric" },
  time: { hour: "numeric", minute: "2-digit" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

/** Shows a moment in the visitor's own time zone. UTC until the page wakes up. */
export function LocalTime({
  iso,
  format = "full",
  className,
}: {
  iso: string;
  format?: keyof typeof STYLES;
  className?: string;
}) {
  const inBrowser = useInBrowser();
  const text = new Intl.DateTimeFormat("en-GB", {
    ...STYLES[format],
    ...(inBrowser ? {} : { timeZone: "UTC" }),
  }).format(new Date(iso));
  return (
    // Browsers punctuate dates differently from the server ("Wed 30 Dec" against
    // "Wed, 30 Dec"). The text is replaced right after hydration either way.
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {text}
    </time>
  );
}

/** Live countdown. Renders zeros until the browser takes over the clock. */
export function Countdown({ iso, className }: { iso: string; className?: string }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const first = requestAnimationFrame(update);
    const timer = setInterval(update, 1000);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(timer);
    };
  }, []);

  const left = now ? Math.max(0, new Date(iso).getTime() - now) : 0;
  if (now && left === 0) {
    return <p className={`glow font-display text-white ${className ?? ""}`}>Live now</p>;
  }
  const seconds = Math.floor(left / 1000);
  const parts = [
    { value: Math.floor(seconds / 86400), unit: "days" },
    { value: Math.floor(seconds / 3600) % 24, unit: "hrs" },
    { value: Math.floor(seconds / 60) % 60, unit: "min" },
    { value: seconds % 60, unit: "sec" },
  ];
  return (
    <div className={`flex gap-[0.45em] ${className ?? ""}`} role="timer">
      {parts.map((p) => (
        <span key={p.unit} className="flex flex-col items-start">
          <span className="num glow min-w-[1.65em] font-display leading-none text-white">
            {String(p.value).padStart(2, "0")}
          </span>
          <span className="mt-1.5 font-sans text-sm text-ash">{p.unit}</span>
        </span>
      ))}
    </div>
  );
}
