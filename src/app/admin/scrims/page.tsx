import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { ScrimsPanel } from "@/components/admin/scrims";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminMembers, getAdminScrims } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Scrims" };

export default async function AdminScrimsPage() {
  const admin = await requireAdmin("/admin/scrims");
  const [scrims, { members }] = await Promise.all([
    getAdminScrims(),
    getAdminMembers({ membership: "in" }),
  ]);
  return (
    <AdminShell
      admin={admin}
      title="Scrims"
      intro={
        <p>
          Create and edit events, set dates, times, durations and rooms, assign the players who take
          part, then mark them completed or cancel them.
        </p>
      }
    >
      <ScrimsPanel
        scrims={scrims}
        members={members
          .filter((m) => m.status === "ACTIVE")
          .map((m) => ({ id: m.id, name: m.name, username: m.username }))}
      />
    </AdminShell>
  );
}
