import { and, count, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { endSession, verifyPassword } from "@/lib/auth";
import { ApiError, members, readBody, throttle } from "@/lib/http";
import { deleteAccountInput, profileInputV2 } from "@/lib/validators";

export const PATCH = members(async ({ req, user }) => {
  const { crest, ...profile } = await readBody(req, profileInputV2);
  await db
    .update(users)
    .set({
      ...profile,
      crestMotif: crest.motif,
      crestRing: crest.ring,
      crestCount: crest.count,
    })
    .where(eq(users.id, user.id));
});

export const DELETE = members(async ({ req, user }) => {
  const input = await readBody(req, deleteAccountInput);
  throttle(`delete:${user.id}`, 8, 10 * 60_000);

  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id));
  if (!(await verifyPassword(input.password, row?.passwordHash ?? null))) {
    throw new ApiError(422, "That password is wrong.", { password: "Wrong password." });
  }
  if (user.role === "leader") {
    const [others] = await db
      .select({ n: count() })
      .from(users)
      .where(and(eq(users.isSample, false), ne(users.id, user.id)));
    if (others.n > 0) {
      throw new ApiError(
        409,
        "Make someone else leader in Command first. The clan can't be left without one.",
      );
    }
  }
  await endSession();
  await db.delete(users).where(eq(users.id, user.id));
});
