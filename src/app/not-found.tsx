import type { Metadata } from "next";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";

export const metadata: Metadata = { title: "Nothing here" };

export default function NotFound() {
  return (
    <div className="gutter mx-auto flex min-h-[70svh] max-w-[76rem] flex-col justify-center py-20">
      <CutTitle className="text-[clamp(2.6rem,10vw,9rem)]">Cut down</CutTitle>
      <p className="mt-8 max-w-[46ch] text-lg">
        This page doesn&apos;t exist, or whoever made it has deleted it.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <CutLink href="/" className="btn btn-lit">
          Back to the start
        </CutLink>
        <CutLink href="/leaderboard" className="btn">
          Leaderboard
        </CutLink>
      </div>
    </div>
  );
}
