import { eq } from "drizzle-orm";
import { db } from "@/db";
import { clan } from "@/db/schema";
import { ApiError, members, readBody } from "@/lib/http";
import { clanInput } from "@/lib/validators";

export const PATCH = members(async ({ req, user }) => {
  if (user.role !== "leader") {
    throw new ApiError(403, "Only the clan leader can edit this.");
  }
  const input = await readBody(req, clanInput);
  await db
    .update(clan)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(clan.id, 1));
});
