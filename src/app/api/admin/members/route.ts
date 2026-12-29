import { randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { hashPassword } from "@/lib/auth";
import { STATUSES, type MemberStatus } from "@/lib/codm";
import { ApiError, readBody } from "@/lib/http";
import { getAdminMembers } from "@/lib/queries";
import { adminCreateMemberInput } from "@/lib/validators";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export const GET = adminRoute(async ({ req }) => {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const status = url.searchParams.get("status") ?? "";
  const membership = url.searchParams.get("membership") ?? "";
  const result = await getAdminMembers({ q, status, membership });
  return { ...result, total: result.members.length };
});

/** Adds a member by hand and hands back a temporary password to give them. */
export const POST = adminRoute(async ({ req, admin }) => {
  const input = await readBody(req, adminCreateMemberInput);
  const usernameKey = input.username.toLowerCase();
  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.usernameKey, usernameKey))
    .limit(1);
  if (taken) throw new ApiError(409, "That username is taken.", { username: "Taken." });
  if (input.email) {
    const [dupe] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (dupe) throw new ApiError(409, "That email is already registered.", { email: "In use." });
  }
  const password = Array.from(
    { length: 12 },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
  const [created] = await db
    .insert(users)
    .values({
      username: input.username,
      usernameKey,
      email: input.email,
      passwordHash: await hashPassword(password),
      main: input.main,
      tier: input.tier,
      role: input.role,
      status: input.status,
      playRole: input.playRole,
      bio: input.bio,
      crestMotif: "blade",
      crestRing: "thin",
      crestCount: 4,
    })
    .returning({ id: users.id, username: users.username });
  await record(
    db,
    admin,
    "Added member",
    created.username,
    `${input.tier}, ${input.status.toLowerCase()}`,
  );
  return { id: created.id, username: created.username, password };
});

