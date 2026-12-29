"use client";

import { CutTitle } from "@/components/cut-title";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="gutter mx-auto flex min-h-[70svh] max-w-[76rem] flex-col justify-center py-20">
      <CutTitle className="text-[clamp(2.4rem,8vw,7rem)]">Misfire</CutTitle>
      <p className="mt-8 max-w-[46ch] text-lg">
        This page couldn&apos;t load. It&apos;s usually the connection to the database, and it
        usually comes straight back.
      </p>
      <div className="mt-7">
        <button type="button" onClick={reset} className="btn btn-lit">
          Try again
        </button>
      </div>
    </div>
  );
}
