import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, admins } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { readAdminTokens } from "@/lib/admin-auth";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { ApiError, readBody } from "@/lib/http";
import { adminPasswordInput } from "@/lib/validators";

export const POST = adminRoute(async ({ req, admin }) => {
  const input = await readBody(req, adminPasswordInput);
  const [row] = await db.select().from(admins).where(eq(admins.id, admin.id));
  if (!row) throw new ApiError(404, "That administrator no longer exists.");
  if (!(await verifyPassword(input.current, row.passwordHash))) {
    throw new ApiError(422, "Your current password is wrong.", {
      current: "Wrong password.",
    });
  }
  await db
    .update(admins)
    .set({ passwordHash: await hashPassword(input.next) })
    .where(eq(admins.id, admin.id));
  // Other browsers keep working only if they re-sign in: drop every session
  // but this one, so a leaked password can be cut off immediately.
  const keep = new Set((await readAdminTokens()).map((t) => digest(t)));
  const all = await db
    .select({ id: adminSessions.id })
    .from(adminSessions)
    .where(eq(adminSessions.adminId, admin.id));
  for (const s of all) {
    if (!keep.has(s.id)) await db.delete(adminSessions).where(eq(adminSessions.id, s.id));
  }
  await record(db, admin, "Changed admin password", admin.username);
});

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
