import type { Metadata } from "next";
import { Bounties } from "@/components/bounties";
import { Crest } from "@/components/crest";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { Leaderboard, type BoardFilter } from "@/components/leaderboard";
import { SampleNote } from "@/components/tags";
import { getCurrentUser } from "@/lib/auth";
import { monthName, one } from "@/lib/format";
import {
  getChampions,
  getStandings,
  type SortKey,
  type Span,
  type Standing,
} from "@/lib/queries";
import { ordinal } from "@/lib/scoring";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "Every Revenant Ronin, ranked by what they actually did.",
};

const pick = <T extends string>(value: string | undefined, allowed: readonly T[], fallback: T) =>
  allowed.find((a) => a === value) ?? fallback;

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const params = await searchParams;
  const filter: BoardFilter = {
    mode: pick(one(params.mode), ["all", "mp", "br"] as const, "all"),
    span: pick<Span>(one(params.when), ["week", "season", "all"], "season"),
    sort: pick<SortKey>(one(params.by), ["rr", "kd", "win", "kills"], "rr"),
  };
  const [user, rows, champions] = await Promise.all([
    getCurrentUser(),
    getStandings({
      mode: filter.mode === "all" ? null : filter.mode === "mp" ? "MP" : "BR",
      span: filter.span,
      sort: filter.sort,
    }),
    getChampions(4),
  ]);

  return (
    <div className="gutter mx-auto max-w-[100rem] pt-10 pb-24 md:pt-20">
      <div className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <CutTitle>Leaderboard</CutTitle>
          <p className="mt-6 max-w-[56ch] text-lg">
            {monthName(new Date())} season. Ronin Rating comes from logged matches and duels, and
            it resets on the 1st.{" "}
            <CutLink href="/clan#rating" className="link">
              How RR works
            </CutLink>
          </p>
        </div>
        <div className={user ? "" : "max-lg:hidden"}>
          <Chase rows={rows} viewerId={user?.id ?? null} sort={filter.sort} />
        </div>
      </div>

      <div className="mt-8 md:mt-12">
        <Leaderboard rows={rows} filter={filter} viewerId={user?.id ?? null} />
      </div>
      {user ? null : (
        <div className="mt-10 lg:hidden">
          <Chase rows={rows} viewerId={null} sort={filter.sort} />
        </div>
      )}
      {rows.some((r) => r.isSample) ? <SampleNote leader={user?.role === "leader"} /> : null}

      <div className="mt-20">
        <Bounties viewerId={user?.id ?? null} />
      </div>

      {champions.length ? (
        <section className="mt-20">
          <h2 className="font-display text-2xl text-white md:text-3xl">Past champions</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {champions.map((c) => (
              <li key={c.season.toISOString()} className="border border-seam">
                <CutLink
                  href={`/players/${c.fighter.username}`}
                  className="group flex items-center gap-4 p-5 text-white transition-colors hover:bg-white hover:text-black hover:[--crest-bg:#fff]"
                >
                  <Crest crest={c.fighter.crest} size={56} />
                  <span>
                    <span className="block text-sm opacity-75">
                      {monthName(c.season)} {c.season.getUTCFullYear()}
                    </span>
                    <span className="block text-xl font-bold">{c.fighter.name}</span>
                    <span className="num text-sm">{c.rr} RR</span>
                  </span>
                </CutLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** Tells the viewer who's next and what it takes to pass them. */
function Chase({
  rows,
  viewerId,
  sort,
}: {
  rows: Standing[];
  viewerId: number | null;
  sort: SortKey;
}) {
  if (viewerId === null) {
    return (
      <div className="border-l-2 border-white pl-5">
        <p className="text-lg font-semibold text-white">Your name isn&apos;t up here.</p>
        <p className="mt-1">A username and a password is all it takes to change that.</p>
        <CutLink href="/join" className="btn btn-lit btn-sm mt-4">
          Join the clan
        </CutLink>
      </div>
    );
  }
  const me = rows.find((r) => r.id === viewerId);
  if (!me) {
    return (
      <div className="border-l-2 border-white pl-5">
        <p className="text-lg font-semibold text-white">You&apos;re not on this board yet.</p>
        <p className="mt-1">Log one match that fits these filters and you are.</p>
        <CutLink href="/matches/new" className="btn btn-lit btn-sm mt-4">
          Log a match
        </CutLink>
      </div>
    );
  }
  const ahead = rows[me.rank - 2];
  const gap = ahead ? ahead.rr - me.rr + 1 : 0;
  return (
    <div className="border-l-2 border-white pl-5">
      <p className="font-display text-3xl leading-tight text-white">You&apos;re {ordinal(me.rank)}</p>
      <p className="mt-1.5 text-lg">
        {!ahead
          ? "Top of the board. Everyone below is coming for it."
          : sort === "rr"
            ? `${gap} RR passes ${ahead.name}. ${gap <= 45 ? "One good match does it." : `About ${Math.ceil(gap / 40)} good matches.`}`
            : `${ahead.name} is the next one to catch.`}
      </p>
    </div>
  );
}
