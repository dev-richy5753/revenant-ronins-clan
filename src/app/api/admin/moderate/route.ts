import { eq } from "drizzle-orm";
import { db } from "@/db";
import { announcements, duels, loadouts, matches, scrims, users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { ApiError, readBody } from "@/lib/http";
import { moderateInput } from "@/lib/validators";

/**
 * One door for taking anything off the public site: a match, a loadout, a
 * scrim, a duel or an announcement. Each removal is logged with what it was.
 */
export const POST = adminRoute(async ({ req, admin }) => {
  const { type, id } = await readBody(req, moderateInput);

  switch (type) {
    case "match": {
      const [row] = await db
        .select({ id: matches.id, userId: matches.userId, points: matches.points, map: matches.map })
        .from(matches)
        .where(eq(matches.id, id))
        .limit(1);
      if (!row) throw new ApiError(404, "That match is gone.");
      const [player] = await db
        .select({ name: users.ign, username: users.username })
        .from(users)
        .where(eq(users.id, row.userId));
      await db.delete(matches).where(eq(matches.id, id));
      await record(db, admin, "Removed match", player?.name ?? player?.username, `${row.map}, ${row.points} RR`);
      return { removed: true };
    }
    case "loadout": {
      const [row] = await db
        .select({ id: loadouts.id, name: loadouts.name, userId: loadouts.userId })
        .from(loadouts)
        .where(eq(loadouts.id, id))
        .limit(1);
      if (!row) throw new ApiError(404, "That loadout is gone.");
      const [player] = await db
        .select({ name: users.ign, username: users.username })
        .from(users)
        .where(eq(users.id, row.userId));
      await db.delete(loadouts).where(eq(loadouts.id, id));
      await record(db, admin, "Removed loadout", row.name, `by ${player?.name ?? player?.username}`);
      return { removed: true };
    }
    case "scrim": {
      const [row] = await db.select({ id: scrims.id, title: scrims.title }).from(scrims).where(eq(scrims.id, id)).limit(1);
      if (!row) throw new ApiError(404, "That scrim is gone.");
      await db.delete(scrims).where(eq(scrims.id, id));
      await record(db, admin, "Removed scrim", row.title);
      return { removed: true };
    }
    case "duel": {
      const [row] = await db.select({ id: duels.id, stake: duels.stake, rules: duels.rules }).from(duels).where(eq(duels.id, id)).limit(1);
      if (!row) throw new ApiError(404, "That duel is gone.");
      await db.delete(duels).where(eq(duels.id, id));
      await record(db, admin, "Removed duel", row.rules, `${row.stake} RR stake`);
      return { removed: true };
    }
    case "announcement": {
      const [row] = await db.select({ id: announcements.id, title: announcements.title }).from(announcements).where(eq(announcements.id, id)).limit(1);
      if (!row) throw new ApiError(404, "That announcement is gone.");
      await db.delete(announcements).where(eq(announcements.id, id));
      await record(db, admin, "Removed announcement", row.title);
      return { removed: true };
    }
  }
});
