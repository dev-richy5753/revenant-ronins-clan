import type { Metadata } from "next";
import Image from "next/image";
import { AnnouncementList } from "@/components/announcements";
import { Crest } from "@/components/crest";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { Icon } from "@/components/icon";
import { TierTag } from "@/components/tags";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_NAME, ROLES } from "@/lib/codm";
import { signed } from "@/lib/format";
import { getClan, getClanNumbers, getRoster } from "@/lib/queries";
import {
  GRADES,
  KIND_WEIGHT,
  MP_LOSS,
  MP_WIN,
  MVP_BONUS,
  PLACEMENT_POINTS,
} from "@/lib/scoring";

export const metadata: Metadata = {
  title: "The clan",
  description: "Who the Revenant Ronins are, how tiers work, and how rating is earned.",
};

export default async function ClanPage() {
  const [user, clan, numbers, roster] = await Promise.all([
    getCurrentUser(),
    getClan(),
    getClanNumbers(),
    getRoster(),
  ]);
  const staff = roster
    .filter((m) => m.role !== "member")
    .sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  const facts = [
    [numbers.total, "fighters"],
    [numbers.t1, "on T1"],
    [numbers.mp, "multiplayer mains"],
    [numbers.br, "Battle Royale mains"],
    [`${numbers.wins}–${numbers.losses}`, "against other clans"],
  ];

  return (
    <>
      <div className="relative overflow-hidden">
        <Image
          src="/art/five.webp"
          alt="Five masked ronin standing shoulder to shoulder"
          width={1920}
          height={1080}
          priority
          sizes="100vw"
          className="mx-auto w-full max-w-[100rem] [mask-image:linear-gradient(to_bottom,#000_50%,transparent_98%)]"
        />
      </div>
      <div className="gutter mx-auto max-w-[100rem] pb-24">
        <div className="relative -mt-[6vw] md:-mt-[12vw]">
          <CutTitle className="text-[clamp(2.3rem,7.4vw,7rem)]">
            {clan?.motto ?? "Revenant Ronins"}
          </CutTitle>
        </div>
        <div className="mt-10 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <p className="max-w-[56ch] text-xl leading-relaxed whitespace-pre-line text-white">
            {clan?.about}
          </p>
          <dl className="num grid grid-cols-2 gap-x-8 gap-y-6 self-start sm:grid-cols-3 lg:grid-cols-2">
            {facts.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse border-t border-white pt-3">
                <dt className="text-sm text-ash">{label}</dt>
                <dd className="font-display text-4xl text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <section className="mt-24">
          <h2 className="font-display text-3xl text-white md:text-5xl">Tiers</h2>
          <ol className="mt-8 grid gap-px border border-seam bg-seam md:grid-cols-3">
            {(
              [
                ["TRIAL", "Everyone starts here. Log matches, join scrims, get seen."],
                ["T2", "You've shown up and held your own. You fill in when T1 is short."],
                ["T1", "The line-up. You start in scrims and tournaments, and people know your name."],
              ] as const
            ).map(([tier, text]) => (
              <li
                key={tier}
                className={`p-7 ${tier === "T1" ? "bg-white text-black [--crest-bg:#fff]" : "bg-black text-white"}`}
              >
                <TierTag tier={tier} className="!h-9 !px-3 !text-xl" />
                <p className="mt-5">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-ash">Officers set tiers. Rating gets you noticed, not promoted.</p>
        </section>

        <section id="rating" className="mt-24 scroll-mt-24">
          <h2 className="font-display text-3xl text-white md:text-5xl">How RR works</h2>
          <p className="mt-5 max-w-[60ch] text-lg">
            Ronin Rating is the clan&apos;s own score. Every match you log adds or takes some, and
            the form shows you the number before you save.
          </p>
          <div className="mt-10 grid gap-12 lg:grid-cols-3">
            <PointTable
              title="Multiplayer"
              rows={[
                ["Win", signed(MP_WIN)],
                ["Loss", signed(MP_LOSS)],
                ["Kill", "+1"],
                ["Death", "−0.5"],
                ["Assist", "+0.5"],
                ["Kill in Search & Destroy", "+2"],
                ["Death in Search & Destroy", "−1"],
                ["MVP", signed(MVP_BONUS)],
              ]}
            />
            <PointTable
              title="Battle Royale"
              rows={[
                ...PLACEMENT_POINTS.map((p): [string, string] => [
                  `Placed ${p.label}`,
                  signed(p.points),
                ]),
                ["Kill", "+4"],
                ["Assist", "+1"],
                ["MVP", signed(MVP_BONUS)],
              ]}
            />
            <div className="space-y-10">
              <PointTable
                title="Everything else"
                rows={[
                  ["Scrim", `×${KIND_WEIGHT.SCRIM}`],
                  ["Tournament", `×${KIND_WEIGHT.TOURNAMENT}`],
                  ["Duel", "± the stake"],
                ]}
              />
              <p className="text-ash">
                Bonuses only multiply good results, so losing a scrim never costs extra. The season
                board resets on the 1st of each month. Your all-time rating doesn&apos;t.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-24">
          <h2 className="font-display text-3xl text-white md:text-5xl">Grades</h2>
          <p className="mt-5 max-w-[60ch] text-lg">
            All-time RR sets how brightly your crest burns on the roster.
          </p>
          <ol className="mt-10 grid gap-8 sm:grid-cols-5">
            {GRADES.map((g) => {
              const v = Math.round(255 * g.light);
              return (
                <li
                  key={g.name}
                  className="flex items-center gap-5 sm:block"
                  style={{ color: `rgb(${v} ${v} ${v})` }}
                >
                  <Crest
                    crest={{ motif: "blade", ring: "thick", count: 4 }}
                    size={88}
                    style={{
                      filter: `drop-shadow(0 0 ${Math.round(Math.max(0, g.light - 0.5) * 34)}px rgb(255 255 255 / .8))`,
                    }}
                  />
                  <span>
                    <span className="block font-display text-xl sm:mt-4">{g.name}</span>
                    <span className="num text-sm text-ash">
                      {g.from ? `${g.from.toLocaleString("en")} RR` : "From zero"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="mt-24">
          <h2 className="font-display text-3xl text-white md:text-4xl">Announcements</h2>
          <div className="mt-6">
            <AnnouncementList limit={6} empty="Nothing announced yet." />
          </div>
        </section>

        <section className="mt-24 grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl text-white md:text-4xl">
              {clan?.recruiting ? "Recruiting now" : "Recruiting is closed"}
            </h2>
            <ul className="mt-6 space-y-3 text-lg">
              {clan?.requirements
                .split("\n")
                .filter(Boolean)
                .map((line) => (
                  <li key={line} className="flex gap-3">
                    <Icon name="check" className="mt-1 text-white" />
                    {line}
                  </li>
                ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? null : (
                <CutLink href="/join" className="btn btn-lit">
                  Join the clan
                </CutLink>
              )}
              {clan?.discordUrl ? (
                <a href={clan.discordUrl} className="btn" rel="noreferrer" target="_blank">
                  Join the Discord
                </a>
              ) : null}
            </div>
          </div>
          <div>
            <h2 className="font-display text-3xl text-white md:text-4xl">Who runs it</h2>
            {staff.length ? (
              <ul className="mt-6 border-t border-seam">
                {staff.map((m) => (
                  <li key={m.id}>
                    <CutLink
                      href={`/players/${m.username}`}
                      className="flex items-center gap-4 border-b border-seam py-4 text-white hover:bg-coal"
                    >
                      <Crest crest={m.crest} size={44} />
                      <span className="text-lg font-bold">{m.name}</span>
                      <span className="ml-auto text-ash">{ROLE_NAME[m.role]}</span>
                    </CutLink>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 text-lg">
                Nobody yet. The first person to{" "}
                <CutLink href="/join" className="link">
                  create an account
                </CutLink>{" "}
                becomes the leader.
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

function PointTable({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <table className="w-full text-left">
      <caption className="mb-3 text-left font-display text-xl text-white">{title}</caption>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label} className="border-t border-seam">
            <th scope="row" className="py-2.5 font-normal">
              {label}
            </th>
            <td className="num py-2.5 text-right font-bold text-white">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
