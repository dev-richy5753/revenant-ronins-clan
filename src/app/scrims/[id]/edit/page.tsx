import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CutTitle } from "@/components/cut-title";
import { ScrimForm } from "@/components/scrim-form";
import { canManage, requireUser } from "@/lib/auth";
import { pageId } from "@/lib/format";
import { getScrims } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit scrim" };

export default async function EditScrimPage({ params }: PageProps<"/scrims/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/scrims/${id}/edit`);
  const scrimId = pageId(id);
  const [scrim] = scrimId ? await getScrims({ id: scrimId }) : [];
  if (!scrim || !canManage(user, scrim.hostId)) notFound();
  return (
    <div className="gutter mx-auto max-w-[76rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Edit scrim</CutTitle>
      <div className="mt-12">
        <ScrimForm scrim={scrim} main={scrim.mode} />
      </div>
    </div>
  );
}
