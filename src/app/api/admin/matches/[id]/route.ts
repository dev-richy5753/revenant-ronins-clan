import { eq } from "drizzle-orm";
import { db } from "@/db";
import { matches, users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { signed } from "@/lib/format";
import { ApiError, readBody, readId } from "@/lib/http";
import { toMatchRow } from "@/lib/match-row";
import { getMatch } from "@/lib/queries";
import { matchInput } from "@/lib/validators";

type P = { id: string };

async function target(rawId: string) {
  const match = await getMatch(readId(rawId));
  if (!match) throw new ApiError(404, "That match is gone.");
  const [player] = await db
    .select({ name: users.ign, username: users.username })
    .from(users)
    .where(eq(users.id, match.userId))
    .limit(1);
  return { match, who: player?.name ?? player?.username ?? `member ${match.userId}` };
}

/** Administrators can correct any logged score, which re-rates the board. */
export const PATCH = adminRoute<P>(async ({ req, params, admin }) => {
  const { match, who } = await target(params.id);
  const input = await readBody(req, matchInput);
  const row = toMatchRow(input);
  const [saved] = await db
    .update(matches)
    .set({ ...row, updatedAt: new Date() })
    .where(eq(matches.id, match.id))
    .returning({ points: matches.points });
  await record(
    db,
    admin,
    "Edited match",
    who,
    `${match.points} RR → ${saved.points} RR (${signed(saved.points - match.points)})`,
  );
  return saved;
});

export const DELETE = adminRoute<P>(async ({ params, admin }) => {
  const { match, who } = await target(params.id);
  await db.delete(matches).where(eq(matches.id, match.id));
  await record(db, admin, "Deleted match", who, `${signed(-match.points)} RR`);
});
