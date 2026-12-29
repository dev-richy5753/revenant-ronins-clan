import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClanForm, ClearSamples, MemberRow } from "@/components/command-forms";
import { CutTitle } from "@/components/cut-title";
import { isStaff, requireUser } from "@/lib/auth";
import { ROLES } from "@/lib/codm";
import { getClan, getRoster } from "@/lib/queries";

export const metadata: Metadata = { title: "Command" };

export default async function CommandPage() {
  const user = await requireUser("/command");
  if (!isStaff(user)) notFound();
  const [roster, clan] = await Promise.all([getRoster(), getClan()]);
  const leader = user.role === "leader";
  const samples = roster.filter((m) => m.isSample).length;
  const members = [...roster].sort(
    (a, b) =>
      Number(a.isSample) - Number(b.isSample) ||
      ROLES.indexOf(a.role) - ROLES.indexOf(b.role) ||
      a.name.localeCompare(b.name),
  );

  return (
    <div className="gutter mx-auto max-w-[76rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Command</CutTitle>
      <p className="mt-6 max-w-[58ch] text-lg">
        {leader
          ? "Set tiers, hand out ranks, reset passwords and edit what the clan says about itself."
          : "Set tiers for the roster. Ranks and clan details belong to the leader."}
      </p>

      {leader && samples > 0 ? (
        <section
          id="samples"
          className="mt-12 flex scroll-mt-24 flex-wrap items-center justify-between gap-5 bg-white p-6 text-black"
        >
          <div>
            <h2 className="font-display text-xl">{samples} sample fighters on the roster</h2>
            <p className="mt-1 max-w-[58ch] font-medium">
              They&apos;re made up, so the site isn&apos;t empty on day one. Clear them before you
              share the link.
            </p>
          </div>
          <ClearSamples count={samples} />
        </section>
      ) : null}

      <section className="mt-14">
        <h2 className="font-display text-2xl text-white md:text-3xl">Members</h2>
        <div className="mt-5 hidden grid-cols-[1fr_9rem_9rem_17.5rem] gap-5 pb-2 text-sm text-ash md:grid">
          <span>Fighter</span>
          <span>Tier</span>
          <span>Clan rank</span>
        </div>
        <ul className="border-t border-white">
          {members.map((m) => (
            <MemberRow
              key={m.id}
              member={m}
              role={m.role}
              viewerId={user.id}
              leader={leader}
            />
          ))}
        </ul>
      </section>

      {leader && clan ? (
        <section className="mt-20 max-w-[46rem]">
          <h2 className="mb-7 font-display text-2xl text-white md:text-3xl">Clan details</h2>
          <ClanForm clan={clan} />
        </section>
      ) : null}
    </div>
  );
}
