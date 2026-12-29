import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, members } from "@/lib/http";

/** Removes every sample fighter. Their matches, scrims and duels go with them. */
export const DELETE = members(async ({ user }) => {
  if (user.role !== "leader") {
    throw new ApiError(403, "Only the leader can clear sample data.");
  }
  const removed = await db
    .delete(users)
    .where(eq(users.isSample, true))
    .returning({ id: users.id });
  return { removed: removed.length };
});
