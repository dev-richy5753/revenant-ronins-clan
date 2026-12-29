import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isStaff } from "@/lib/auth";
import { ApiError, members, readBody, readId } from "@/lib/http";
import { memberInput } from "@/lib/validators";

async function findMember(rawId: string) {
  const [row] = await db
    .select({ id: users.id, role: users.role, isSample: users.isSample })
    .from(users)
    .where(eq(users.id, readId(rawId)))
    .limit(1);
  if (!row) throw new ApiError(404, "That member already left.");
  return row;
}

export const PATCH = members<{ id: string }>(async ({ req, params, user }) => {
  if (!isStaff(user)) throw new ApiError(403, "Only officers can do that.");
  const input = await readBody(req, memberInput);
  const member = await findMember(params.id);

  if (input.role && input.role !== member.role) {
    if (user.role !== "leader") {
      throw new ApiError(403, "Only the leader can change ranks.");
    }
    if (member.isSample) {
      throw new ApiError(409, "Sample fighters can't hold a rank.");
    }
    if (member.id === user.id) {
      throw new ApiError(409, "Make someone else leader first, and you'll step down.");
    }
  }

  await db.transaction(async (tx) => {
    // There's always exactly one leader: handing it over steps you down.
    if (input.role === "leader" && member.id !== user.id) {
      await tx.update(users).set({ role: "officer" }).where(eq(users.id, user.id));
    }
    if (input.role || input.tier) {
      await tx
        .update(users)
        .set({
          ...(input.role ? { role: input.role } : {}),
          ...(input.tier ? { tier: input.tier } : {}),
        })
        .where(eq(users.id, member.id));
    }
  });
});

export const DELETE = members<{ id: string }>(async ({ params, user }) => {
  if (user.role !== "leader") {
    throw new ApiError(403, "Only the leader can remove members.");
  }
  const member = await findMember(params.id);
  if (member.id === user.id) {
    throw new ApiError(409, "You can't remove yourself here. Use Settings.");
  }
  await db.delete(users).where(eq(users.id, member.id));
});
