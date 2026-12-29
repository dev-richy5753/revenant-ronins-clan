import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { DuelRow } from "@/components/duel-row";
import { getCurrentUser } from "@/lib/auth";
import { duelPowers } from "@/lib/duel-rules";
import { getDuels } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Duels",
  description: "Call someone out, put rating on it, and settle it one on one.",
};

export default async function DuelsPage() {
  const [user, duels] = await Promise.all([getCurrentUser(), getDuels({})]);
  const needsYou = (d: (typeof duels)[number]) => {
    const inIt = user && (d.challengerId === user.id || d.opponentId === user.id);
    const can = duelPowers(d, user);
    return Boolean(inIt && (can.accept || can.confirm || can.report));
  };
  const open = duels.filter((d) => ["PENDING", "ACCEPTED", "REPORTED"].includes(d.status));
  const yours = open.filter(needsYou);
  const others = open.filter((d) => !needsYou(d));
  const closed = duels.filter((d) => d.status === "SETTLED" || d.status === "DECLINED");

  return (
    <>
      <div className="relative overflow-hidden">
        <Image
          src="/art/duel.webp"
          alt="Two ronin facing each other, hands on their swords"
          width={1920}
          height={823}
          priority
          sizes="100vw"
          className="mx-auto w-full max-w-[100rem] opacity-45 [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] md:opacity-100"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <CutTitle>Duels</CutTitle>
        </div>
      </div>
      <div className="gutter mx-auto max-w-[76rem] pb-24">
        <div className="flex flex-col items-center gap-5 pt-4 text-center">
          <p className="max-w-[50ch] text-lg">
            Call someone out. Put rating on it. The loser hands it over, and everybody sees the
            score.
          </p>
          <CutLink href="/duels/new" className="btn btn-lit">
            Challenge someone
          </CutLink>
        </div>

        {yours.length ? (
          <Group title="Waiting on you">
            {yours.map((d) => (
              <DuelRow key={d.id} duel={d} viewer={user} />
            ))}
          </Group>
        ) : null}
        {others.length ? (
          <Group title="Open">
            {others.map((d) => (
              <DuelRow key={d.id} duel={d} viewer={user} />
            ))}
          </Group>
        ) : null}
        {closed.length ? (
          <Group title="Settled">
            {closed.map((d) => (
              <DuelRow key={d.id} duel={d} viewer={user} />
            ))}
          </Group>
        ) : null}
        {duels.length === 0 ? (
          <p className="mt-14 border border-dashed border-[#565656] px-6 py-14 text-center">
            Nobody has called anyone out yet. Suspiciously polite.
          </p>
        ) : null}
      </div>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-16">
      <h2 className="font-display text-2xl text-white md:text-3xl">{title}</h2>
      <ul className="mt-4 border-t border-white">{children}</ul>
    </section>
  );
}
