import { MATCH_KINDS } from "@/lib/codm";
import { signed, timeAgo } from "@/lib/format";
import type { MatchEntry } from "@/lib/queries";
import { ordinal } from "@/lib/scoring";
import { Crest } from "./crest";
import { CutLink } from "./cut";
import { DeleteButton } from "./form";
import { Icon } from "./icon";

export function MatchRow({
  match,
  editable,
  showPlayer = true,
}: {
  match: MatchEntry;
  editable: boolean;
  showPlayer?: boolean;
}) {
  const br = match.mode === "BR";
  const topTen = br && !match.won && (match.placement ?? 100) <= 10;
  const kind = MATCH_KINDS.find((k) => k.value === match.kind)?.label;
  return (
    <li
      id={`match-${match.id}`}
      className="grid grid-cols-[3.6rem_1fr_auto] items-center gap-x-4 gap-y-2 border-b border-seam py-4 md:grid-cols-[4.4rem_1.5fr_1fr_1.1fr_6rem_auto] md:gap-x-6"
    >
      <span
        className={`grid h-12 place-items-center font-display text-lg leading-none md:h-14 md:text-xl ${
          match.won
            ? "glow-box bg-white text-black"
            : topTen
              ? "border border-white text-white"
              : "border border-dashed border-[#6b6b6b] text-ash"
        }`}
      >
        {br ? ordinal(match.placement ?? 100) : match.won ? "Win" : "Loss"}
      </span>

      <div className="min-w-0">
        <p className="truncate font-bold text-white">{match.map}</p>
        <p className="truncate text-sm text-ash">
          {br ? `Battle Royale, ${match.gameMode.toLowerCase()}` : match.gameMode}
          {match.kind === "RANKED" ? "" : ` · ${kind}`}
          {match.mvp ? <span className="font-bold text-white"> · MVP</span> : null}
        </p>
      </div>

      <p className="num order-4 col-start-2 text-sm md:order-none md:col-start-auto md:text-base">
        <span className="font-bold text-white">
          {match.kills} / {match.deaths} / {match.assists}
        </span>
        <span className="ml-2 text-sm text-ash md:ml-0 md:block">
          {(match.kills / Math.max(1, match.deaths)).toFixed(2)} K/D
        </span>
      </p>

      <div className="order-5 col-start-2 flex min-w-0 flex-wrap items-center gap-x-3 text-sm text-ash md:order-none md:col-start-auto md:block">
        {showPlayer ? (
          <CutLink
            href={`/players/${match.player.username}`}
            className="inline-flex max-w-full items-center gap-2 font-semibold text-white hover:underline"
          >
            <Crest crest={match.player.crest} size={24} />
            <span className="truncate">{match.player.name}</span>
          </CutLink>
        ) : null}
        <span className="shrink-0">{timeAgo(match.playedAt)}</span>
      </div>

      <p className="num text-right font-display text-xl text-white md:text-2xl">
        {signed(match.points)}
        <span className="sr-only"> RR</span>
      </p>

      <div className="order-4 col-start-3 row-span-2 row-start-2 flex justify-end gap-2 self-end empty:hidden md:order-none md:col-start-auto md:row-span-1 md:row-start-auto md:w-[13.5rem] md:self-center">
        {editable ? (
          <>
            <CutLink href={`/matches/${match.id}/edit`} className="btn btn-sm">
              <Icon name="edit" size={16} />
              <span className="max-md:sr-only">Edit</span>
            </CutLink>
            <DeleteButton
              url={`/api/matches/${match.id}`}
              noun="match"
              compact
              consequence={
                match.points > 0
                  ? `It comes off the record, along with the ${match.points} RR it earned. This can't be undone.`
                  : match.points < 0
                    ? `It comes off the record, and the ${-match.points} RR it cost comes back. This can't be undone.`
                    : "It comes off the record. This can't be undone."
              }
              target={`match-${match.id}`}
            />
          </>
        ) : null}
      </div>

      {match.notes ? (
        <p className="order-7 col-span-3 col-start-1 text-sm text-ash md:col-span-4 md:col-start-2">
          {match.notes}
        </p>
      ) : null}
    </li>
  );
}
