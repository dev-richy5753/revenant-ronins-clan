import path from "node:path";
import { and, eq, or } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./index";
import { admins, clan, users } from "./schema";
import { hashPassword } from "@/lib/auth";
import { seed } from "./sample";

const LOCK_ID = 7_270_010;

/**
 * Runs once when the server starts. Creates the tables if they aren't there
 * yet, fills an empty database with starter content, and makes sure the
 * administrator and owner accounts from the environment exist. Safe to run
 * every time: once things are set up it does nothing.
 */
export async function bootstrapDatabase() {
  if (process.env.NODE_ENV === "production") {
    const missingPasswords = ["ADMIN_PASSWORD", "OWNER_PASSWORD"].filter(
      (name) => !process.env[name]?.trim(),
    );
    if (missingPasswords.length > 0) {
      throw new Error(
        `Missing required production environment variables: ${missingPasswords.join(", ")}`,
      );
    }
  }

  const client = await pool.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [LOCK_ID]);
    // Safe every start: the migrator skips what it has already applied.
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    const existing = await db.select({ id: clan.id }).from(clan).limit(1);
    if (existing.length === 0) await db.transaction((tx) => seed(tx));
    await ensureAdmin();
    await ensureOwner();
  } finally {
    await client.query("select pg_advisory_unlock($1)", [LOCK_ID]).catch(() => undefined);
    client.release();
  }
}

/**
 * The first administrator comes from the environment, so the password never
 * lives in the code a browser downloads. It can be changed in Admin > Settings,
 * and a restart never overwrites a password that was changed there.
 */
async function ensureAdmin() {
  const username = (process.env.ADMIN_USERNAME ?? "admin").trim().slice(0, 24) || "admin";
  const email =
    (process.env.ADMIN_EMAIL ?? "Richardezihe73@gmail.com").trim().toLowerCase().slice(0, 160) ||
    null;
  const [existing] = await db.select().from(admins).limit(1);

  if (!existing) {
    await db.insert(admins).values({
      username,
      usernameKey: username.toLowerCase(),
      email,
      passwordHash: await hashPassword(process.env.ADMIN_PASSWORD ?? "richy"),
      role: "owner",
    });
    console.log(
      `[ronins] Administrator "${username}"${email ? ` (${email})` : ""} is ready. Sign in at /admin.`,
    );
    return;
  }
  // Fill in an address added to the environment later, without touching the
  // password: only the administrator changes that.
  if (email && existing.email !== email) {
    await db.update(admins).set({ email }).where(eq(admins.id, existing.id));
    console.log(`[ronins] Administrator sign-in now also accepts ${email}.`);
  }
}

/**
 * The account the clan runs on, so nobody has to register before they can use
 * the site. Created once, from the environment, and never re-created after it
 * has been deleted on purpose.
 */
async function ensureOwner() {
  const [row] = await db.select({ seeded: clan.ownerSeeded }).from(clan).limit(1);
  if (row?.seeded) return;

  const email = (process.env.OWNER_EMAIL ?? "Richardezihe73@gmail.com").trim().toLowerCase();
  const username = (process.env.OWNER_USERNAME ?? "Richy").trim().slice(0, 16) || "Richy";
  const password = process.env.OWNER_PASSWORD ?? "richy";

  if (email || password) {
    const taken = await db
      .select({ id: users.id })
      .from(users)
      .where(
        or(
          email ? eq(users.email, email) : eq(users.id, -1),
          eq(users.usernameKey, username.toLowerCase()),
        ),
      )
      .limit(1);
    if (taken.length === 0) {
      // Exactly one leader: if someone signed up first, they keep it.
      const [leader] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "leader"), eq(users.isSample, false)))
        .limit(1);
      await db.insert(users).values({
        username,
        usernameKey: username.toLowerCase(),
        email: email || null,
        passwordHash: await hashPassword(password),
        role: leader ? "officer" : "leader",
        tier: "T1",
        main: "MP",
        playRole: "Slayer",
        status: "ACTIVE",
        bio: "Runs this clan.",
        crestMotif: "blade",
        crestRing: "thick",
        crestCount: 4,
      });
      console.log(
        `[ronins] Member "${username}"${email ? ` (${email})` : ""} is ready to sign in.`,
      );
    }
  }
  await db.update(clan).set({ ownerSeeded: true }).where(eq(clan.id, 1));
}
