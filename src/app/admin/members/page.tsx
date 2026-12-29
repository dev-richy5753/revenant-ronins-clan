import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/shell";
import { MembersPanel } from "@/components/admin/members";
import { requireAdmin } from "@/lib/admin-auth";
import { one } from "@/lib/format";
import { getAdminMembers } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Members" };

export default async function AdminMembersPage({ searchParams }: PageProps<"/admin/members">) {
  const admin = await requireAdmin("/admin/members");
  const params = await searchParams;
  const query = {
    q: one(params.q) ?? "",
    status: one(params.status) ?? "",
    membership: one(params.membership) ?? "",
  };
  const { members } = await getAdminMembers(query);
  return (
    <AdminShell
      admin={admin}
      title="Members"
      intro={
        <p>
          Approve registrations, set tiers and ranks, suspend, kick, ban, unban, edit any player
          information, and delete accounts. Every change is logged.
        </p>
      }
    >
      <MembersPanel members={members} query={query} />
    </AdminShell>
  );
}
