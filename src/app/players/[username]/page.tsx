import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BannerCloth } from "@/components/banner";
import { Crest } from "@/components/crest";
import { CutLink } from "@/components/cut";
import { NameTitle } from "@/components/cut-title";
import { GradeBar } from "@/components/grade-bar";
import { Icon } from "@/components/icon";
import { LoadoutCard } from "@/components/loadout-card";
import { MatchRow } from "@/components/match-row";
import { RatingChart } from "@/components/rating-chart";
import { TierTag } from "@/components/tags";
import { canManage, getCurrentUser } from "@/lib/auth";
import { MODE_NAME, ROLE_NAME, type Mode } from "@/lib/codm";
import { displayName } from "@/lib/format";
import { medalsFor } from "@/lib/medals";
import {
  getLoadouts,
  getMatches,
  getPlayerRecord,
  getUserByName,
  toFighter,
  type Totals,
} from "@/lib/queries";

const load = cache(async (raw: string) => getUserByName(decodeURIComponent(raw)));

export async function generateMetadata({
  params,
}: PageProps<"/players/[username]">): Promise<Metadata> {
  const player = await load((await params).username);
  return { title: player ? displayName(player) : "Fighter" };
}

export default async function PlayerPage({ params }: PageProps<"/players/[username]">) {
  const player = await load((await params).username);
  if (!player) notFound();
  const viewer = await getCurrentUser();
  const [record, recent, builds] = await Promise.all([
    getPlayerRecord(player.id),
    getMatches({ userId: player.id, limit: 8 }),
    getLoadouts({ userId: player.id, viewerId: viewer?.id }),
  ]);
  const fighter = toFighter(player);
  const medals = medalsFor(record);
  const earned = medals.filter((m) => m.have >= m.need).length;
  const me = viewer?.id === player.id;

  const facts = [
    ["Role", player.playRole],
    ["Weapon", player.weapon],
    ["In-game rank", player.codmRank],
    // A UID lets strangers send friend requests, so only members see it.
    ["CODM UID", viewer ? player.codmUid : null],
    [
      "Duels",
      record.duelWins + record.duelLosses > 0
        ? `${record.duelWins} won, ${record.duelLosses} lost`
        : null,
    ],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <article className="pb-24">
      <div className="relative">
        <div className="glow-box absolute inset-x-0 top-0 h-[3px] bg-white" />
        <div className="gutter mx-auto grid max-w-[100rem] gap-x-16 md:grid-cols-[auto_minmax(0,1fr)]">
          <div className="banner hidden w-[11rem] md:block">
            <BannerCloth
              name={fighter.name}
              crest={fighter.crest}
              footer={[`${player.main} main`, `${record.rr} RR`]}
            />
          </div>
          <div className="min-w-0 pt-12 md:pt-20">
            {player.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={player.avatar}
                alt=""
                className="mb-6 size-24 border border-white object-cover md:hidden"
              />
            ) : (
              <Crest crest={fighter.crest} size={88} className="mb-6 text-white md:hidden" />
            )}
            <NameTitle name={fighter.name} />
            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-lg text-white">
              <TierTag tier={player.tier} className="!text-base" />
              <span className="font-semibold">{MODE_NAME[player.main]} main</span>
              {player.role === "member" ? null : <span>{ROLE_NAME[player.role]}</span>}
              {fighter.name === player.username ? null : (
                <span className="text-ash">@{player.username}</span>
              )}
              {player.isSample ? <span className="text-ash">Sample fighter</span> : null}
            </div>
            {player.bio ? (
              <p className="mt-5 max-w-[44ch] text-xl leading-snug text-white">{player.bio}</p>
            ) : null}
            <div className="mt-7 flex flex-wrap gap-3">
              {me ? (
                <CutLink href="/settings" className="btn btn-lit">
                  <Icon name="edit" size={18} />
                  Edit profile
                </CutLink>
              ) : (
                <CutLink href={`/duels/new?vs=${player.username}`} className="btn btn-lit">
                  <Icon name="swords" size={18} />
                  Challenge
                </CutLink>
              )}
            </div>
            <div className="mt-10 max-w-[44rem]">
              <GradeBar rr={record.rr} />
            </div>
            {facts.length ? (
              <dl className="num mt-8 flex flex-wrap gap-x-10 gap-y-4">
                {facts.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-ash">{label}</dt>
                    <dd className="font-bold text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </div>
      </div>

      <section className="divide mt-16 border-y border-white md:mt-20" aria-label="Record by mode">
        <div className="divide-light" />
        <div className="relative grid md:grid-cols-2">
          <ModeRecord mode="MP" totals={record.totals.MP} />
          <ModeRecord mode="BR" totals={record.totals.BR} />
        </div>
        <div className="divide-line pointer-events-none" />
      </section>

      <div className="gutter mx-auto max-w-[100rem]">
        <section className="mt-20">
          <h2 className="font-display text-3xl text-white md:text-4xl">Rating</h2>
          <div className="mt-8">
            <RatingChart history={record.history} />
          </div>
        </section>

        <section className="mt-20">
          <h2 className="font-display text-3xl text-white md:text-4xl">
            {earned} of {medals.length} medals
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-3 lg:grid-cols-5">
            {medals.map((m) => {
              const lit = m.have >= m.need;
              return (
                <li key={m.name} className={lit ? "text-white" : "text-[#8a8a8a]"}>
                  <Crest
                    crest={m.crest}
                    size={76}
                    className={
                      lit
                        ? "drop-shadow-[0_0_12px_rgb(255_255_255/.55)]"
                        : "opacity-45"
                    }
                  />
                  <p className="mt-3 font-bold">{m.name}</p>
                  <p className="num text-sm text-ash">
                    {m.how}
                    {!lit && m.need > 1 ? `. ${Math.min(m.have, m.need)} so far` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-20">
          <h2 className="font-display text-3xl text-white md:text-4xl">Recent matches</h2>
          {recent.rows.length ? (
            <ul className="mt-6 border-t border-seam">
              {recent.rows.map((m) => (
                <MatchRow
                  key={m.id}
                  match={m}
                  editable={canManage(viewer, m.userId)}
                  showPlayer={false}
                />
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-ash">
              {me ? "Nothing yet. Your first match goes here." : "Nothing logged yet."}
            </p>
          )}
        </section>

        {builds.length ? (
          <section className="mt-20">
            <h2 className="font-display text-3xl text-white md:text-4xl">Loadouts</h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {builds.map((b) => (
                <LoadoutCard key={b.id} loadout={b} signedIn={Boolean(viewer)} />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}

function ModeRecord({ mode, totals: t }: { mode: Mode; totals: Totals }) {
  const mp = mode === "MP";
  const share = (n: number) => `${Math.round((n / Math.max(1, t.played)) * 100)}%`;
  const stats = mp
    ? [
        ["Win rate", share(t.wins)],
        ["Matches", t.played],
        ["Best game", `${t.bestKills} kills`],
        ["MVPs", t.mvps],
      ]
    : [
        ["Wins", t.wins],
        ["Top ten", share(t.topTens)],
        ["Matches", t.played],
        ["Best game", `${t.bestKills} kills`],
      ];
  return (
    <div
      className={`gutter relative py-12 md:py-16 ${mp ? "side-mp text-black" : "side-br text-white md:text-right"}`}
    >
      <h2 className="text-lg font-bold">{MODE_NAME[mode]}</h2>
      {t.played ? (
        <>
          <p className="num mt-2 font-display text-[clamp(3.4rem,8vw,7rem)] leading-none">
            {(t.kills / Math.max(1, t.deaths)).toFixed(2)}
            <span className="ml-3 font-sans text-lg font-semibold">K/D</span>
          </p>
          <dl className={`num mt-7 flex flex-wrap gap-x-9 gap-y-3 ${mp ? "" : "md:justify-end"}`}>
            {stats.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm">{label}</dt>
                <dd className="text-lg font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="mt-3 font-medium">No {MODE_NAME[mode]} matches logged.</p>
      )}
    </div>
  );
}
