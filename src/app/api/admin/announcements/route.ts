import { desc } from "drizzle-orm";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { readBody } from "@/lib/http";
import { announcementInput } from "@/lib/validators";

export const GET = adminRoute(async () => ({
  announcements: await db
    .select()
    .from(announcements)
    .orderBy(desc(announcements.pinned), desc(announcements.publishedAt))
    .limit(100),
}));

export const POST = adminRoute(async ({ req, admin }) => {
  const input = await readBody(req, announcementInput);
  const [created] = await db
    .insert(announcements)
    .values({ ...input, createdBy: admin.username })
    .returning({ id: announcements.id, title: announcements.title });
  await record(db, admin, "Posted announcement", created.title, input.pinned ? "pinned" : null);
  return created;
});
