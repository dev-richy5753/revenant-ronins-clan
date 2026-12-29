import type { Metadata } from "next";
import { CutTitle } from "@/components/cut-title";
import { ScrimForm } from "@/components/scrim-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Call a scrim" };

export default async function NewScrimPage() {
  const user = await requireUser("/scrims/new");
  return (
    <div className="gutter mx-auto max-w-[76rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Call a scrim</CutTitle>
      <div className="mt-12">
        <ScrimForm main={user.main} />
      </div>
    </div>
  );
}
