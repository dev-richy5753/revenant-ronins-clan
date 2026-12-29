import { SND, type MatchKind, type Mode } from "./codm";

/**
 * Ronin Rating (RR). The same function runs in the match form (live preview)
 * and on the server (the stored value), so what a player sees is what they get.
 */

export const KIND_WEIGHT: Record<MatchKind, number> = {
  RANKED: 1,
  SCRIM: 1.25,
  TOURNAMENT: 1.5,
};

export const MP_WIN = 25;
export const MP_LOSS = -10;
export const MVP_BONUS = 10;

export const PLACEMENT_POINTS = [
  { upTo: 1, points: 50, label: "1st" },
  { upTo: 3, points: 30, label: "2nd to 3rd" },
  { upTo: 10, points: 15, label: "4th to 10th" },
  { upTo: 25, points: 0, label: "11th to 25th" },
  { upTo: 100, points: -10, label: "26th or lower" },
] as const;

export type ScoreInput = {
  mode: Mode;
  gameMode: string;
  kind: MatchKind;
  won: boolean;
  placement: number | null;
  kills: number;
  deaths: number;
  assists: number;
  mvp: boolean;
};

export type ScorePart = { label: string; value: number };

export const placementPoints = (placement: number) =>
  PLACEMENT_POINTS.find((p) => placement <= p.upTo)?.points ?? -10;

export function scoreMatch(m: ScoreInput): {
  total: number;
  parts: ScorePart[];
  weight: number;
} {
  const parts: ScorePart[] = [];

  if (m.mode === "MP") {
    // One life a round means fewer kills to go around, so they count double.
    const killValue = m.gameMode === SND ? 2 : 1;
    const deathValue = m.gameMode === SND ? 1 : 0.5;
    parts.push({ label: m.won ? "Win" : "Loss", value: m.won ? MP_WIN : MP_LOSS });
    parts.push({ label: "Kills", value: m.kills * killValue });
    parts.push({ label: "Deaths", value: -m.deaths * deathValue });
    parts.push({ label: "Assists", value: m.assists * 0.5 });
  } else {
    const place = m.placement ?? 100;
    parts.push({ label: `Placed ${ordinal(place)}`, value: placementPoints(place) });
    parts.push({ label: "Kills", value: m.kills * 4 });
    parts.push({ label: "Assists", value: m.assists });
  }
  if (m.mvp) parts.push({ label: "MVP", value: MVP_BONUS });

  const weight = KIND_WEIGHT[m.kind];
  const base = parts.reduce((sum, p) => sum + p.value, 0);
  // Weighting a loss up would punish people for showing up to scrims.
  const total = Math.round(base > 0 ? base * weight : base);
  return { total, parts, weight };
}

export function ordinal(n: number) {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** Grades are earned from all-time RR. Each one burns brighter than the last. */
export const GRADES = [
  { name: "Ash", from: 0, light: 0.46 },
  { name: "Ember", from: 250, light: 0.6 },
  { name: "Blade", from: 600, light: 0.74 },
  { name: "Wraith", from: 1100, light: 0.88 },
  { name: "Revenant", from: 1800, light: 1 },
] as const;

export function gradeFor(rr: number) {
  let index = 0;
  GRADES.forEach((g, i) => {
    if (rr >= g.from) index = i;
  });
  const current = GRADES[index];
  const next = GRADES[index + 1] ?? null;
  const progress = next
    ? Math.min(1, Math.max(0, (rr - current.from) / (next.from - current.from)))
    : 1;
  return { ...current, index, next, progress, toNext: next ? next.from - rr : 0 };
}
