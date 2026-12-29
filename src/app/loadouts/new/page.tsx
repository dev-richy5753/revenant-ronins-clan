import type { Metadata } from "next";
import { CutTitle } from "@/components/cut-title";
import { LoadoutForm } from "@/components/loadout-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Post a loadout" };

export default async function NewLoadoutPage() {
  const user = await requireUser("/loadouts/new");
  return (
    <div className="gutter mx-auto max-w-[84rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Post a loadout</CutTitle>
      <div className="mt-12">
        <LoadoutForm main={user.main} />
      </div>
    </div>
  );
}
