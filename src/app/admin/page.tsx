import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLogin } from "@/components/admin/login";
import { getAdmin, safeAdminPath } from "@/lib/admin-auth";
import { one } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Admin" };

/** The ADMIN button lands here: login for visitors, dashboard for admins. */
export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const next = safeAdminPath(one((await searchParams).next));
  if (await getAdmin()) redirect(next);
  return (
    <div className="grid min-h-[calc(100svh-4rem)] place-items-center px-4 py-14">
      <div className="w-full max-w-[27rem]">
        <div className="border border-white bg-black p-6 shadow-[0_0_60px_rgb(255_255_255/.16)] md:p-9">
          <p className="text-sm font-semibold tracking-[0.14em] text-ash uppercase">
            Revenant Ronins
          </p>
          <h1 className="mt-2 cut-title text-[clamp(2rem,6vw,2.9rem)]">
            <span className="sr-only">Administrator</span>
            <span aria-hidden="true" className="half-a">
              Administrator
            </span>
            <span aria-hidden="true" className="half-b">
              Administrator
            </span>
            <span aria-hidden="true" className="blade" />
          </h1>
          <p className="mt-4 text-ash">
            Control the clan from here: members, leaderboard, scrims, points and the landing page.
          </p>
          <div className="mt-7">
            <AdminLogin next={next} />
          </div>
        </div>
      </div>
    </div>
  );
}
