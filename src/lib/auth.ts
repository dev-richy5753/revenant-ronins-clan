import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users, type User } from "@/db/schema";

const COOKIE = "rr_session";
const SESSION_DAYS = 30;
const KEY_LENGTH = 64;
const COST = { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };

export type CurrentUser = Omit<User, "passwordHash" | "usernameKey">;

/* ------------------------------------------------------------ Passwords */

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password.normalize("NFKC"), salt, KEY_LENGTH, COST, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

/**
 * Always does the full amount of work, even with no stored hash, so response
 * time doesn't reveal whether a username exists.
 */
export async function verifyPassword(password: string, stored: string | null) {
  const [scheme, salt64, key64] = (stored ?? "").split("$");
  const usable = scheme === "scrypt" && Boolean(salt64) && Boolean(key64);
  const salt = usable ? Buffer.from(salt64, "base64") : randomBytes(16);
  const expected = usable ? Buffer.from(key64, "base64") : randomBytes(KEY_LENGTH);
  const actual = await derive(password, salt);
  return usable && expected.length === actual.length && timingSafeEqual(actual, expected);
}

/* ------------------------------------------------------------- Sessions */

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Detect HTTPS even when a reverse proxy terminates TLS without setting
 * `x-forwarded-proto: https`. Getting this right matters inside cross-site
 * preview iframes, where `SameSite=Lax` cookies are silently discarded.
 */
export async function isHttpsRequest() {
  const list = await headers();
  const proto = list.get("x-forwarded-proto")?.split(",")[0].trim().toLowerCase();
  if (proto === "https") return true;
  if ((list.get("forwarded") ?? "").toLowerCase().includes("proto=https")) return true;
  if (list.get("x-forwarded-ssl")?.trim().toLowerCase() === "on") return true;
  if (list.get("x-url")?.trim().toLowerCase().startsWith("https://")) return true;
  if (list.get("origin")?.trim().toLowerCase().startsWith("https://")) return true;
  if (list.get("referer")?.trim().toLowerCase().startsWith("https://")) return true;
  return false;
}

/**
 * Over HTTPS the cookie is SameSite=None + Partitioned so sign-in also works
 * when the app is shown inside another site's frame. Cross-site writes are
 * blocked separately: see `assertSameApp` in lib/http.ts.
 */
export async function sessionCookieOptions() {
  const https = await isHttpsRequest();
  return {
    httpOnly: true,
    path: "/",
    secure: https,
    sameSite: https ? ("none" as const) : ("lax" as const),
    ...(https ? { partitioned: true } : {}),
  };
}

/**
 * Collects every candidate session token on the current request: the HttpOnly
 * cookie first, then the same-origin header fallback used when a browser or
 * iframe blocks third-party cookies.
 */
async function candidateTokens(cookieName: string, headerName: string): Promise<string[]> {
  const list = await headers();
  const out: string[] = [];
  const fromCookie = (await cookies()).get(cookieName)?.value?.trim();
  if (fromCookie) out.push(fromCookie);
  const fromHeader = list.get(headerName)?.trim();
  if (fromHeader && !out.includes(fromHeader)) out.push(fromHeader);
  const auth = list.get("authorization")?.trim();
  if (auth && /^bearer\s+/i.test(auth)) {
    const bearer = auth.replace(/^bearer\s+/i, "").trim();
    if (bearer && !out.includes(bearer)) out.push(bearer);
  }
  return out;
}

export async function readUserToken() {
  return (await candidateTokens(COOKIE, "x-rr-session"))[0] ?? null;
}

/** Reads a guest-only preview token from the current URL or Referer (?_rg=). */
async function guestUrlToken(): Promise<string | null> {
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

export async function startSession(userId: number, options?: { guest?: boolean }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db
    .insert(sessions)
    .values({ id: digest(token), userId, isGuest: Boolean(options?.guest), expiresAt });
  (await cookies()).set(COOKIE, token, {
    ...(await sessionCookieOptions()),
    expires: expiresAt,
  });
  return token;
}

export async function endSession() {
  const tokens = await candidateTokens(COOKIE, "x-rr-session");
  const guestTok = await guestUrlToken();
  if (guestTok && !tokens.includes(guestTok)) tokens.push(guestTok);
  for (const token of tokens) {
    await db.delete(sessions).where(eq(sessions.id, digest(token)));
  }
  (await cookies()).set(COOKIE, "", { ...(await sessionCookieOptions()), maxAge: 0 });
}

/** Signs the user out everywhere except the browser making this request. */
export async function endOtherSessions(userId: number) {
  const keep = new Set((await candidateTokens(COOKIE, "x-rr-session")).map(digest));
  const all = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(eq(sessions.userId, userId));
  for (const s of all) {
    if (!keep.has(s.id)) await db.delete(sessions).where(eq(sessions.id, s.id));
  }
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const tokens = await candidateTokens(COOKIE, "x-rr-session");
  const guestTok = await guestUrlToken();
  const checks: { token: string; allowGuestOnly: boolean }[] = [
    ...tokens.map((token) => ({ token, allowGuestOnly: false })),
    ...(guestTok ? [{ token: guestTok, allowGuestOnly: true }] : []),
  ];
  if (checks.length === 0) return null;
  for (const item of checks) {
    const [row] = await db
      .select({ user: users, isGuest: sessions.isGuest })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.id, digest(item.token)),
          gt(sessions.expiresAt, new Date()),
          ...(item.allowGuestOnly ? [eq(sessions.isGuest, true)] : []),
        ),
      )
      .limit(1);
    if (!row) continue;
    // A banned member is signed out everywhere, including sessions still in date.
    if (row.user.status === "BANNED") return null;
    const { passwordHash: _hash, usernameKey: _key, ...user } = row.user;
    return user;
  }
  return null;
});

/** For pages that need an account. Sends visitors to sign in, then back. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/**
 * Only approved, unbanned members can post to the clan: matches, loadouts,
 * scrims and duels. Everyone can sign in and read.
 */
export const canPost = (
  user: Pick<User, "status" | "isMember"> | null | undefined,
): user is Pick<User, "status" | "isMember"> & { status: "ACTIVE" } =>
  user?.status === "ACTIVE" && user.isMember;

export const isStaff = (user: Pick<User, "role"> | null | undefined) =>
  user?.role === "leader" || user?.role === "officer";

/** Owners manage their own things. Officers and the leader can manage anyone's. */
export const canManage = (
  user: Pick<User, "id" | "role"> | null | undefined,
  ownerId: number,
) => Boolean(user && (user.id === ownerId || isStaff(user)));
