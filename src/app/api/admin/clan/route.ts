import { eq } from "drizzle-orm";
import { db } from "@/db";
import { clan, users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { readBody } from "@/lib/http";
import { adminClanInput } from "@/lib/validators";

/**
 * Clan details and landing page content live in one row, so one route owns
 * both. Everything here shows up on the public site immediately.
 */
export const PATCH = adminRoute(async ({ req, admin }) => {
  const input = await readBody(req, adminClanInput);
  const [before] = await db.select().from(clan).where(eq(clan.id, 1)).limit(1);
  await db
    .update(clan)
    .set({
      motto: input.motto,
      about: input.about,
      recruiting: input.recruiting,
      requirements: input.requirements,
      discordUrl: input.discordUrl,
      intro: input.intro,
      promoTitle: input.promoTitle,
      promoBody: input.promoBody,
      promoCta: input.promoCta,
      promoHref: input.promoHref,
      heroImage: input.heroImage,
      featured: input.featured.length ? input.featured : null,
      statsOverride: input.statsOverride,
      updatedAt: new Date(),
    })
    .where(eq(clan.id, 1));

  const changed: string[] = [];
  if (before) {
    for (const key of [
      "motto",
      "about",
      "recruiting",
      "requirements",
      "discordUrl",
      "intro",
      "promoTitle",
      "promoBody",
      "promoCta",
      "promoHref",
      "heroImage",
    ] as const) {
      if (String(before[key] ?? "") !== String(input[key] ?? "")) changed.push(key);
    }
    if (JSON.stringify(before.featured ?? []) !== JSON.stringify(input.featured)) {
      changed.push("featured players");
    }
    if (JSON.stringify(before.statsOverride ?? null) !== JSON.stringify(input.statsOverride)) {
      changed.push("statistics");
    }
  }
  await record(
    db,
    admin,
    "Updated clan and landing page",
    changed.length ? changed.join(", ") : "no changes",
    input.featured.length ? `banners: ${input.featured.join(", ")}` : null,
  );
  return { updated: changed.length };
});

/** Member names, for the featured-player picker. */
export const GET = adminRoute(async () => {
  const rows = await db
    .select({ username: users.username, name: users.ign, tier: users.tier, main: users.main })
    .from(users)
    .where(eq(users.isMember, true))
    .limit(400);
  const [clanRow] = await db.select().from(clan).where(eq(clan.id, 1)).limit(1);
  return {
    clan: clanRow ?? null,
    members: rows.map((r) => ({
      username: r.username,
      name: r.name ?? r.username,
      tier: r.tier,
      main: r.main,
    })),
  };
});
