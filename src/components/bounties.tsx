import { getBounties } from "@/lib/bounties";
import { timeAgo } from "@/lib/format";
import { Crest } from "./crest";
import { CutLink } from "./cut";

export async function Bounties({ viewerId }: { viewerId: number | null }) {
  const { bounties, endsAt } = await getBounties(viewerId);
  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-display text-2xl text-white md:text-3xl">This week&apos;s bounties</h2>
        <p className="text-ash">New ones {timeAgo(endsAt)}</p>
      </div>
      <ul className="mt-5 grid gap-3 md:grid-cols-3">
        {bounties.map((b) => {
          const done = b.have >= b.need;
          const first = b.finishers[0];
          return (
            <li
              key={b.title}
              className={`flex flex-col border p-5 ${
                done
                  ? "glow-box border-white bg-white text-black [--crest-bg:#fff]"
                  : "border-seam bg-black text-white"
              }`}
            >
              <h3 className="font-display text-xl leading-tight">{b.title}</h3>
              <p className={`mt-1 ${done ? "font-medium" : "text-bone"}`}>{b.how}</p>
              {viewerId === null ? null : (
                <div className="mt-5">
                  <div
                    className="h-2 border border-current"
                    role="progressbar"
                    aria-label={b.title}
                    aria-valuemin={0}
                    aria-valuemax={b.need}
                    aria-valuenow={Math.min(b.have, b.need)}
                  >
                    <div
                      className="tube-bar !h-full"
                      style={{ width: `${Math.min(100, (b.have / b.need) * 100)}%` }}
                    />
                  </div>
                  <p className="num mt-2 text-sm font-semibold">
                    {done ? "Done" : `${b.have} of ${b.need}`}
                  </p>
                </div>
              )}
              <div className="mt-auto pt-5 text-sm">
                {first ? (
                  <CutLink
                    href={`/players/${first.username}`}
                    className="inline-flex items-center gap-2 hover:underline"
                  >
                    <Crest crest={first.crest} size={26} />
                    <span>
                      <span className="font-bold">{first.name}</span> got there first
                      {b.finishers.length > 1 ? `, ${b.finishers.length} done` : ""}
                    </span>
                  </CutLink>
                ) : (
                  <span className={done ? "" : "text-ash"}>Nobody&apos;s finished it yet</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
