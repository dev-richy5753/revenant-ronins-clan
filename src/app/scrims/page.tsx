import type { Metadata } from "next";
import { AnnouncementList } from "@/components/announcements";
import { Crest } from "@/components/crest";
import { ScrimStatus, ScrimWhere } from "@/components/scrim-status";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { RsvpButton } from "@/components/rsvp-button";
import { LocalTime } from "@/components/time";
import { getCurrentUser } from "@/lib/auth";
import { MODE_NAME, SCRIM_KINDS } from "@/lib/codm";
import { getAnnouncements, getClanNumbers, getScrims } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Scrims",
  description: "What the clan is playing next, and how the last ones went.",
};

export default async function ScrimsPage() {
  const [user, upcoming, past, numbers, announcements] = await Promise.all([
    getCurrentUser(),
    getScrims({ when: "upcoming" }),
    getScrims({ when: "past", limit: 12 }),
    getClanNumbers(),
    getAnnouncements(4),
  ]);

  return (
    <div className="gutter mx-auto max-w-[88rem] pt-12 pb-24 md:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <CutTitle>Scrims</CutTitle>
          <p className="mt-6 max-w-[52ch] text-lg">
            {numbers.wins + numbers.losses > 0
              ? `The clan is ${numbers.wins} and ${numbers.losses} against other clans. Take a spot and add to the first number.`
              : "Take a spot, show up on time, and the result goes on the clan's record."}
          </p>
        </div>
        <CutLink href="/scrims/new" className="btn btn-lit">
          Call a scrim
        </CutLink>
      </div>

      {upcoming.length ? (
        <ul className="mt-12 border-t border-white">
          {upcoming.map((s) => (
            <li
              key={s.id}
              className="group relative grid gap-x-8 gap-y-4 border-b border-seam py-7 transition-colors hover:bg-coal md:grid-cols-[10.5rem_1fr_auto] md:items-center"
            >
              <div className="text-white">
                <LocalTime
                  iso={s.startsAt.toISOString()}
                  format="date"
                  className="num block font-display text-xl"
                />
                <LocalTime
                  iso={s.startsAt.toISOString()}
                  format="time"
                  className="num text-ash"
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-2xl leading-tight text-white md:text-3xl">
                  <CutLink href={`/scrims/${s.id}`} className="before:absolute before:inset-0">
                    {s.title}
                  </CutLink>
                </h2>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    {SCRIM_KINDS.find((k) => k.value === s.kind)?.label}, {MODE_NAME[s.mode]}
                    {s.opponent ? (
                      <>
                        {" "}
                        against <span className="font-bold text-white">{s.opponent}</span>
                      </>
                    ) : null}
                  </span>
                  <ScrimStatus scrim={s} />
                </p>
                <ScrimWhere scrim={s} />
                <p className="mt-3 flex flex-wrap items-center gap-1.5 text-white">
                  {s.going.slice(0, 8).map((g) => (
                    <Crest key={g.id} crest={g.crest} size={26} />
                  ))}
                  <span className="num ml-2 text-sm text-ash">
                    {s.going.length} of {s.slots} in
                  </span>
                </p>
              </div>
              <div className="relative z-10">
                {s.status === "CANCELLED" ? (
                  <p className="text-sm text-ash">Called off</p>
                ) : (
                  <RsvpButton
                    scrimId={s.id}
                    going={s.going.some((g) => g.id === user?.id)}
                    full={s.going.length >= s.slots}
                    signedIn={Boolean(user)}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-12 border border-dashed border-[#565656] px-6 py-16 text-center">
          <p className="font-display text-2xl text-white">Nothing on the calendar</p>
          <p className="mx-auto mt-3 max-w-[44ch]">
            Pick a time and call one. Whoever&apos;s free takes a spot.
          </p>
          <CutLink href="/scrims/new" className="btn btn-lit mt-6">
            Call a scrim
          </CutLink>
        </div>
      )}

      {announcements.length ? (
        <section className="mt-20">
          <h2 className="font-display text-3xl text-white md:text-4xl">Clan announcements</h2>
          <div className="mt-6">
            <AnnouncementList limit={4} />
          </div>
        </section>
      ) : null}

      {past.length ? (
        <section className="mt-20">
          <h2 className="font-display text-3xl text-white md:text-4xl">Results</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {past.map((s) => {
              const played = s.ourScore !== null && s.theirScore !== null;
              const won = played && (s.ourScore ?? 0) > (s.theirScore ?? 0);
              return (
                <li key={s.id} className="border border-seam">
                  <CutLink
                    href={`/scrims/${s.id}`}
                    className={`block h-full p-6 transition-opacity ${won ? "bg-white text-black hover:opacity-85" : "hover:bg-iron"}`}
                  >
                    <span
                      className={`num block font-display text-4xl leading-none ${won ? "" : played ? "text-ash" : "text-white"}`}
                    >
                      {played ? `${s.ourScore} : ${s.theirScore}` : "No score"}
                    </span>
                    <span className={`mt-4 block font-bold ${won ? "" : "text-white"}`}>
                      {s.opponent ?? s.title}
                    </span>
                    <span className="text-sm">
                      {s.opponent ? `${s.title}, ` : ""}
                      <LocalTime iso={s.startsAt.toISOString()} format="date" />
                    </span>
                  </CutLink>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
