import { db } from "@/db";
import { matches } from "@/db/schema";
import { posters, readBody } from "@/lib/http";
import { toMatchRow } from "@/lib/match-row";
import { matchInput } from "@/lib/validators";

export const POST = posters(async ({ req, user }) => {
  const input = await readBody(req, matchInput);
  const row = toMatchRow(input);
  const [created] = await db
    .insert(matches)
    .values({ ...row, userId: user.id })
    .returning({ id: matches.id, points: matches.points });
  return created;
});
