import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { PointsPanel } from "@/components/admin/points";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminMatchHistory, getAdminMembers } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Points" };

export default async function AdminPointsPage() {
  const admin = await requireAdmin("/admin/points");
  const [{ members }, history] = await Promise.all([
    getAdminMembers({ membership: "in" }),
    getAdminMatchHistory(60),
  ]);
  return (
    <AdminShell
      admin={admin}
      title="Points and performance"
      intro={
        <p>
          Award or deduct rating, record a match on a member&apos;s behalf, and correct anything
          already logged. All of it feeds the same leaderboard.
        </p>
      }
    >
      <PointsPanel members={members} history={history} />
    </AdminShell>
  );
}
