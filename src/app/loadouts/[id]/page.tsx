import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Crest } from "@/components/crest";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { DeleteButton } from "@/components/form";
import { Gun } from "@/components/gun";
import { Icon } from "@/components/icon";
import { SaluteButton } from "@/components/salute-button";
import { canManage, getCurrentUser } from "@/lib/auth";
import { MODE_NAME, weaponClassLabel } from "@/lib/codm";
import { pageId, timeAgo } from "@/lib/format";
import { getLoadouts } from "@/lib/queries";

const load = cache(async (raw: string) => {
  const id = pageId(raw);
  if (!id) return null;
  const user = await getCurrentUser();
  const [loadout] = await getLoadouts({ id, viewerId: user?.id });
  return loadout ? { loadout, user } : null;
});

export async function generateMetadata({ params }: PageProps<"/loadouts/[id]">): Promise<Metadata> {
  const data = await load((await params).id);
  return { title: data ? `${data.loadout.name} (${data.loadout.weapon})` : "Loadout" };
}

export default async function LoadoutPage({ params }: PageProps<"/loadouts/[id]">) {
  const data = await load((await params).id);
  if (!data) notFound();
  const { loadout, user } = data;

  return (
    <article id="loadout" className="gutter mx-auto max-w-[84rem] pt-12 pb-24 md:pt-20">
      <CutLink href="/loadouts" className="link">
        All loadouts
      </CutLink>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          <CutTitle className="text-[clamp(2.1rem,5.6vw,4.8rem)]">{loadout.name}</CutTitle>
          <p className="mt-5 text-lg">
            {loadout.weapon}, {weaponClassLabel(loadout.weaponClass).toLowerCase()}. Built for{" "}
            {MODE_NAME[loadout.mode]}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaluteButton
            loadoutId={loadout.id}
            salutes={loadout.salutes}
            saluted={loadout.saluted}
            signedIn={Boolean(user)}
          />
          {canManage(user, loadout.userId) ? (
            <>
              <CutLink href={`/loadouts/${loadout.id}/edit`} className="btn btn-sm">
                <Icon name="edit" size={16} />
                Edit
              </CutLink>
              <DeleteButton
                url={`/api/loadouts/${loadout.id}`}
                noun="loadout"
                consequence="The build and its salutes are gone for good."
                target="loadout-gun"
                next="/loadouts"
              />
            </>
          ) : null}
        </div>
      </div>

      <div id="loadout-gun" className="mt-10 border border-white bg-black shadow-[0_0_50px_rgb(255_255_255/.14)]">
        <Gun
          weaponClass={loadout.weaponClass}
          lit={loadout.attachments.map((a) => a.slot)}
          className="mx-auto w-full max-w-[64rem] px-5 py-10 md:py-14"
        />
      </div>

      <div className="mt-10 grid gap-12 md:grid-cols-[1.2fr_1fr]">
        <dl className="border-t border-seam">
          {loadout.attachments.map((a) => (
            <div key={a.slot} className="flex justify-between gap-6 border-b border-seam py-3.5">
              <dt className="text-ash">{a.slot}</dt>
              <dd className="text-right text-lg font-bold text-white">{a.name}</dd>
            </div>
          ))}
        </dl>
        <div>
          {loadout.notes ? (
            <p className="max-w-[52ch] text-xl leading-relaxed text-white">{loadout.notes}</p>
          ) : (
            <p className="text-ash">No notes on this one.</p>
          )}
          <CutLink
            href={`/players/${loadout.owner.username}`}
            className="mt-8 inline-flex items-center gap-3 text-white hover:underline"
          >
            <Crest crest={loadout.owner.crest} size={44} />
            <span>
              <span className="block font-bold">{loadout.owner.name}</span>
              <span className="text-sm text-ash">Updated {timeAgo(loadout.updatedAt)}</span>
            </span>
          </CutLink>
        </div>
      </div>
    </article>
  );
}
