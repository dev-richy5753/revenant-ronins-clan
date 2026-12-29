import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Crest } from "@/components/crest";
import { ScrimStatus, ScrimWhere } from "@/components/scrim-status";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { DeleteButton } from "@/components/form";
import { Icon } from "@/components/icon";
import { RsvpButton } from "@/components/rsvp-button";
import { TierTag } from "@/components/tags";
import { Countdown, LocalTime } from "@/components/time";
import { canManage, getCurrentUser } from "@/lib/auth";
import { MODE_NAME, SCRIM_KINDS } from "@/lib/codm";
import { pageId } from "@/lib/format";
import { getScrims } from "@/lib/queries";

const load = cache(async (raw: string) => {
  const id = pageId(raw);
  return id ? ((await getScrims({ id }))[0] ?? null) : null;
});

export async function generateMetadata({ params }: PageProps<"/scrims/[id]">): Promise<Metadata> {
  const scrim = await load((await params).id);
  return { title: scrim?.title ?? "Scrim" };
}

export default async function ScrimPage({ params }: PageProps<"/scrims/[id]">) {
  const [scrim, user] = await Promise.all([load((await params).id), getCurrentUser()]);
  if (!scrim) notFound();

  const open = Math.max(0, scrim.slots - scrim.going.length);
  const scored = scrim.ourScore !== null && scrim.theirScore !== null;
  const started = scrim.startsAt.getTime() < new Date().getTime();
  const manage = canManage(user, scrim.hostId);

  return (
    <article className="gutter mx-auto max-w-[84rem] pt-12 pb-24 md:pt-20">
      <CutLink href="/scrims" className="link">
        All scrims
      </CutLink>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <CutTitle className="text-[clamp(2.1rem,5.6vw,4.8rem)]">{scrim.title}</CutTitle>
          <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-lg">
            <span>
              {SCRIM_KINDS.find((k) => k.value === scrim.kind)?.label}, {MODE_NAME[scrim.mode]}
              {scrim.opponent ? ` against ${scrim.opponent}` : ""}.{" "}
              <LocalTime iso={scrim.startsAt.toISOString()} format="long" />.
            </span>
            <ScrimStatus scrim={scrim} />
          </p>
          <ScrimWhere scrim={scrim} />
        </div>
        {manage ? (
          <div className="flex gap-2">
            <CutLink href={`/scrims/${scrim.id}/edit`} className="btn btn-sm">
              <Icon name="edit" size={16} />
              {started && !scored ? "Add the score" : "Edit"}
            </CutLink>
            <DeleteButton
              url={`/api/scrims/${scrim.id}`}
              noun="scrim"
              consequence="Everyone who took a spot loses it, and any score comes off the clan's record."
              target="scrim-board"
              next="/scrims"
            />
          </div>
        ) : null}
      </div>

      <div
        id="scrim-board"
        className="mt-10 grid grid-cols-1 items-center gap-8 border border-white p-6 shadow-[0_0_50px_rgb(255_255_255/.14)] md:grid-cols-[1fr_auto] md:p-10"
      >
        {scored ? (
          <p className="num flex flex-wrap items-baseline gap-x-6 font-display leading-none text-white">
            <span className="glow text-[clamp(3.4rem,10vw,8rem)]">
              {scrim.ourScore} : {scrim.theirScore}
            </span>
            <span className="text-2xl">
              {(scrim.ourScore ?? 0) > (scrim.theirScore ?? 0)
                ? "Won"
                : (scrim.ourScore ?? 0) < (scrim.theirScore ?? 0)
                  ? "Lost"
                  : "Drawn"}
            </span>
          </p>
        ) : started ? (
          <p className="font-display text-3xl text-white">Waiting for a score</p>
        ) : (
          <Countdown
            iso={scrim.startsAt.toISOString()}
            className="text-[clamp(1.95rem,7vw,5.4rem)]"
          />
        )}
        {started || scrim.status === "CANCELLED" ? (
          <p className="font-display text-xl text-white">
            {scrim.status === "CANCELLED" ? "This one was called off" : "Started"}
          </p>
        ) : (
          <RsvpButton
            scrimId={scrim.id}
            going={scrim.going.some((g) => g.id === user?.id)}
            full={open === 0}
            signedIn={Boolean(user)}
          />
        )}
      </div>

      <div className="mt-12 grid gap-12 md:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="font-display text-2xl text-white">
            {scrim.going.length} of {scrim.slots} in
          </h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {scrim.going.map((g) => (
              <li key={g.id}>
                <CutLink
                  href={`/players/${g.username}`}
                  className="flex items-center gap-3 border border-seam p-3 text-white transition-colors hover:border-white"
                >
                  <Crest crest={g.crest} size={40} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-bold">{g.name}</span>
                      <TierTag tier={g.tier} />
                    </span>
                    <span className="text-sm text-ash">{g.playRole ?? `${g.main} main`}</span>
                  </span>
                </CutLink>
              </li>
            ))}
            {started
              ? null
              : Array.from({ length: Math.min(open, 12) }, (_, i) => (
                  <li
                    key={`open-${i}`}
                    className="flex items-center gap-3 border border-dashed border-[#565656] p-3 text-ash"
                  >
                    <span className="size-10 rounded-full border border-dashed border-current" />
                    Open spot
                  </li>
                ))}
          </ul>
        </section>
        <section className="space-y-5">
          {scrim.format ? (
            <div>
              <h2 className="font-semibold text-white">Format</h2>
              <p>{scrim.format}</p>
            </div>
          ) : null}
          {scrim.notes ? (
            <div>
              <h2 className="font-semibold text-white">Notes from the host</h2>
              <p className="whitespace-pre-line">{scrim.notes}</p>
            </div>
          ) : null}
          <CutLink
            href={`/players/${scrim.host.username}`}
            className="inline-flex items-center gap-3 text-white hover:underline"
          >
            <Crest crest={scrim.host.crest} size={36} />
            Called by {scrim.host.name}
          </CutLink>
        </section>
      </div>
    </article>
  );
}
