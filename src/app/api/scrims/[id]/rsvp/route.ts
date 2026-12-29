import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { scrimRsvps, scrims } from "@/db/schema";
import { ApiError, posters, readId } from "@/lib/http";

/** Toggles the signed-in member's spot. */
export const POST = posters<{ id: string }>(async ({ params, user }) => {
  const scrimId = readId(params.id);
  return db.transaction(async (tx) => {
    // Lock the scrim so the last spot can't be given away twice.
    const [scrim] = await tx
      .select()
      .from(scrims)
      .where(eq(scrims.id, scrimId))
      .limit(1)
      .for("update");
    if (!scrim) throw new ApiError(404, "That scrim was called off.");
    if (scrim.startsAt.getTime() < Date.now()) {
      throw new ApiError(409, "That one has already started.");
    }
    const removed = await tx
      .delete(scrimRsvps)
      .where(and(eq(scrimRsvps.scrimId, scrimId), eq(scrimRsvps.userId, user.id)))
      .returning({ id: scrimRsvps.scrimId });
    if (removed.length > 0) return { going: false };

    const [taken] = await tx
      .select({ n: count() })
      .from(scrimRsvps)
      .where(eq(scrimRsvps.scrimId, scrimId));
    if (taken.n >= scrim.slots) throw new ApiError(409, "Every spot is taken.");
    await tx.insert(scrimRsvps).values({ scrimId, userId: user.id });
    return { going: true };
  });
});
