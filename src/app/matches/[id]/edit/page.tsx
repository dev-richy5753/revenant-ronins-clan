import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CutTitle } from "@/components/cut-title";
import { MatchForm } from "@/components/match-form";
import { canManage, requireUser } from "@/lib/auth";
import { pageId } from "@/lib/format";
import { getMatch } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit match" };

export default async function EditMatchPage({ params }: PageProps<"/matches/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/matches/${id}/edit`);
  const matchId = pageId(id);
  const match = matchId ? await getMatch(matchId) : null;
  if (!match || !canManage(user, match.userId)) notFound();
  return (
    <div className="gutter mx-auto max-w-[76rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Edit match</CutTitle>
      <div className="mt-12">
        <MatchForm match={match} main={match.mode} />
      </div>
    </div>
  );
}
