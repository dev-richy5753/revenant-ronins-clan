import Image from "next/image";
import type { CSSProperties } from "react";
import { Banner } from "@/components/banner";
import { Crest } from "@/components/crest";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { Hero } from "@/components/hero";
import { Icon } from "@/components/icon";
import { RsvpButton } from "@/components/rsvp-button";
import { Countdown, LocalTime } from "@/components/time";
import { getCurrentUser } from "@/lib/auth";
import { MODE_NAME, type Mode } from "@/lib/codm";
import { plural } from "@/lib/format";
import {
  getAnnouncements,
  getClan,
  getClanNumbers,
  getHeadlineStandings,
  getRoster,
  getScrims,
  type RosterEntry,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, numbers, board, roster, upcoming, clan, notices] = await Promise.all([
    getCurrentUser(),
    getClanNumbers(),
    getHeadlineStandings(),
    getRoster(),
    getScrims({ when: "upcoming", limit: 4 }),
    getClan(),
    getAnnouncements(2),
  ]);
  // Anything the administrator typed replaces the computed defaults.
  const stats = clan?.statsOverride ?? {};
  const shown = {
    total: stats.total ?? numbers.total,
    t1: stats.t1 ?? numbers.t1,
    mp: stats.mp ?? numbers.mp,
    br: stats.br ?? numbers.br,
    matches: numbers.matchesThisSeason,
  };
  // Featured banners come from the admin panel, in the order given. Names are
  // de-duplicated so nobody hangs twice.
  const wanted = [...new Set((clan?.featured ?? []).map((n) => n.toLowerCase()))];
  const featured = wanted.length
    ? wanted
        .map((name) => roster.find((f) => f.username.toLowerCase() === name))
        .filter((f): f is (typeof roster)[number] => Boolean(f))
    : roster.filter((f) => f.tier === "T1");
  const next = upcoming.find((s) => s.status !== "CANCELLED");
  const top = board.rows.slice(0, 5);
  const best = Math.max(1, top[0]?.rr ?? 1);
  const starters = featured;
  const requirements = clan?.requirements.split("\n").filter(Boolean) ?? [];

  return (
    <>
      <Hero
        image={clan?.heroImage ?? undefined}
        left={
          <dl className="space-y-4">
            {[
              [shown.total, shown.total === 1 ? "fighter" : "fighters"],
              [shown.t1, "on T1"],
              [shown.matches, "matches this season"],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="font-semibold">{label}</dt>
                <dd className="num font-display text-[clamp(1.8rem,3.4vw,3.2rem)] leading-none">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        }
        right={
          <>
            {clan?.intro ? (
              // Written in the admin panel: one paragraph, sized for the screen.
              <p className="text-[0.98rem] leading-snug font-medium wide:text-[1.05rem]">
                {clan.intro}
              </p>
            ) : (
              <>
                <p className="leading-snug font-medium wide:hidden">
                  Call of Duty: Mobile clan. MP and BR mains.
                </p>
                <p className="hidden text-[1.05rem] leading-snug font-medium wide:block">
                  A Call of Duty: Mobile clan. Multiplayer and Battle Royale mains, a T1 line-up,
                  and one leaderboard that settles everything.
                </p>
              </>
            )}
            <div className="mt-4 flex flex-wrap gap-3 wide:mt-5 wide:justify-end">
              <CutLink href={user ? "/matches/new" : "/join"} className="btn btn-lit">
                {user ? "Log a match" : "Join the clan"}
              </CutLink>
              <CutLink href="/leaderboard" className="btn">
                Leaderboard
              </CutLink>
            </div>
          </>
        }
      />

      {/* Standings: size and light both fall away with rank. */}
      <section className="gutter mx-auto max-w-[100rem] pt-24 pb-20 md:pt-36">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <CutTitle as="h2" className="text-[clamp(2.1rem,5.2vw,4.4rem)]">
            {top.length === 0
              ? "The board is empty"
              : board.span === "season"
                ? "Leading this season"
                : "Leading all time"}
          </CutTitle>
          <CutLink href="/leaderboard" className="link">
            Full leaderboard
          </CutLink>
        </div>
        {top.length ? (
          <ol className="mt-12">
            {top.map((f, i) => {
              const v = Math.round(255 - i * 27);
              const size = [8.6, 6.4, 5, 4, 3.3][i];
              return (
                <li key={f.id} style={{ "--i": i * 2, color: `rgb(${v} ${v} ${v})` } as CSSProperties}>
                  <CutLink
                    href={`/players/${f.username}`}
                    className="group flex items-center gap-[2.2vw] pt-[1.4vw] pb-[0.9vw] transition-colors duration-300 hover:text-white"
                  >
                    <span className="num w-[1.4em] shrink-0 text-lg font-bold">{i + 1}</span>
                    <span
                      className={`-my-[0.12em] min-w-0 truncate py-[0.06em] font-display leading-[1.3] transition-transform duration-500 ease-strike group-hover:translate-x-3 ${i === 0 ? "glow" : ""}`}
                      style={{ fontSize: `clamp(${1.35 + (5 - i) * 0.17}rem, ${size}vw, ${size * 0.95}rem)` }}
                    >
                      {f.name}
                    </span>
                    <Crest
                      crest={f.crest}
                      size={`clamp(1.6rem, ${size * 0.72}vw, 5.5rem)`}
                      className="hidden transition-transform duration-700 ease-strike group-hover:rotate-90 sm:block"
                    />
                    <span className="ml-auto text-right">
                      <span className="num block font-display text-[clamp(1.2rem,2.6vw,2.4rem)] leading-none">
                        {f.rr}
                      </span>
                      <span className="text-sm">{f.main} main</span>
                    </span>
                  </CutLink>
                  <div className="tube-bar" style={{ width: `${Math.max(6, (f.rr / best) * 100)}%` }} />
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="mt-10">
            <p className="max-w-[46ch] text-lg">
              Nobody has logged a match yet, so the first one takes the lead.
            </p>
            <CutLink href={user ? "/matches/new" : "/join"} className="btn btn-lit mt-6">
              {user ? "Log the first match" : "Join and take it"}
            </CutLink>
          </div>
        )}
      </section>

      {/* Two divisions, back to back. */}
      <section className="divide md:min-h-[48rem]" aria-label="Divisions">
        <div className="divide-light" />
        <div className="relative grid min-h-[inherit] md:grid-cols-2">
          <Division mode="MP" count={shown.mp} roster={roster} />
          <Division mode="BR" count={shown.br} roster={roster} />
        </div>
        <div className="divide-line pointer-events-none" />
      </section>

      {notices.length ? (
        <section aria-label="Announcements" className="border-y border-seam bg-coal">
          <ul className="gutter mx-auto flex max-w-[100rem] flex-col gap-4 py-7 md:flex-row md:items-center md:gap-10">
            {notices.map((notice) => (
              <li key={notice.id} className="min-w-0 flex-1">
                <p className="font-display text-lg text-white">
                  {notice.pinned ? "◆ " : ""}
                  {notice.title}
                </p>
                <p className="mt-1 line-clamp-2">{notice.body}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {clan?.promoTitle ? (
        <section className="gutter mx-auto max-w-[100rem] py-16 md:py-24">
          <div className="grid items-center gap-8 border border-white p-7 shadow-[0_0_50px_rgb(255_255_255/.14)] md:grid-cols-[1.4fr_1fr] md:p-12">
            <div>
              <h2 className="font-display text-[clamp(1.8rem,4vw,3.2rem)] leading-tight text-white">
                {clan.promoTitle}
              </h2>
              {clan.promoBody ? (
                <p className="mt-4 max-w-[54ch] text-lg whitespace-pre-line">{clan.promoBody}</p>
              ) : null}
            </div>
            <div className="md:justify-self-end">
              {clan.promoHref && clan.promoCta ? (
                /^https?:\/\//.test(clan.promoHref) ? (
                  <a href={clan.promoHref} className="btn btn-lit" rel="noreferrer" target="_blank">
                    {clan.promoCta}
                  </a>
                ) : (
                  <CutLink href={clan.promoHref} className="btn btn-lit">
                    {clan.promoCta}
                  </CutLink>
                )
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* The featured line-up hangs as war banners. */}
      {starters.length ? (
        <section className="overflow-hidden pt-24 md:pt-32" aria-labelledby="t1">
          <div className="gutter mx-auto flex max-w-[100rem] flex-wrap items-end justify-between gap-6">
            <div id="t1">
              <CutTitle as="h2" className="text-[clamp(2.1rem,5.2vw,4.4rem)]">
                The T1 line-up
              </CutTitle>
            </div>
            <p className="max-w-[40ch] text-ash">
              Picked by the clan&apos;s leadership for scrims and tournaments. Play well enough and
              one of these gets your name on it.
            </p>
          </div>
          <div className="glow-box mt-14 h-[3px] bg-white" />
          <div className="rise gutter mx-auto flex max-w-[100rem] gap-7 overflow-x-auto pt-0 pb-16 md:justify-around">
            {starters.map((f, i) => (
              <Banner key={f.id} fighter={f} index={i} footer={[f.playRole ?? `${f.main} main`, `${f.rr} RR`]} />
            ))}
          </div>
        </section>
      ) : null}

      {next ? (
        <section className="border-y border-seam bg-coal">
          <div className="gutter mx-auto grid max-w-[100rem] items-center gap-10 py-14 md:grid-cols-[1.2fr_1fr] md:py-20">
            <div>
              <p className="text-ash">
                Next up, <LocalTime iso={next.startsAt.toISOString()} />
              </p>
              <h2 className="mt-2 font-display text-[clamp(1.7rem,3.6vw,3.1rem)] leading-[1.08] text-white">
                <CutLink href={`/scrims/${next.id}`} className="hover:underline">
                  {next.title}
                  {next.opponent ? ` vs ${next.opponent}` : ""}
                </CutLink>
              </h2>
              <p className="mt-3">
                {MODE_NAME[next.mode]}
                {next.format ? `. ${next.format}.` : "."}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <RsvpButton
                  scrimId={next.id}
                  going={next.going.some((g) => g.id === user?.id)}
                  full={next.going.length >= next.slots}
                  signedIn={Boolean(user)}
                />
                <span className="flex items-center">
                  {next.going.slice(0, 6).map((g) => (
                    <Crest key={g.id} crest={g.crest} size={30} className="mr-1.5 text-white" />
                  ))}
                  <span className="ml-2 text-ash">
                    {next.going.length} of {next.slots} in
                  </span>
                </span>
              </div>
            </div>
            <Countdown
              iso={next.startsAt.toISOString()}
              className="text-[clamp(2.1rem,6vw,5rem)] md:justify-end"
            />
          </div>
        </section>
      ) : null}

      <section className="relative overflow-hidden">
        <Image
          src="/art/five.webp"
          alt="Five masked ronin standing shoulder to shoulder with rifles and a katana"
          width={1920}
          height={1080}
          sizes="100vw"
          className="mx-auto w-full max-w-[100rem] [mask-image:linear-gradient(to_bottom,#000_52%,transparent_96%)]"
        />
        <div className="gutter relative mx-auto -mt-[7vw] grid max-w-[100rem] gap-12 pb-24 md:-mt-[13vw] md:grid-cols-[1.25fr_1fr] md:pb-32">
          <div>
            <p className="glow font-display text-[clamp(2rem,5vw,4.4rem)] leading-[1.02] text-white">
              {clan?.motto}
            </p>
            <p className="mt-6 max-w-[60ch] text-lg">{clan?.about}</p>
            <CutLink href="/clan" className="link mt-6 inline-block">
              More about the clan
            </CutLink>
          </div>
          <div className="self-end border border-seam bg-black p-6 md:p-8">
            <h2 className="font-display text-2xl text-white">
              {clan?.recruiting ? "Recruiting now" : "Recruiting is closed"}
            </h2>
            <ul className="mt-4 space-y-2.5">
              {requirements.map((line) => (
                <li key={line} className="flex gap-3">
                  <Icon name="check" size={18} className="mt-1 text-white" />
                  {line}
                </li>
              ))}
            </ul>
            {user ? null : (
              <CutLink href="/join" className="btn btn-lit mt-7 w-full">
                Create your account
              </CutLink>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function Division({ mode, count, roster }: { mode: Mode; count: number; roster: RosterEntry[] }) {
  const mp = mode === "MP";
  const lead = roster.find((f) => f.main === mode && f.rr > 0);
  return (
    <div
      className={`relative flex flex-col md:overflow-hidden ${mp ? "side-mp text-black [--crest-bg:#fff]" : "side-br justify-end text-white md:items-end md:text-right"}`}
    >
      <Image
        src={mp ? "/art/mp.webp" : "/art/br.webp"}
        alt={
          mp
            ? "A ronin sprinting and firing a submachine gun"
            : "A ronin sniper kneeling on a ridge as parachutes fall behind"
        }
        width={1500}
        height={992}
        sizes="(min-width: 48rem) 60vw, 120vw"
        className={
          mp
            ? "order-2 -mt-6 -ml-[6%] w-[112%] max-w-none invert md:absolute md:bottom-[5%] md:left-[-9%] md:m-0 md:w-[104%]"
            : "mt-10 -mb-8 -ml-[6%] w-[112%] max-w-none md:absolute md:top-[1%] md:right-[-6%] md:m-0 md:w-[104%]"
        }
      />
      <div className="gutter relative py-10 md:py-12">
        <h2 className="font-display text-[clamp(2.1rem,4.6vw,4.2rem)] leading-[0.98]">
          {MODE_NAME[mode]}
        </h2>
        <p className={`mt-3 max-w-[34ch] font-medium ${mp ? "" : "md:ml-auto"}`}>
          {mp
            ? "Hardpoint, Search & Destroy, Control. Rotations called, spawns held, hills broken."
            : "Isolated, Krai, Rebirth Island, Verdansk. Squads that rotate early and finish fights."}
        </p>
        <p className="mt-3">
          <CutLink
            href={`/roster?main=${mode.toLowerCase()}`}
            className="font-bold underline decoration-2 underline-offset-4 hover:no-underline"
          >
            {plural(count, `${mode} main`)}
          </CutLink>
          {lead ? `, led by ${lead.name}` : ""}
        </p>
      </div>
    </div>
  );
}
