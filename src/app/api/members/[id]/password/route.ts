import { randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";
import { ApiError, members, readId } from "@/lib/http";

// No 0/O or 1/l/I: this gets read out over voice chat.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/**
 * Accounts have no email, so a forgotten password is fixed by the leader: this
 * sets a temporary one and shows it once.
 */
export const POST = members<{ id: string }>(async ({ params, user }) => {
  if (user.role !== "leader") {
    throw new ApiError(403, "Only the leader can reset passwords.");
  }
  const id = readId(params.id);
  if (id === user.id) throw new ApiError(409, "Change your own password in Settings.");
  const [member] = await db
    .select({ id: users.id, isSample: users.isSample })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!member) throw new ApiError(404, "That member already left.");
  if (member.isSample) throw new ApiError(409, "Sample fighters can't sign in.");

  const password = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(password) })
    .where(eq(users.id, id));
  await db.delete(sessions).where(eq(sessions.userId, id));
  return { password };
});
