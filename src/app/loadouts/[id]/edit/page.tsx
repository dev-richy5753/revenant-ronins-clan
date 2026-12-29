import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CutTitle } from "@/components/cut-title";
import { LoadoutForm } from "@/components/loadout-form";
import { canManage, requireUser } from "@/lib/auth";
import { pageId } from "@/lib/format";
import { getLoadouts } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit loadout" };

export default async function EditLoadoutPage({ params }: PageProps<"/loadouts/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/loadouts/${id}/edit`);
  const loadoutId = pageId(id);
  const [loadout] = loadoutId ? await getLoadouts({ id: loadoutId }) : [];
  if (!loadout || !canManage(user, loadout.userId)) notFound();
  return (
    <div className="gutter mx-auto max-w-[84rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Edit loadout</CutTitle>
      <div className="mt-12">
        <LoadoutForm loadout={loadout} main={loadout.mode} />
      </div>
    </div>
  );
}
