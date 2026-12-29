import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { CutTitle } from "@/components/cut-title";
import { getCurrentUser } from "@/lib/auth";
import { one, safePath } from "@/lib/format";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safePath(one((await searchParams).next));
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="grid min-h-[calc(100svh-4rem)] md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-white md:block">
        <Image
          src="/art/mask.webp"
          alt="A fanged samurai mask under a straw hat"
          width={1000}
          height={1244}
          priority
          sizes="50vw"
          className="absolute top-1/2 left-1/2 h-[104%] w-auto max-w-none -translate-x-1/2 -translate-y-1/2 invert"
        />
      </div>
      <div className="gutter flex flex-col justify-center py-14 md:px-[clamp(2.5rem,6vw,7rem)]">
        <CutTitle className="text-[clamp(2.4rem,5vw,4.4rem)]">Sign in</CutTitle>
        <div className="mt-10 max-w-[26rem]">
          <LoginForm next={next} />
        </div>
      </div>
    </div>
  );
}
