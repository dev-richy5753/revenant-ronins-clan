import { asc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { matches, users, type Match } from "@/db/schema";
import { SND } from "./codm";
import { toFighter, type Fighter } from "./queries";

/**
 * Three bounties a week, picked from this pool by week number. Progress is
 * counted from logged matches, so there's nothing to claim or keep in sync.
 */
type Rule = {
  title: string;
  how: string;
  need: number;
  /** How much one match adds. */
  gain: (m: Match) => number;
};

const POOL: Rule[] = [
  {
    title: "Break the hill",
    how: "Get 80 kills in Hardpoint",
    need: 80,
    gain: (m) => (m.gameMode === "Hardpoint" ? m.kills : 0),
  },
  {
    title: "One life",
    how: "Win 2 Search & Destroy matches",
    need: 2,
    gain: (m) => (m.gameMode === SND && m.won ? 1 : 0),
  },
  {
    title: "Last circle",
    how: "Finish top ten in 3 Battle Royale matches",
    need: 3,
    gain: (m) => (m.mode === "BR" && (m.placement ?? 100) <= 10 ? 1 : 0),
  },
  {
    title: "Clan colours",
    how: "Play 2 scrims or tournament matches",
    need: 2,
    gain: (m) => (m.kind === "RANKED" ? 0 : 1),
  },
  {
    title: "Body count",
    how: "Get 100 kills in any mode",
    need: 100,
    gain: (m) => m.kills,
  },
  {
    title: "Carry",
    how: "Earn 2 MVPs",
    need: 2,
    gain: (m) => (m.mvp ? 1 : 0),
  },
  {
    title: "Clean hands",
    how: "Win 3 matches with more kills than deaths",
    need: 3,
    gain: (m) => (m.won && m.kills > m.deaths ? 1 : 0),
  },
  {
    title: "Hot drop",
    how: "Get 20 kills in Battle Royale",
    need: 20,
    gain: (m) => (m.mode === "BR" ? m.kills : 0),
  },
];

const DAY = 86_400_000;

/** Weeks run Monday to Sunday, in UTC. */
function weekOf(now: Date) {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = midnight - ((now.getUTCDay() + 6) % 7) * DAY;
  return { start: new Date(start), end: new Date(start + 7 * DAY), index: Math.floor(start / (7 * DAY)) };
}

export type Bounty = {
  title: string;
  how: string;
  need: number;
  have: number;
  /** In the order they finished. */
  finishers: Fighter[];
};

export async function getBounties(viewerId: number | null) {
  const week = weekOf(new Date());
  const log = await db
    .select({ match: matches, player: users })
    .from(matches)
    .innerJoin(users, eq(users.id, matches.userId))
    .where(gte(matches.playedAt, week.start))
    .orderBy(asc(matches.playedAt), asc(matches.id));

  // Stepping by 3 through 8 rules never repeats one within a week.
  const chosen = [0, 1, 2].map((i) => POOL[(week.index + i * 3) % POOL.length]);

  const bounties: Bounty[] = chosen.map((rule) => {
    const totals = new Map<number, number>();
    const finishers: Fighter[] = [];
    for (const { match, player } of log) {
      const before = totals.get(player.id) ?? 0;
      const after = before + rule.gain(match);
      totals.set(player.id, after);
      if (before < rule.need && after >= rule.need) finishers.push(toFighter(player));
    }
    return {
      title: rule.title,
      how: rule.how,
      need: rule.need,
      have: viewerId === null ? 0 : (totals.get(viewerId) ?? 0),
      finishers,
    };
  });
  return { bounties, endsAt: week.end };
}
