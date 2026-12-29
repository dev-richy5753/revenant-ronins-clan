import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { ActivityPanel } from "@/components/admin/misc";
import { AdminShell } from "@/components/admin/shell";
import { db } from "@/db";
import { activityLog } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { one } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Activity" };

export default async function AdminActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const admin = await requireAdmin("/admin/activity");
  const params = await searchParams;
  const action = one(params.action) ?? "";
  const page = Math.max(1, Number(one(params.page)) || 1);
  const limit = 40;

  const all = await db
    .select()
    .from(activityLog)
    .where(action ? eq(activityLog.action, action) : undefined)
    .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
    .limit(600);
  const actions = await db.selectDistinct({ action: activityLog.action }).from(activityLog);

  return (
    <AdminShell
      admin={admin}
      title="Activity log"
      intro={
        <p>
          A permanent history of administrative changes: who was kicked, banned or unbanned, which
          points moved, what was created or edited, and who did it.
        </p>
      }
    >
      <ActivityPanel
        entries={all.slice((page - 1) * limit, page * limit)}
        actions={actions.map((a) => a.action).sort()}
        page={page}
        pages={Math.max(1, Math.ceil(all.length / limit))}
        total={all.length}
        action={action}
      />
    </AdminShell>
  );
}
