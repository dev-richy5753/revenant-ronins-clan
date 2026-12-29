import type { Metadata } from "next";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { FilterLink } from "@/components/filter-link";
import { LoadoutCard } from "@/components/loadout-card";
import { getCurrentUser } from "@/lib/auth";
import { WEAPON_CLASSES } from "@/lib/codm";
import { one } from "@/lib/format";
import { getLoadouts } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Loadouts",
  description: "Gunsmith builds from the clan, ranked by salutes.",
};

export default async function LoadoutsPage({ searchParams }: PageProps<"/loadouts">) {
  const params = await searchParams;
  const weaponClass =
    WEAPON_CLASSES.find((c) => c.value.toLowerCase() === one(params.class))?.value ?? null;
  const user = await getCurrentUser();
  const list = await getLoadouts({ weaponClass, viewerId: user?.id });

  return (
    <div className="gutter mx-auto max-w-[100rem] pt-12 pb-24 md:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <CutTitle>Loadouts</CutTitle>
          <p className="mt-6 max-w-[52ch] text-lg">
            Gunsmith builds the clan actually runs. Salute the ones that work and they rise.
          </p>
        </div>
        <CutLink href="/loadouts/new" className="btn btn-lit">
          Post a loadout
        </CutLink>
      </div>

      <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Weapon class">
        <FilterLink href="/loadouts" active={weaponClass === null}>
          All
        </FilterLink>
        {WEAPON_CLASSES.map((c) => (
          <FilterLink
            key={c.value}
            href={`/loadouts?class=${c.value.toLowerCase()}`}
            active={weaponClass === c.value}
          >
            {c.label}
          </FilterLink>
        ))}
      </div>

      {list.length ? (
        <ul className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {list.map((l) => (
            <LoadoutCard key={l.id} loadout={l} signedIn={Boolean(user)} />
          ))}
        </ul>
      ) : (
        <div className="mt-8 border border-dashed border-[#565656] px-6 py-16 text-center">
          <p className="font-display text-2xl text-white">
            {weaponClass ? "No builds in this class" : "No builds yet"}
          </p>
          <p className="mx-auto mt-3 max-w-[44ch]">
            If you&apos;ve got one that works, the rest of the clan wants it.
          </p>
          <CutLink href="/loadouts/new" className="btn btn-lit mt-6">
            Post a loadout
          </CutLink>
        </div>
      )}
    </div>
  );
}
