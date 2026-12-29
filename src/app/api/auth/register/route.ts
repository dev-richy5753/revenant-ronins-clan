import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, startSession } from "@/lib/auth";
import { ApiError, open, readBody, throttle } from "@/lib/http";
import { registerInputV2 } from "@/lib/validators";

export const POST = open(async ({ req }) => {
  const input = await readBody(req, registerInputV2);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  throttle(`register:${ip}`, 20, 60 * 60_000);

  const usernameKey = input.username.toLowerCase();
  const passwordHash = await hashPassword(input.password);
  if (input.email) {
    const [dupe] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (dupe) {
      throw new ApiError(409, "That email is already registered.", {
        email: "Already in use. Sign in instead.",
      });
    }
  }

  const user = await db.transaction(async (tx) => {
    // One sign-up at a time, so two people can't both be "first".
    await tx.execute(sql`select pg_advisory_xact_lock(7270011)`);
    const [taken] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.usernameKey, usernameKey))
      .limit(1);
    if (taken) {
      throw new ApiError(409, "That username is taken.", {
        username: "Taken. Try another.",
      });
    }
    const [real] = await tx
      .select({ n: count() })
      .from(users)
      .where(eq(users.isSample, false));
    // The first account has nobody to approve it, so it leads and is active.
    // Everyone after that waits in the approval queue.
    const first = real.n === 0;
    const [created] = await tx
      .insert(users)
      .values({
        username: input.username,
        usernameKey,
        passwordHash,
        email: input.email,
        main: input.main,
        playRole: input.playRole,
        codmRank: input.codmRank,
        codmUid: input.codmUid,
        bio: input.bio,
        role: first ? "leader" : "member",
        tier: first ? "T1" : "TRIAL",
        status: first ? "ACTIVE" : "PENDING",
        crestMotif: input.crest.motif,
        crestRing: input.crest.ring,
        crestCount: input.crest.count,
      })
      .returning({ id: users.id, role: users.role, status: users.status });
    return created;
  });

  const token = await startSession(user.id);
  return { role: user.role, status: user.status, token };
});
