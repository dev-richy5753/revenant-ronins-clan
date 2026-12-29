import type { Metadata } from "next";
import { Bounties } from "@/components/bounties";
import { AnnouncementList } from "@/components/announcements";
import { Crest } from "@/components/crest";
import { CutLink } from "@/components/cut";
import { NameTitle } from "@/components/cut-title";
import { DuelRow } from "@/components/duel-row";
import { DeleteButton } from "@/components/form";
import { GradeBar } from "@/components/grade-bar";
import { Icon, type IconName } from "@/components/icon";
import { MatchRow } from "@/components/match-row";
import { SignOutButton } from "@/components/sign-out-button";
import { LocalTime } from "@/components/time";
import { isStaff, requireUser, type CurrentUser } from "@/lib/auth";
import { STATUS_NAME } from "@/lib/codm";
import { duelPowers } from "@/lib/duel-rules";
import { displayName } from "@/lib/format";
import {
  getAnnouncements,
  getClanNumbers,
  getDuels,
  getLoadouts,
  getMatches,
  getPlayerRecord,
  getScrims,
  getStandings,
} from "@/lib/queries";
import { ordinal } from "@/lib/scoring";

export const metadata: Metadata = { title: "Your HQ" };

export default async function HqPage() {
  const user = await requireUser("/hq");
  const [record, board, recent, duels, scrims, builds, numbers, notices] = await Promise.all([
    getPlayerRecord(user.id),
    getStandings({ span: "season" }),
    getMatches({ userId: user.id, limit: 5 }),
    getDuels({ userId: user.id }),
    getScrims({ when: "upcoming", userId: user.id }),
    getLoadouts({ userId: user.id }),
    getClanNumbers(),
    getAnnouncements(4),
  ]);
  const me = board.find((r) => r.id === user.id);
  const ahead = me ? board[me.rank - 2] : undefined;
  const waiting = duels.filter((d) => {
    const can = duelPowers(d, user);
    return can.accept || can.confirm || can.report;
  });
  const leader = user.role === "leader";

  const steps = [
    { done: recent.total > 0, href: "/matches/new", label: "Log your first match" },
    { done: Boolean(user.bio || user.playRole), href: "/settings", label: "Fill in your profile" },
    { done: record.scrimCount > 0, href: "/scrims", label: "Take a spot in a scrim" },
    { done: duels.length > 0, href: "/duels/new", label: "Challenge someone" },
  ];
  const settling = steps.some((s) => !s.done);

  const actions: { href: string; label: string; icon: IconName }[] = [
    { href: "/matches/new", label: "Log a match", icon: "plus" },
    { href: "/duels/new", label: "Challenge someone", icon: "swords" },
    { href: "/scrims/new", label: "Call a scrim", icon: "chart" },
    { href: "/loadouts/new", label: "Post a loadout", icon: "salute" },
  ];

  return (
    <div className="gutter mx-auto max-w-[88rem] pt-12 pb-24 md:pt-20">
      <div className="flex items-start justify-between gap-8">
        <div className="min-w-0 flex-1">
          <NameTitle name={displayName(user)} max="5.6rem" />
          <p className="mt-6 max-w-[52ch] text-lg">
            {!me
              ? "You're not on this season's board yet. One match changes that."
              : !ahead
                ? `You lead the season with ${me.rr} RR. Everyone else is coming for it.`
                : `${ordinal(me.rank)} this season with ${me.rr} RR. ${ahead.rr - me.rr + 1} more passes ${ahead.name}.`}
          </p>
        </div>
        {user.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatar}
            alt=""
            className="size-[7.5rem] shrink-0 border border-white object-cover shadow-[0_0_40px_rgb(255_255_255/.3)] max-sm:hidden"
          />
        ) : (
          <Crest
            crest={{ motif: user.crestMotif, ring: user.crestRing, count: user.crestCount }}
            size={120}
            className="text-white drop-shadow-[0_0_18px_rgb(255_255_255/.45)] max-sm:hidden"
          />
        )}
      </div>

      <AccountStatus user={user} />

      <div className="mt-9 max-w-[52rem]">
        <GradeBar rr={record.rr} />
      </div>

      <dl className="num mt-8 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-seam pt-6 sm:grid-cols-4">
        {[
          ["Board position", me ? ordinal(me.rank) : "unranked"],
          ["Ronin Rating", record.rr],
          ["Matches logged", recent.total],
          ["Duels", `${record.duelWins} won, ${record.duelLosses} lost`],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-ash">{label}</dt>
            <dd className="font-display text-2xl text-white">{value}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {actions.map((a, i) => (
          <li key={a.href}>
            <CutLink
              href={a.href}
              className={`btn h-full w-full !justify-between !py-4 !text-left ${i === 0 ? "btn-lit" : ""}`}
            >
              {a.label}
              <Icon name={a.icon} size={20} />
            </CutLink>
          </li>
        ))}
      </ul>

      {leader && numbers.samples > 0 ? (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-5 bg-white p-6 text-black">
          <div>
            <h2 className="font-display text-xl">You run this clan</h2>
            <p className="mt-1 max-w-[60ch] font-medium">
              {numbers.samples} sample fighters are filling the board. Clear them when your real
              roster signs up, then set tiers and edit the clan&apos;s details.
            </p>
          </div>
          <CutLink href="/command" className="btn">
            Open Command
          </CutLink>
        </div>
      ) : null}

      {notices.length ? (
        <section className="mt-14">
          <h2 className="font-display text-2xl text-white md:text-3xl">Clan announcements</h2>
          <div className="mt-4">
            <AnnouncementList limit={4} />
          </div>
        </section>
      ) : null}

      {settling ? (
        <section className="mt-14">
          <h2 className="font-display text-2xl text-white md:text-3xl">Settle in</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => (
              <li key={s.href}>
                {s.done ? (
                  <span className="flex h-full items-center gap-3 border border-seam p-4 text-ash line-through">
                    <Icon name="check" size={18} className="text-white" />
                    {s.label}
                  </span>
                ) : (
                  <CutLink
                    href={s.href}
                    className="flex h-full items-center gap-3 border border-dashed border-[#8a8a8a] p-4 font-semibold text-white transition-colors hover:border-solid hover:border-white hover:bg-iron"
                  >
                    <span className="size-[18px] border border-current" />
                    {s.label}
                  </CutLink>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-14">
        <Bounties viewerId={user.id} />
      </div>

      {waiting.length ? (
        <section className="mt-16">
          <h2 className="font-display text-2xl text-white md:text-3xl">Duels waiting on you</h2>
          <ul className="mt-4 border-t border-white">
            {waiting.map((d) => (
              <DuelRow key={d.id} duel={d} viewer={user} />
            ))}
          </ul>
        </section>
      ) : null}

      {scrims.length ? (
        <section className="mt-16">
          <h2 className="font-display text-2xl text-white md:text-3xl">You&apos;re in</h2>
          <ul className="mt-4 border-t border-white">
            {scrims.map((s) => (
              <li key={s.id}>
                <CutLink
                  href={`/scrims/${s.id}`}
                  className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-seam py-4 hover:bg-coal"
                >
                  <span className="text-lg font-bold text-white">
                    {s.title}
                    {s.opponent ? ` vs ${s.opponent}` : ""}
                  </span>
                  <LocalTime iso={s.startsAt.toISOString()} className="num ml-auto" />
                </CutLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl text-white md:text-3xl">Your matches</h2>
          {recent.total > recent.rows.length ? (
            <CutLink href="/matches?who=me" className="link">
              All {recent.total}
            </CutLink>
          ) : null}
        </div>
        {recent.rows.length ? (
          <ul className="mt-4 border-t border-white">
            {recent.rows.map((m) => (
              <MatchRow key={m.id} match={m} editable showPlayer={false} />
            ))}
          </ul>
        ) : (
          <p className="mt-4 border border-dashed border-[#565656] px-6 py-10 text-center">
            Nothing here yet. Play one, then{" "}
            <CutLink href="/matches/new" className="link">
              log it
            </CutLink>
            .
          </p>
        )}
      </section>

      {builds.length ? (
        <section className="mt-16">
          <h2 className="font-display text-2xl text-white md:text-3xl">Your loadouts</h2>
          <ul className="mt-4 border-t border-white">
            {builds.map((b) => (
              <li
                key={b.id}
                id={`build-${b.id}`}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-seam py-4"
              >
                <CutLink href={`/loadouts/${b.id}`} className="min-w-0 flex-1 hover:underline">
                  <span className="font-bold text-white">{b.name}</span>
                  <span className="num block text-sm text-ash">
                    {b.weapon}, {b.salutes} {b.salutes === 1 ? "salute" : "salutes"}
                  </span>
                </CutLink>
                <span className="flex gap-2">
                  <CutLink href={`/loadouts/${b.id}/edit`} className="btn btn-sm">
                    <Icon name="edit" size={16} />
                    Edit
                  </CutLink>
                  <DeleteButton
                    url={`/api/loadouts/${b.id}`}
                    noun="loadout"
                    consequence="The build and its salutes are gone for good."
                    target={`build-${b.id}`}
                  />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-16 flex flex-wrap gap-3 border-t border-seam pt-8">
        <CutLink href={`/players/${user.username}`} className="btn btn-sm">
          Your public profile
        </CutLink>
        <CutLink href="/settings" className="btn btn-sm">
          <Icon name="gear" size={16} />
          Settings
        </CutLink>
        {isStaff(user) ? (
          <CutLink href="/command" className="btn btn-sm">
            Command
          </CutLink>
        ) : null}
        <SignOutButton />
      </div>
    </div>
  );
}

/** Tells a member exactly where they stand with the clan. */
function AccountStatus({ user }: { user: CurrentUser }) {
  if (user.status === "ACTIVE" && user.isMember) return null;
  const copy = !user.isMember
    ? {
        title: "You're out of the clan",
        body: "An administrator removed your membership. Your record is still here, but you can't post matches or join scrims until you're reinstated.",
      }
    : user.status === "PENDING"
      ? {
          title: "Registration waiting for approval",
          body: "You can read everything and finish your profile. An administrator has to approve you before you can log matches, post loadouts, join scrims or duel.",
        }
      : {
          title: `Account ${STATUS_NAME[user.status].toLowerCase()}`,
          body: "An administrator suspended this account. Ask them what happened; they can reactivate it.",
        };
  return (
    <div className="mt-9 border border-white bg-white p-5 text-black md:p-6">
      <h2 className="font-display text-xl">{copy.title}</h2>
      <p className="mt-1.5 max-w-[68ch] font-medium">{copy.body}</p>
    </div>
  );
}
