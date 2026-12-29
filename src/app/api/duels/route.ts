import { and, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { duels, users } from "@/db/schema";
import { ApiError, posters, readBody } from "@/lib/http";
import { duelInput } from "@/lib/validators";

export const POST = posters(async ({ req, user }) => {
  const input = await readBody(req, duelInput);
  if (input.opponentId === user.id) {
    throw new ApiError(422, "You can't duel yourself.", {
      opponentId: "Pick someone else.",
    });
  }
  const [opponent] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, input.opponentId))
    .limit(1);
  if (!opponent) {
    throw new ApiError(422, "That fighter isn't in the clan any more.", {
      opponentId: "Pick someone else.",
    });
  }
  const [running] = await db
    .select({ id: duels.id })
    .from(duels)
    .where(
      and(
        inArray(duels.status, ["PENDING", "ACCEPTED", "REPORTED"]),
        or(
          and(eq(duels.challengerId, user.id), eq(duels.opponentId, opponent.id)),
          and(eq(duels.challengerId, opponent.id), eq(duels.opponentId, user.id)),
        ),
      ),
    )
    .limit(1);
  if (running) {
    throw new ApiError(409, "You two already have a duel open. Finish that one first.");
  }
  const [created] = await db
    .insert(duels)
    .values({ ...input, challengerId: user.id })
    .returning({ id: duels.id });
  return created;
});
