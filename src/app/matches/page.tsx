import type { Metadata } from "next";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { FilterLink } from "@/components/filter-link";
import { MatchRow } from "@/components/match-row";
import { canManage, getCurrentUser } from "@/lib/auth";
import { one, plural } from "@/lib/format";
import { getMatches } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Matches",
  description: "Every match the clan has logged, wins and losses.",
};

export default async function MatchesPage({ searchParams }: PageProps<"/matches">) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const mine = one(params.who) === "me" && user !== null;
  const mode = one(params.mode) === "mp" ? "MP" : one(params.mode) === "br" ? "BR" : null;
  const { rows, total, page, pages } = await getMatches({
    userId: mine ? user.id : undefined,
    mode,
    page: Number(one(params.page)) || 1,
  });

  const url = (next: { who?: "me" | "all"; mode?: string; page?: number }) => {
    const query = new URLSearchParams();
    if ((next.who ?? (mine ? "me" : "all")) === "me") query.set("who", "me");
    const m = next.mode ?? mode?.toLowerCase() ?? "";
    if (m) query.set("mode", m);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    const text = query.toString();
    return text ? `/matches?${text}` : "/matches";
  };

  return (
    <div className="gutter mx-auto max-w-[88rem] pt-12 pb-24 md:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <CutTitle>Matches</CutTitle>
        <CutLink href="/matches/new" className="btn btn-lit">
          Log a match
        </CutLink>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
        {user ? (
          <div className="flex -space-x-px" role="group" aria-label="Whose matches">
            <FilterLink href={url({ who: "all" })} active={!mine}>
              Everyone
            </FilterLink>
            <FilterLink href={url({ who: "me" })} active={mine}>
              Mine
            </FilterLink>
          </div>
        ) : null}
        <div className="flex -space-x-px" role="group" aria-label="Mode">
          <FilterLink href={url({ mode: "" })} active={mode === null}>
            All
          </FilterLink>
          <FilterLink href={url({ mode: "mp" })} active={mode === "MP"}>
            Multiplayer
          </FilterLink>
          <FilterLink href={url({ mode: "br" })} active={mode === "BR"}>
            Battle Royale
          </FilterLink>
        </div>
        <p className="num ml-auto text-ash">{plural(total, "match", "matches")}</p>
      </div>

      {rows.length ? (
        <ul className="mt-6 border-t border-seam">
          {rows.map((m) => (
            <MatchRow key={m.id} match={m} editable={canManage(user, m.userId)} />
          ))}
        </ul>
      ) : (
        <div className="mt-8 border border-dashed border-[#565656] px-6 py-16 text-center">
          <p className="font-display text-2xl text-white">
            {mine ? "You haven't logged a match" : "No matches here yet"}
          </p>
          <p className="mx-auto mt-3 max-w-[44ch]">
            It takes about twenty seconds after a game. Wins and losses both count.
          </p>
          <CutLink href="/matches/new" className="btn btn-lit mt-6">
            Log a match
          </CutLink>
        </div>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between">
          {page > 1 ? (
            <CutLink href={url({ page: page - 1 })} scroll className="btn btn-sm">
              Newer
            </CutLink>
          ) : (
            <span />
          )}
          <span className="num text-ash">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <CutLink href={url({ page: page + 1 })} className="btn btn-sm">
              Older
            </CutLink>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}
