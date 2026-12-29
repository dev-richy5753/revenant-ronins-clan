import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { scrimRsvps, scrims, users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { readBody } from "@/lib/http";
import { adminScrimInput } from "@/lib/validators";

export const GET = adminRoute(async () => {
  const rows = await db
    .select({ scrim: scrims, host: users.username, hostIgn: users.ign })
    .from(scrims)
    .innerJoin(users, eq(users.id, scrims.hostId))
    .orderBy(desc(scrims.startsAt))
    .limit(200);
  return {
    scrims: await Promise.all(
      rows.map(async (r) => ({
        ...r.scrim,
        hostName: r.hostIgn ?? r.host,
        going: (
          await db
            .select({ id: users.id, name: users.ign, username: users.username })
            .from(scrimRsvps)
            .innerJoin(users, eq(users.id, scrimRsvps.userId))
            .where(eq(scrimRsvps.scrimId, r.scrim.id))
        ).map((g) => ({ id: g.id, name: g.name ?? g.username })),
      })),
    ),
  };
});

export const POST = adminRoute(async ({ req, admin }) => {
  const input = await readBody(req, adminScrimInput);
  // A scrim the clan books belongs to the clan: the leader hosts it.
  const [host] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "leader"))
    .limit(1);
  if (!host) throw new Error("The clan has no leader to host this scrim.");
  const [created] = await db
    .insert(scrims)
    .values({
      ...input,
      startsAt: new Date(input.startsAt),
      hostId: host.id,
      duration: input.duration,
      location: input.location,
    })
    .returning({ id: scrims.id, title: scrims.title });
  await record(
    db,
    admin,
    "Created scrim",
    created.title,
    `${new Date(input.startsAt).toISOString().slice(0, 16).replace("T", " ")} UTC, ${input.slots} slots`,
  );
  return created;
});
