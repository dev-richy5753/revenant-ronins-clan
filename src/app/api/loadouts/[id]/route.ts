import { eq } from "drizzle-orm";
import { db } from "@/db";
import { loadouts } from "@/db/schema";
import { canManage, type CurrentUser } from "@/lib/auth";
import { ApiError, members, readBody, readId } from "@/lib/http";
import { loadoutInput } from "@/lib/validators";

async function ownLoadout(rawId: string, user: CurrentUser) {
  const [row] = await db
    .select({ id: loadouts.id, userId: loadouts.userId })
    .from(loadouts)
    .where(eq(loadouts.id, readId(rawId)))
    .limit(1);
  if (!row) throw new ApiError(404, "That loadout is already gone.");
  if (!canManage(user, row.userId)) {
    throw new ApiError(403, "Only the player who built it can change this loadout.");
  }
  return row;
}

export const PATCH = members<{ id: string }>(async ({ req, params, user }) => {
  const row = await ownLoadout(params.id, user);
  const input = await readBody(req, loadoutInput);
  await db
    .update(loadouts)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(loadouts.id, row.id));
  return { id: row.id };
});

export const DELETE = members<{ id: string }>(async ({ params, user }) => {
  const row = await ownLoadout(params.id, user);
  await db.delete(loadouts).where(eq(loadouts.id, row.id));
});
