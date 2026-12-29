import type { Metadata } from "next";
import { CutTitle } from "@/components/cut-title";
import { MatchForm } from "@/components/match-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Log a match" };

export default async function NewMatchPage() {
  const user = await requireUser("/matches/new");
  return (
    <div className="gutter mx-auto max-w-[76rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Log a match</CutTitle>
      <div className="mt-12">
        <MatchForm main={user.main} />
      </div>
    </div>
  );
}
