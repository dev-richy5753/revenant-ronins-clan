import { eq } from "drizzle-orm";
import { db } from "@/db";
import { announcements } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { ApiError, readBody, readId } from "@/lib/http";
import { announcementInput } from "@/lib/validators";

type P = { id: string };

async function find(id: number) {
  const [row] = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
  if (!row) throw new ApiError(404, "That announcement is gone.");
  return row;
}

export const PATCH = adminRoute<P>(async ({ req, params, admin }) => {
  const target = await find(readId(params.id));
  const input = await readBody(req, announcementInput);
  await db.update(announcements).set(input).where(eq(announcements.id, target.id));
  await record(db, admin, "Edited announcement", input.title);
  return { id: target.id };
});

export const DELETE = adminRoute<P>(async ({ params, admin }) => {
  const target = await find(readId(params.id));
  await db.delete(announcements).where(eq(announcements.id, target.id));
  await record(db, admin, "Deleted announcement", target.title);
});
