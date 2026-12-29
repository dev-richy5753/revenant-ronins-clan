import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt, or } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { adminSessions, admins } from "@/db/schema";
import { ApiError, clearThrottle, throttle } from "./http";
import { sessionCookieOptions, verifyPassword } from "./auth";

const COOKIE = "rr_admin";
const SESSION_DAYS = 7;

export type CurrentAdmin = {
  id: number;
  username: string;
  role: "owner" | "admin";
};

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

async function candidateAdminTokens(): Promise<string[]> {
  const list = await headers();
  const out: string[] = [];
  const fromCookie = (await cookies()).get(COOKIE)?.value?.trim();
  if (fromCookie) out.push(fromCookie);
  const fromHeader = list.get("x-rr-admin")?.trim();
  if (fromHeader && !out.includes(fromHeader)) out.push(fromHeader);
  const auth = list.get("authorization")?.trim();
  if (auth && /^bearer\s+/i.test(auth)) {
    const bearer = auth.replace(/^bearer\s+/i, "").trim();
    if (bearer && !out.includes(bearer)) out.push(bearer);
  }
  return out;
}

async function guestAdminUrlToken(): Promise<string | null> {
  const list = await headers();
  const direct = list.get("x-rg-token")?.trim();
  if (direct) return direct;
  for (const raw of [list.get("x-url"), list.get("referer")]) {
    if (!raw) continue;
    try {
      const tok = new URL(raw).searchParams.get("_rg")?.trim();
      if (tok) return tok;
    } catch {
      // Not a full URL.
    }
  }
  return null;
}

export async function readAdminTokens() {
  return candidateAdminTokens();
}

export async function startAdminSession(adminId: number, options?: { guest?: boolean }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date()));
  await db
    .insert(adminSessions)
    .values({ id: digest(token), adminId, isGuest: Boolean(options?.guest), expiresAt });
  (await cookies()).set(COOKIE, token, {
    ...(await sessionCookieOptions()),
    expires: expiresAt,
  });
  await db
    .update(admins)
    .set({ lastSeenAt: new Date() })
    .where(eq(admins.id, adminId));
  return token;
}

export async function endAdminSession() {
  const tokens = await candidateAdminTokens();
  const guestTok = await guestAdminUrlToken();
  if (guestTok && !tokens.includes(guestTok)) tokens.push(guestTok);
  for (const token of tokens) {
    await db.delete(adminSessions).where(eq(adminSessions.id, digest(token)));
  }
  (await cookies()).set(COOKIE, "", { ...(await sessionCookieOptions()), maxAge: 0 });
}

export const getAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const tokens = await candidateAdminTokens();
  const guestTok = await guestAdminUrlToken();
  const checks: { token: string; allowGuestOnly: boolean }[] = [
    ...tokens.map((token) => ({ token, allowGuestOnly: false })),
    ...(guestTok ? [{ token: guestTok, allowGuestOnly: true }] : []),
  ];
  if (checks.length === 0) return null;
  for (const item of checks) {
    const [row] = await db
      .select({ id: admins.id, username: admins.username, role: admins.role })
      .from(adminSessions)
      .innerJoin(admins, eq(admins.id, adminSessions.adminId))
      .where(
        and(
          eq(adminSessions.id, digest(item.token)),
          gt(adminSessions.expiresAt, new Date()),
          ...(item.allowGuestOnly ? [eq(adminSessions.isGuest, true)] : []),
        ),
      )
      .limit(1);
    if (row) return row;
  }
  return null;
});

/** Only another admin page may be used as the way back, so nobody can be
 *  bounced somewhere unexpected (or into a redirect loop). */
export const safeAdminPath = (path: string | undefined) =>
  path && /^\/admin\/[a-z-]+$/.test(path) ? path : "/admin/overview";

/** For every admin page and admin API route. */
export async function requireAdmin(returnTo?: string): Promise<CurrentAdmin> {
  const admin = await getAdmin();
  if (!admin) redirect(`/admin?next=${encodeURIComponent(returnTo ?? "/admin/overview")}`);
  return admin;
}

/** Used by the API layer, which answers with JSON rather than redirecting. */
export async function requireAdminApi(): Promise<CurrentAdmin> {
  const admin = await getAdmin();
  if (!admin) throw new ApiError(401, "Your admin session ended. Sign in again.");
  return admin;
}

export async function signInAdmin(username: string, password: string, ip: string) {
  const byName = `admin-login:${username.trim().toLowerCase()}`;
  const byIp = `admin-login-ip:${ip}`;
  throttle(byName, 10, 10 * 60_000);
  throttle(byIp, 25, 10 * 60_000);
  const key = username.trim().toLowerCase();
  const [row] = await db
    .select()
    .from(admins)
    .where(or(eq(admins.usernameKey, key), eq(admins.email, key)))
    .limit(1);
  if (!(await verifyPassword(password, row?.passwordHash ?? null))) {
    throw new ApiError(401, "Those administrator details don't match.");
  }
  // Only failures should accumulate, so a legitimate administrator isn't locked
  // out by signing in from a few devices.
  clearThrottle(byName);
  clearThrottle(byIp);
  return { id: row.id, username: row.username, role: row.role };
}
