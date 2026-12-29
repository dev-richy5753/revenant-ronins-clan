import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CutTitle } from "@/components/cut-title";
import { DuelForm } from "@/components/duel-form";
import { requireUser } from "@/lib/auth";
import { duelPowers } from "@/lib/duel-rules";
import { pageId } from "@/lib/format";
import { getDuels } from "@/lib/queries";
import { getDuelists } from "@/lib/tale";

export const metadata: Metadata = { title: "Edit terms" };

export default async function EditDuelPage({ params }: PageProps<"/duels/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/duels/${id}/edit`);
  const duelId = pageId(id);
  const [duel] = duelId ? await getDuels({ id: duelId }) : [];
  if (!duel || !duelPowers(duel, user).edit) notFound();
  const { me, opponents } = await getDuelists(user);
  return (
    <div className="gutter mx-auto max-w-[76rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Edit terms</CutTitle>
      <div className="mt-12">
        <DuelForm me={me} opponents={opponents} duel={duel} />
      </div>
    </div>
  );
}
