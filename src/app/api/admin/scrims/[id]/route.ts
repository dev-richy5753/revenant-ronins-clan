import { and, count, eq, inArray, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { scrimRsvps, scrims, users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { ApiError, readBody, readId } from "@/lib/http";
import { adminRosterInput, adminScrimInput } from "@/lib/validators";

type P = { id: string };

async function scrim(id: number) {
  const [row] = await db.select().from(scrims).where(eq(scrims.id, id)).limit(1);
  if (!row) throw new ApiError(404, "That scrim is gone.");
  return row;
}

export const PATCH = adminRoute<P>(async ({ req, params, admin }) => {
  const target = await scrim(readId(params.id));
  const input = await readBody(req, adminScrimInput);
  const changes = (
    [
      ["title", target.title, input.title],
      ["status", target.status, input.status],
      ["slots", target.slots, input.slots],
      ["opponent", target.opponent, input.opponent],
      ["location", target.location, input.location],
      ["start", target.startsAt.toISOString(), input.startsAt],
    ] as const
  )
    .filter(([, before, after]) => String(before ?? "") !== String(after ?? ""))
    .map(([field]) => field);

  // Never leave more players booked than there are slots.
  if (input.slots < target.slots) {
    const [booked] = await db
      .select({ n: count() })
      .from(scrimRsvps)
      .where(eq(scrimRsvps.scrimId, target.id));
    if (booked.n > input.slots) {
      throw new ApiError(409, `${booked.n} players are booked. Remove some before cutting slots.`);
    }
  }
  await db.transaction(async (tx) => {
    await tx
      .update(scrims)
      .set({
        ...input,
        startsAt: new Date(input.startsAt),
        updatedAt: new Date(),
      })
      .where(eq(scrims.id, target.id));
    await record(
      tx,
      admin,
      input.status === "CANCELLED" && target.status !== "CANCELLED"
        ? "Cancelled scrim"
        : input.status === "COMPLETED" && target.status !== "COMPLETED"
          ? "Completed scrim"
          : "Edited scrim",
      input.title,
      changes.join(", ").slice(0, 240) || "no changes",
    );
  });
});

/** Assigns exactly these players to the scrim. */
export const POST = adminRoute<P>(async ({ req, params, admin }) => {
  const target = await scrim(readId(params.id));
  const { userIds } = await readBody(req, adminRosterInput);
  const unique = [...new Set(userIds)];
  if (unique.length > target.slots) {
    throw new ApiError(409, `That's ${unique.length} players for ${target.slots} slots.`);
  }
  const valid = await db
    .select({ id: users.id, name: users.ign, username: users.username })
    .from(users)
    .where(unique.length ? inArray(users.id, unique) : eq(users.id, -1));
  if (valid.length !== unique.length) {
    throw new ApiError(422, "One of those players no longer exists.");
  }
  await db.transaction(async (tx) => {
    if (unique.length) {
      await tx.delete(scrimRsvps).where(
        and(eq(scrimRsvps.scrimId, target.id), notInArray(scrimRsvps.userId, unique)),
      );
      await tx
        .insert(scrimRsvps)
        .values(unique.map((userId) => ({ scrimId: target.id, userId })))
        .onConflictDoNothing();
    } else {
      await tx.delete(scrimRsvps).where(eq(scrimRsvps.scrimId, target.id));
    }
    await record(
      tx,
      admin,
      "Assigned scrim roster",
      target.title,
      valid.map((v) => v.name ?? v.username).join(", ").slice(0, 240) || "cleared",
    );
  });
  return { assigned: valid.length };
});

export const DELETE = adminRoute<P>(async ({ params, admin }) => {
  const target = await scrim(readId(params.id));
  await db.transaction(async (tx) => {
    await tx.delete(scrims).where(eq(scrims.id, target.id));
    await record(tx, admin, "Deleted scrim", target.title);
  });
});
