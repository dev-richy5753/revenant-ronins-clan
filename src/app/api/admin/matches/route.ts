import { eq } from "drizzle-orm";
import { db } from "@/db";
import { matches, users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { ApiError, readBody } from "@/lib/http";
import { toMatchRow } from "@/lib/match-row";
import { signed } from "@/lib/format";
import { adminMatchInput } from "@/lib/validators";

/** Records a match performance on behalf of a member. */
export const POST = adminRoute(async ({ req, admin }) => {
  const input = await readBody(req, adminMatchInput);
  const [player] = await db
    .select({ id: users.id, name: users.ign, username: users.username })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);
  if (!player) throw new ApiError(422, "That member isn't here.", { userId: "Pick a member." });
  const { userId, ...rest } = input;
  const row = toMatchRow(rest);
  const [created] = await db
    .insert(matches)
    .values({ ...row, userId })
    .returning({ id: matches.id, points: matches.points });
  await record(
    db,
    admin,
    "Recorded match",
    player.name ?? player.username,
    `${row.mode} ${row.gameMode} on ${row.map}, ${row.kills}/${row.deaths}/${row.assists}, ${signed(created.points)} RR`,
  );
  return created;
});
