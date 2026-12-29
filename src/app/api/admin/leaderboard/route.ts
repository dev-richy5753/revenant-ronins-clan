import { eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { readBody } from "@/lib/http";
import { adminLeaderboardInput } from "@/lib/validators";

/** Bulk leaderboard resets. Individual edits live on the member route. */
export const POST = adminRoute(async ({ req, admin }) => {
  const input = await readBody(req, adminLeaderboardInput);
  if (input.action === "reset-adjustments") {
    const touched = await db
      .update(users)
      .set({ rrAdjust: 0 })
      .where(ne(users.rrAdjust, 0))
      .returning({ id: users.id });
    await record(
      db,
      admin,
      "Reset manual points",
      `${touched.length} members`,
      "every hand-made adjustment cleared",
    );
    return { reset: touched.length };
  }
  const touched = await db
    .update(users)
    .set({ rankOverride: null })
    .where(eq(users.isSample, false))
    .returning({ id: users.id, rankOverride: users.rankOverride });
  await db.update(users).set({ rankOverride: null });
  await record(
    db,
    admin,
    "Reset pinned rankings",
    `${touched.length} rows`,
    "the board goes back to rating order",
  );
  return { reset: touched.length };
});
