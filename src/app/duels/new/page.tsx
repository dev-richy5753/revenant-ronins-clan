import type { Metadata } from "next";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { DuelForm } from "@/components/duel-form";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/format";
import { getDuelists } from "@/lib/tale";

export const metadata: Metadata = { title: "Challenge someone" };

export default async function NewDuelPage({ searchParams }: PageProps<"/duels/new">) {
  const versus = one((await searchParams).vs)?.toLowerCase();
  const user = await requireUser(versus ? `/duels/new?vs=${versus}` : "/duels/new");
  const { me, opponents } = await getDuelists(user);
  const preset = opponents.find((o) => o.username.toLowerCase() === versus)?.id;
  return (
    <div className="gutter mx-auto max-w-[76rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Challenge</CutTitle>
      <div className="mt-12">
        {opponents.length ? (
          <DuelForm me={me} opponents={opponents} preset={preset} />
        ) : (
          <p className="text-lg">
            You&apos;re the only one here. Send someone the{" "}
            <CutLink href="/join" className="link">
              join page
            </CutLink>{" "}
            and come back.
          </p>
        )}
      </div>
    </div>
  );
}
