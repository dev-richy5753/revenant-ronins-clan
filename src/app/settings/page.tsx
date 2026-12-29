import type { Metadata } from "next";
import { CutTitle } from "@/components/cut-title";
import { DeleteAccount, PasswordForm, ProfileForm } from "@/components/settings-forms";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  return (
    <div className="gutter mx-auto max-w-[62rem] pt-12 pb-24 md:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <CutTitle>Settings</CutTitle>
        <SignOutButton />
      </div>
      <section className="mt-12">
        <h2 className="mb-6 font-display text-2xl text-white">Crest and profile</h2>
        <ProfileForm user={user} />
      </section>
      <section className="mt-16 border-t border-seam pt-10">
        <h2 className="mb-6 font-display text-2xl text-white">Password</h2>
        <PasswordForm />
      </section>
      <section className="mt-16 border-t border-seam pt-10">
        <h2 className="font-display text-2xl text-white">Leave the clan</h2>
        <p className="mt-2 mb-6 max-w-[56ch]">
          Deletes your account and everything you&apos;ve logged. The leaderboard closes up behind
          you.
        </p>
        <DeleteAccount username={user.username} />
      </section>
    </div>
  );
}
