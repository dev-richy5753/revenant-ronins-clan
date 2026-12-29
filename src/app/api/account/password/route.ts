import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { endOtherSessions, hashPassword, verifyPassword } from "@/lib/auth";
import { ApiError, clearThrottle, members, readBody, throttle } from "@/lib/http";
import { passwordInput } from "@/lib/validators";

export const POST = members(async ({ req, user }) => {
  const input = await readBody(req, passwordInput);
  const key = `password:${user.id}`;
  throttle(key, 8, 10 * 60_000);

  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id));
  if (!(await verifyPassword(input.current, row?.passwordHash ?? null))) {
    throw new ApiError(422, "Your current password is wrong.", {
      current: "Wrong password.",
    });
  }
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(input.next) })
    .where(eq(users.id, user.id));
  await endOtherSessions(user.id);
  clearThrottle(key);
});
