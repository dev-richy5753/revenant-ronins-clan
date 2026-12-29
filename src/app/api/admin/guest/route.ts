import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { startAdminSession } from "@/lib/admin-auth";
import { record } from "@/lib/admin-log";
import { ApiError, open } from "@/lib/http";

/**
 * Temporary guest admin preview sign-in so the clan owner can inspect every
 * dashboard panel right away. Can be removed once review is done.
 */
export const POST = open(async () => {
  const [owner] = await db
    .select({ id: admins.id, username: admins.username, role: admins.role })
    .from(admins)
    .where(eq(admins.role, "owner"))
    .orderBy(asc(admins.id))
    .limit(1);
  const [admin] = owner
    ? [owner]
    : await db
        .select({ id: admins.id, username: admins.username, role: admins.role })
        .from(admins)
        .orderBy(asc(admins.id))
        .limit(1);

  if (!admin) {
    throw new ApiError(503, "No administrator account is configured yet.");
  }

  const token = await startAdminSession(admin.id, { guest: true });
  await record(db, admin, "Signed in (guest)", admin.username);
  return { username: admin.username, role: admin.role, token, guest: true };
});
