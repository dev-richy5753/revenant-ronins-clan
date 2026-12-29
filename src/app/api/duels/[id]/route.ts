import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { duels } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import type { DuelStatus } from "@/lib/codm";
import { duelPowers } from "@/lib/duel-rules";
import { ApiError, members, readBody, readId } from "@/lib/http";
import { getDuels } from "@/lib/queries";
import { duelAction, duelEditInput } from "@/lib/validators";

type P = { id: string };

async function load(rawId: string, user: CurrentUser) {
  const [duel] = await getDuels({ id: readId(rawId), limit: 1 });
  if (!duel) throw new ApiError(404, "That duel is gone.");
  return { duel, can: duelPowers(duel, user) };
}

const deny = () => {
  throw new ApiError(403, "That's not your call to make on this duel.");
};

/** Moves the duel on, but only if nobody else moved it first. */
async function advance(
  id: number,
  from: DuelStatus,
  values: Partial<typeof duels.$inferInsert>,
) {
  const changed = await db
    .update(duels)
    .set(values)
    .where(and(eq(duels.id, id), eq(duels.status, from)))
    .returning({ status: duels.status });
  if (changed.length === 0) {
    throw new ApiError(409, "This duel just changed. Refresh and look again.");
  }
  return changed[0];
}

export const POST = members<P>(async ({ req, params, user }) => {
  const input = await readBody(req, duelAction);
  const { duel, can } = await load(params.id, user);

  switch (input.action) {
    case "accept":
      if (!can.accept) deny();
      return advance(duel.id, "PENDING", { status: "ACCEPTED" });
    case "decline":
      if (!can.accept) deny();
      return advance(duel.id, "PENDING", { status: "DECLINED" });
    case "report": {
      if (!can.report) deny();
      if (input.challengerScore === input.opponentScore) {
        throw new ApiError(422, "A duel needs a winner. Play one more.");
      }
      const scores = {
        challengerScore: input.challengerScore,
        opponentScore: input.opponentScore,
        winnerId:
          input.challengerScore > input.opponentScore
            ? duel.challengerId
            : duel.opponentId,
        reportedById: user.id,
      };
      return advance(
        duel.id,
        "ACCEPTED",
        can.referee
          ? { ...scores, status: "SETTLED", settledAt: new Date() }
          : { ...scores, status: "REPORTED" },
      );
    }
    case "confirm":
      if (!can.confirm) deny();
      return advance(duel.id, "REPORTED", { status: "SETTLED", settledAt: new Date() });
    case "dispute":
      if (!can.confirm) deny();
      return advance(duel.id, "REPORTED", {
        status: "ACCEPTED",
        challengerScore: null,
        opponentScore: null,
        winnerId: null,
        reportedById: null,
      });
  }
});

export const PATCH = members<P>(async ({ req, params, user }) => {
  const input = await readBody(req, duelEditInput);
  const { duel, can } = await load(params.id, user);
  if (!can.edit) throw new ApiError(403, "Terms are locked once a duel is answered.");
  await advance(duel.id, "PENDING", input);
  return { id: duel.id };
});

export const DELETE = members<P>(async ({ params, user }) => {
  const { duel, can } = await load(params.id, user);
  if (!can.remove) deny();
  await db.delete(duels).where(eq(duels.id, duel.id));
});
