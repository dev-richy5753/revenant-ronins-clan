import type { CurrentUser } from "@/lib/auth";
import { duelPowers } from "@/lib/duel-rules";
import { timeAgo } from "@/lib/format";
import type { DuelEntry, Fighter } from "@/lib/queries";
import { Crest } from "./crest";
import { CutLink } from "./cut";
import { DuelActions } from "./duel-actions";

const STATE: Record<DuelEntry["status"], string> = {
  PENDING: "Waiting for an answer",
  ACCEPTED: "Accepted. Not played yet",
  REPORTED: "Score reported. Needs confirming",
  SETTLED: "Settled",
  DECLINED: "Declined",
};

export function DuelRow({ duel, viewer }: { duel: DuelEntry; viewer: CurrentUser | null }) {
  const can = duelPowers(duel, viewer);
  const scored = duel.challengerScore !== null && duel.opponentScore !== null;
  const settled = duel.status === "SETTLED";
  const dim = (side: Fighter) => settled && duel.winnerId !== side.id;
  return (
    <li
      id={`duel-${duel.id}`}
      className={`border-b border-seam py-6 ${duel.status === "DECLINED" ? "opacity-60" : ""}`}
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-8">
        <Side fighter={duel.challenger} dim={dim(duel.challenger)} />
        <div className="min-w-[5.4rem] text-center">
          {scored ? (
            <p className="num font-display text-2xl leading-none whitespace-nowrap text-white md:text-4xl">
              <span className={dim(duel.challenger) ? "text-[#8a8a8a]" : "glow"}>
                {duel.challengerScore}
              </span>
              <span className="mx-1.5 text-[#8a8a8a] md:mx-3">:</span>
              <span className={dim(duel.opponent) ? "text-[#8a8a8a]" : "glow"}>
                {duel.opponentScore}
              </span>
            </p>
          ) : (
            <span
              role="img"
              aria-label="against"
              className="glow-box mx-auto block h-12 w-[2px] rotate-[24deg] bg-white"
            />
          )}
        </div>
        <Side fighter={duel.opponent} dim={dim(duel.opponent)} right />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-sm text-ash">
          <span className="num font-bold text-white">{duel.stake} RR</span> on the line. {duel.rules},{" "}
          {duel.map}. {STATE[duel.status]}, {timeAgo(duel.settledAt ?? duel.createdAt)}.
          {duel.message ? <span className="block text-bone">“{duel.message}”</span> : null}
        </p>
        <DuelActions
          id={duel.id}
          can={can}
          pending={duel.status === "PENDING"}
          challenger={duel.challenger.name}
          opponent={duel.opponent.name}
        />
      </div>
    </li>
  );
}

function Side({ fighter, right, dim }: { fighter: Fighter; right?: boolean; dim?: boolean }) {
  return (
    <CutLink
      href={`/players/${fighter.username}`}
      className={`flex min-w-0 flex-col items-center gap-2 text-center md:gap-5 ${right ? "md:flex-row-reverse md:text-right" : "md:flex-row md:text-left"} ${
        dim ? "text-[#8a8a8a]" : "text-white"
      } hover:text-white`}
    >
      <Crest crest={fighter.crest} size={56} className="max-md:size-12" />
      <span className="max-w-full truncate font-display text-sm leading-[1.3] md:text-2xl">{fighter.name}</span>
    </CutLink>
  );
}
