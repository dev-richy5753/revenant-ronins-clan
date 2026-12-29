import type { Metadata } from "next";
import { Banner } from "@/components/banner";
import { GradeCrest } from "@/components/crest";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { FilterLink } from "@/components/filter-link";
import { SampleNote } from "@/components/tags";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_NAME, type Tier } from "@/lib/codm";
import { one, plural } from "@/lib/format";
import { getRoster, type RosterEntry } from "@/lib/queries";
import { gradeFor } from "@/lib/scoring";

export const metadata: Metadata = {
  title: "Roster",
  description: "T1 starters, the bench, and everyone on trial.",
};

const GROUPS: { tier: Tier; title: string; note: string }[] = [
  { tier: "T2", title: "T2", note: "Next in line. They fill in when T1 is short." },
  { tier: "TRIAL", title: "On trial", note: "New blood, proving it one match at a time." },
];

export default async function RosterPage({ searchParams }: PageProps<"/roster">) {
  const filter = one((await searchParams).main);
  const main = filter === "mp" ? "MP" : filter === "br" ? "BR" : null;
  const [user, everyone] = await Promise.all([getCurrentUser(), getRoster()]);
  const roster = main ? everyone.filter((f) => f.main === main) : everyone;
  const starters = roster.filter((f) => f.tier === "T1");

  return (
    <div className="pt-12 pb-24 md:pt-20">
      <div className="gutter mx-auto flex max-w-[100rem] flex-wrap items-end justify-between gap-6">
        <div>
          <CutTitle>Roster</CutTitle>
          <p className="num mt-6 text-lg">
            {plural(roster.length, "fighter")}. A crest burns brighter the more all-time RR its
            owner has.
          </p>
        </div>
        <div className="flex -space-x-px" role="group" aria-label="Main mode">
          <FilterLink href="/roster" active={!main}>
            All
          </FilterLink>
          <FilterLink href="/roster?main=mp" active={main === "MP"}>
            MP mains
          </FilterLink>
          <FilterLink href="/roster?main=br" active={main === "BR"}>
            BR mains
          </FilterLink>
        </div>
      </div>

      {starters.length ? (
        <section className="mt-14 overflow-hidden" aria-label="T1">
          <div className="glow-box h-[3px] bg-white" />
          <div className="gutter mx-auto flex max-w-[100rem] gap-7 overflow-x-auto pb-14 md:justify-around">
            {starters.map((f, i) => (
              <Banner
                key={f.id}
                fighter={f}
                index={i}
                footer={[f.playRole ?? `${f.main} main`, `${f.rr} RR`]}
              />
            ))}
          </div>
        </section>
      ) : null}

      <div className="gutter mx-auto max-w-[100rem]">
        {GROUPS.map((group) => {
          const list = roster.filter((f) => f.tier === group.tier);
          if (list.length === 0) return null;
          return (
            <section key={group.tier} className="mt-10 md:mt-14">
              <div className="flex flex-wrap items-baseline gap-x-5 border-b border-white pb-4">
                <h2 className="font-display text-3xl text-white md:text-4xl">{group.title}</h2>
                <p className="text-ash">{group.note}</p>
              </div>
              <ul className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-16">
                {list.map((f) => (
                  <Plate key={f.id} fighter={f} />
                ))}
              </ul>
            </section>
          );
        })}
        {roster.some((f) => f.isSample) ? <SampleNote leader={user?.role === "leader"} /> : null}
      </div>
    </div>
  );
}

function Plate({ fighter: f }: { fighter: RosterEntry }) {
  return (
    <li className="border-b border-seam">
      <CutLink
        href={`/players/${f.username}`}
        className="group flex items-center gap-5 py-5 md:gap-7"
      >
        <span className="transition-transform duration-700 ease-strike group-hover:rotate-90">
          <GradeCrest crest={f.crest} rr={f.rr} size={72} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-xl leading-[1.35] text-white md:text-2xl">
            {f.name}
          </span>
          <span className="block text-sm text-ash">
            {f.main} main{f.playRole ? `, ${f.playRole.toLowerCase()}` : ""}
            {f.weapon ? `, ${f.weapon}` : ""}
            {f.role === "member" ? "" : `. ${ROLE_NAME[f.role]}`}
          </span>
          {f.bio ? <span className="mt-1 line-clamp-2">{f.bio}</span> : null}
        </span>
        <span className="text-right">
          <span className="num block font-display text-xl text-white">{f.rr}</span>
          <span className="text-sm text-ash">{gradeFor(f.rr).name}</span>
        </span>
      </CutLink>
    </li>
  );
}
