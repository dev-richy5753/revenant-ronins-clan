import { scoreMatch } from "./scoring";
import type { MatchInput } from "./validators";

/** Turns validated form input into a database row, with RR worked out here. */
export function toMatchRow(input: MatchInput) {
  const isBr = input.mode === "BR";
  const placement = isBr ? input.placement : null;
  const won = isBr ? placement === 1 : input.won;
  const { total } = scoreMatch({ ...input, won, placement });
  return {
    mode: input.mode,
    gameMode: input.gameMode,
    map: input.map,
    kind: input.kind,
    won,
    placement,
    kills: input.kills,
    deaths: input.deaths,
    assists: input.assists,
    mvp: input.mvp,
    notes: input.notes,
    playedAt: new Date(input.playedAt),
    points: total,
  };
}
