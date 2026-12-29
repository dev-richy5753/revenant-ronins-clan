import { desc } from "drizzle-orm";
import { db } from "@/db";
import { activityLog } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";

/** Newest first, page by page. */
export const GET = adminRoute(async ({ req }) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action")?.trim() || "";
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const limit = 40;
  const rows = await db
    .select()
    .from(activityLog)
    .orderBy(desc(activityLog.createdAt), desc(activityLog.id))
    .limit(400);
  const filtered = action ? rows.filter((r) => r.action === action) : rows;
  return {
    entries: filtered.slice((page - 1) * limit, page * limit),
    total: filtered.length,
    page,
    pages: Math.max(1, Math.ceil(filtered.length / limit)),
    actions: [...new Set(rows.map((r) => r.action))].sort(),
  };
});

