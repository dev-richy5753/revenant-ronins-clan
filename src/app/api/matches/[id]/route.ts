import { eq } from "drizzle-orm";
import { db } from "@/db";
import { matches } from "@/db/schema";
import { canManage, type CurrentUser } from "@/lib/auth";
import { ApiError, members, readBody, readId } from "@/lib/http";
import { toMatchRow } from "@/lib/match-row";
import { getMatch } from "@/lib/queries";
import { matchInput } from "@/lib/validators";

async function ownMatch(rawId: string, user: CurrentUser) {
  const match = await getMatch(readId(rawId));
  if (!match) throw new ApiError(404, "That match is already gone.");
  if (!canManage(user, match.userId)) {
    throw new ApiError(403, "Only the player who logged it can change this match.");
  }
  return match;
}

export const PATCH = members<{ id: string }>(async ({ req, params, user }) => {
  const match = await ownMatch(params.id, user);
  const input = await readBody(req, matchInput);
  const [saved] = await db
    .update(matches)
    .set({ ...toMatchRow(input), updatedAt: new Date() })
    .where(eq(matches.id, match.id))
    .returning({ id: matches.id, points: matches.points });
  return saved;
});

export const DELETE = members<{ id: string }>(async ({ params, user }) => {
  const match = await ownMatch(params.id, user);
  await db.delete(matches).where(eq(matches.id, match.id));
});
