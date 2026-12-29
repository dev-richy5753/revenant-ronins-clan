import type { Metadata } from "next";
import { LeaderboardPanel } from "@/components/admin/leaderboard";
import { AdminShell } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/admin-auth";
import { getStandings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function AdminLeaderboardPage() {
  const admin = await requireAdmin("/admin/leaderboard");
  const rows = await getStandings({ span: "all" });
  return (
    <AdminShell
      admin={admin}
      title="Leaderboard"
      intro={
        <p>
          This is the public leaderboard, not a copy of it. Add or take points, pin a position,
          remove a fighter, and the board visitors see changes at once.
        </p>
      }
    >
      <LeaderboardPanel rows={rows} />
    </AdminShell>
  );
}
