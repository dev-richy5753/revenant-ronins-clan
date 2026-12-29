import { db } from "@/db";
import { scrimRsvps, scrims } from "@/db/schema";
import { posters, readBody } from "@/lib/http";
import { scrimInput } from "@/lib/validators";

export const POST = posters(async ({ req, user }) => {
  const input = await readBody(req, scrimInput);
  const id = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(scrims)
      .values({ ...input, startsAt: new Date(input.startsAt), hostId: user.id })
      .returning({ id: scrims.id });
    // Whoever calls the scrim is in it.
    await tx.insert(scrimRsvps).values({ scrimId: created.id, userId: user.id });
    return created.id;
  });
  return { id };
});
