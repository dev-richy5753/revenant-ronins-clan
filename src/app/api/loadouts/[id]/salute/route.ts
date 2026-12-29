import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { loadoutSalutes, loadouts } from "@/db/schema";
import { ApiError, posters, readId } from "@/lib/http";

/** Toggles the signed-in member's salute and returns the new count. */
export const POST = posters<{ id: string }>(async ({ params, user }) => {
  const loadoutId = readId(params.id);
  const [exists] = await db
    .select({ id: loadouts.id })
    .from(loadouts)
    .where(eq(loadouts.id, loadoutId))
    .limit(1);
  if (!exists) throw new ApiError(404, "That loadout is gone.");

  const mine = and(
    eq(loadoutSalutes.loadoutId, loadoutId),
    eq(loadoutSalutes.userId, user.id),
  );
  const removed = await db
    .delete(loadoutSalutes)
    .where(mine)
    .returning({ id: loadoutSalutes.loadoutId });
  if (removed.length === 0) {
    await db
      .insert(loadoutSalutes)
      .values({ loadoutId, userId: user.id })
      .onConflictDoNothing();
  }
  const [total] = await db
    .select({ n: count() })
    .from(loadoutSalutes)
    .where(eq(loadoutSalutes.loadoutId, loadoutId));
  return { saluted: removed.length === 0, salutes: total.n };
});
