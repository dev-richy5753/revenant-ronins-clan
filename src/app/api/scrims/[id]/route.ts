import { eq } from "drizzle-orm";
import { db } from "@/db";
import { scrims } from "@/db/schema";
import { canManage, type CurrentUser } from "@/lib/auth";
import { ApiError, members, readBody, readId } from "@/lib/http";
import { scrimInput } from "@/lib/validators";

async function ownScrim(rawId: string, user: CurrentUser) {
  const [row] = await db
    .select({ id: scrims.id, hostId: scrims.hostId })
    .from(scrims)
    .where(eq(scrims.id, readId(rawId)))
    .limit(1);
  if (!row) throw new ApiError(404, "That scrim is already gone.");
  if (!canManage(user, row.hostId)) {
    throw new ApiError(403, "Only the host can change this scrim.");
  }
  return row;
}

export const PATCH = members<{ id: string }>(async ({ req, params, user }) => {
  const row = await ownScrim(params.id, user);
  const input = await readBody(req, scrimInput);
  await db
    .update(scrims)
    .set({ ...input, startsAt: new Date(input.startsAt), updatedAt: new Date() })
    .where(eq(scrims.id, row.id));
  return { id: row.id };
});

export const DELETE = members<{ id: string }>(async ({ params, user }) => {
  const row = await ownScrim(params.id, user);
  await db.delete(scrims).where(eq(scrims.id, row.id));
});
