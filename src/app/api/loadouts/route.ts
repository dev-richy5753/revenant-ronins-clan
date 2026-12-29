import { db } from "@/db";
import { loadouts } from "@/db/schema";
import { posters, readBody } from "@/lib/http";
import { loadoutInput } from "@/lib/validators";

export const POST = posters(async ({ req, user }) => {
  const input = await readBody(req, loadoutInput);
  const [created] = await db
    .insert(loadouts)
    .values({ ...input, userId: user.id })
    .returning({ id: loadouts.id });
  return created;
});
