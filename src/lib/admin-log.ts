import { desc } from "drizzle-orm";
import { db } from "@/db";
import { activityLog } from "@/db/schema";
import type { CurrentAdmin } from "./admin-auth";

/** Anything that can insert: the pool, or a transaction inside one. */
export type LogWriter = {
  insert(table: typeof activityLog): {
    values(value: typeof activityLog.$inferInsert): Promise<unknown>;
  };
};

/**
 * Every administrative change leaves a line here: what happened, to whom, and
 * who did it. Written in the same transaction as the change itself.
 */
export async function record(
  writer: LogWriter,
  admin: Pick<CurrentAdmin, "username">,
  action: string,
  target?: string | null,
  detail?: string | null,
) {
  await writer.insert(activityLog).values({
    adminName: admin.username,
    action,
    target: target?.slice(0, 80) ?? null,
    detail: detail?.slice(0, 240) ?? null,
  });
}

export async function getActivity(limit = 60, action?: string) {
  const rows = await db
    .select()
    .from(activityLog)
    .where(action ? desc(activityLog.action) : undefined)
    .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
    .limit(limit);
  return action ? rows.filter((r) => r.action === action) : rows;
}
