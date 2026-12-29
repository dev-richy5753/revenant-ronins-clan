/** Server-safe formatting helpers. */

const RELATIVE: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function timeAgo(date: Date, now = Date.now()) {
  const seconds = Math.round((date.getTime() - now) / 1000);
  for (const [unit, size] of RELATIVE) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

export const monthName = (date: Date) =>
  date.toLocaleString("en", { month: "long", timeZone: "UTC" });

export const displayName = (u: { ign: string | null; username: string }) =>
  u.ign ?? u.username;

export const one = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/** Only follow redirects that stay on this site. */
export const safePath = (path: string | undefined, fallback = "/hq") =>
  path && /^\/(?![/\\])/.test(path) ? path : fallback;

/** A database id from the URL, or null if it can't be one. */
export const pageId = (raw: string) => {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? id : null;
};
