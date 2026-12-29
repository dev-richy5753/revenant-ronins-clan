import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/auth-forms";
import { CutTitle } from "@/components/cut-title";
import { getCurrentUser } from "@/lib/auth";
import { one, safePath } from "@/lib/format";

export const metadata: Metadata = {
  title: "Join",
  description: "Pick a username and a password. Your banner makes itself.",
};

export default async function JoinPage({ searchParams }: PageProps<"/join">) {
  const next = safePath(one((await searchParams).next));
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="gutter mx-auto max-w-[62rem] pt-12 pb-24 md:pt-20">
      <CutTitle>Join the clan</CutTitle>
      <p className="mt-6 max-w-[52ch] text-lg">
        Everyone starts on trial. Log your matches, show up to scrims, and the leadership moves you
        up when you&apos;ve earned it.
      </p>
      <div className="mt-12">
        <JoinForm next={next} />
      </div>
    </div>
  );
}
