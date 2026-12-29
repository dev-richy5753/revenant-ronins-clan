import { endAdminSession, getAdmin, signInAdmin, startAdminSession } from "@/lib/admin-auth";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { db } from "@/db";
import { ApiError, open, readBody } from "@/lib/http";
import { adminLoginInput } from "@/lib/validators";

export const GET = open(async () => {
  const admin = await getAdmin();
  if (!admin) throw new ApiError(401, "Not signed in as an administrator.");
  return { admin };
});

export const POST = open(async ({ req }) => {
  const input = await readBody(req, adminLoginInput);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const admin = await signInAdmin(input.username, input.password, ip);
  const token = await startAdminSession(admin.id);
  await record(db, admin, "Signed in", admin.username, `from ${ip}`);
  return { username: admin.username, role: admin.role, token };
});

export const DELETE = adminRoute(async ({ admin }) => {
  await record(db, admin, "Signed out", admin.username);
  await endAdminSession();
});
