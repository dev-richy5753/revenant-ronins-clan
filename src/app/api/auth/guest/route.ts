import { eq } from "drizzle-orm";
import { db } from "@/db";
import { matches, users } from "@/db/schema";
import { startSession } from "@/lib/auth";
import { open } from "@/lib/http";

/**
 * Temporary guest member sign-in so the clan owner can inspect the member
 * side right away without fighting preview-iframe auth restrictions.
 */
export const POST = open(async () => {
  const username = "Guest_Ronin";
  const usernameKey = username.toLowerCase();

  const guest = await db.transaction(async (tx) => {
    let [row] = await tx
      .select({ id: users.id, username: users.username, status: users.status })
      .from(users)
      .where(eq(users.usernameKey, usernameKey))
      .limit(1);

    if (!row) {
      const [created] = await tx
        .insert(users)
        .values({
          username,
          usernameKey,
          passwordHash: null,
          email: null,
          ign: "Guest Ronin",
          role: "leader",
          tier: "T1",
          main: "MP",
          playRole: "Flex",
          codmRank: "Legendary",
          weapon: "Kilo 141",
          bio: "Temporary guest preview account — exploring Revenant Ronins.",
          crestMotif: "shuriken",
          crestRing: "double",
          crestCount: 4,
          status: "ACTIVE",
          isMember: true,
          isSample: false,
        })
        .returning({ id: users.id, username: users.username, status: users.status });
      row = created;

      const now = Date.now();
      await tx.insert(matches).values([
        {
          userId: row.id,
          mode: "MP",
          gameMode: "Hardpoint",
          map: "Summit",
          kind: "SCRIM",
          won: true,
          placement: null,
          kills: 28,
          deaths: 12,
          assists: 9,
          mvp: true,
          points: 69,
          notes: "Guest preview match.",
          playedAt: new Date(now - 3 * 3_600_000),
          createdAt: new Date(now - 3 * 3_600_000),
          updatedAt: new Date(now - 3 * 3_600_000),
        },
        {
          userId: row.id,
          mode: "MP",
          gameMode: "Search & Destroy",
          map: "Tunisia",
          kind: "RANKED",
          won: true,
          placement: null,
          kills: 11,
          deaths: 4,
          assists: 3,
          mvp: false,
          points: 44,
          notes: "Guest preview match.",
          playedAt: new Date(now - 26 * 3_600_000),
          createdAt: new Date(now - 26 * 3_600_000),
          updatedAt: new Date(now - 26 * 3_600_000),
        },
        {
          userId: row.id,
          mode: "BR",
          gameMode: "Squad",
          map: "Verdansk",
          kind: "RANKED",
          won: true,
          placement: 1,
          kills: 9,
          deaths: 0,
          assists: 4,
          mvp: true,
          points: 107,
          notes: "Guest preview match.",
          playedAt: new Date(now - 50 * 3_600_000),
          createdAt: new Date(now - 50 * 3_600_000),
          updatedAt: new Date(now - 50 * 3_600_000),
        },
      ]);
    }
    return row;
  });

  const token = await startSession(guest.id, { guest: true });
  return { username: guest.username, status: guest.status, token, guest: true };
});
