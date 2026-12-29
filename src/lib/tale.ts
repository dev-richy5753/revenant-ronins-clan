import type { Tale } from "@/components/duel-form";
import type { CurrentUser } from "./auth";
import { getOpponents, getRoster, getStandings, toFighter } from "./queries";

/** Everyone's all-time numbers, for the side-by-side on the duel form. */
export async function getDuelists(user: CurrentUser) {
  const [opponents, standings, roster] = await Promise.all([
    getOpponents(user.id),
    getStandings({ span: "all" }),
    getRoster(),
  ]);
  const record = new Map(standings.map((s) => [s.id, s]));
  const rating = new Map(roster.map((r) => [r.id, r.rr]));
  const tale = (id: number): Tale => {
    const s = record.get(id);
    return {
      rr: rating.get(id) ?? 0,
      kd: s?.kd ?? 0,
      winRate: s?.winRate ?? 0,
      played: s?.played ?? 0,
    };
  };
  return {
    me: { ...toFighter(user), tale: tale(user.id) },
    opponents: opponents.map((o) => ({ ...o, tale: tale(o.id) })),
  };
}
