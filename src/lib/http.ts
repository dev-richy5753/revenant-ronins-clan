import type { ZodType } from "zod";
import { canPost, getCurrentUser, type CurrentUser } from "./auth";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

type Context<P> = { params: Promise<P> };
type Params = Record<string, string>;

/**
 * Keeps another website from driving this one with a signed-in visitor's
 * cookies. It refuses only when the browser says the request is cross-site, so
 * a proxy that drops custom headers cannot lock anybody out. Every browser
 * since 2020 sends Sec-Fetch-Site, and a page cannot lie about it.
 */
function assertSameApp(req: Request) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return;
  // Our own client still marks its calls, which settles it immediately.
  if (req.headers.get("x-ronin") === "1") return;

  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "same-site" || site === "none") return;
  if (site === "cross-site") {
    throw new ApiError(403, "That request came from another website, so it was refused.");
  }

  // No Sec-Fetch support: compare Origin with the host we are serving.
  const origin = req.headers.get("origin");
  if (!origin) return;
  const hosts = [req.headers.get("host"), req.headers.get("x-forwarded-host")]
    .flatMap((h) => (h ?? "").split(","))
    .map((h) => h.trim().toLowerCase());
  let from: string;
  try {
    from = new URL(origin).host.toLowerCase();
  } catch {
    return;
  }
  if (hosts.includes(from)) return;
  // A browser new enough to send Sec-Fetch-Mode would have sent Sec-Fetch-Site
  // as well, so a mismatch here means a stripped header, not an attack.
  if (req.headers.get("sec-fetch-mode")) {
    throw new ApiError(403, "That request came from another website, so it was refused.");
  }
}

function toResponse(error: unknown) {
  if (error instanceof ApiError) {
    return Response.json(
      { error: error.message, fields: error.fields },
      { status: error.status },
    );
  }
  console.error(error);
  return Response.json(
    { error: "Something broke on our side. Try again in a moment." },
    { status: 500 },
  );
}

/** Route handler open to anyone. */
export function open<P extends Params = Params>(
  fn: (ctx: { req: Request; params: P }) => Promise<unknown>,
) {
  return async (req: Request, ctx: Context<P>) => {
    try {
      assertSameApp(req);
      const out = await fn({ req, params: await ctx.params });
      return Response.json(out ?? { ok: true });
    } catch (error) {
      return toResponse(error);
    }
  };
}

/** Route handler that needs a signed-in member. */
export function members<P extends Params = Params>(
  fn: (ctx: { req: Request; params: P; user: CurrentUser }) => Promise<unknown>,
) {
  return open<P>(async (ctx) => {
    const user = await getCurrentUser();
    if (!user) throw new ApiError(401, "Your session ended. Sign in again.");
    return fn({ ...ctx, user });
  });
}

/** Route handler for posting clan content: needs an approved member. */
export function posters<P extends Params = Params>(
  fn: (ctx: { req: Request; params: P; user: CurrentUser }) => Promise<unknown>,
) {
  return members<P>(async (ctx) => {
    if (ctx.user.status === "PENDING") {
      throw new ApiError(
        403,
        "Your registration is waiting for the clan to approve it. You can read everything meanwhile.",
      );
    }
    if (ctx.user.status === "SUSPENDED") {
      throw new ApiError(403, "Your account is suspended. Ask an administrator.");
    }
    if (!ctx.user.isMember) {
      throw new ApiError(403, "You're no longer in the clan, so you can't post to it.");
    }
    return fn(ctx);
  });
}

export async function readBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ApiError(400, "That request was empty or malformed.");
  }
  const result = schema.safeParse(json);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join(".") || "form";
    fields[key] ??= issue.message;
  }
  throw new ApiError(422, "Check the highlighted fields.", fields);
}

export function readId(value: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    throw new ApiError(404, "That doesn't exist.");
  }
  return id;
}

/* -------------------------------------------------------------- Throttle */

const attempts = new Map<string, { count: number; resetAt: number }>();

/** Small in-memory limiter. Enough to stop password guessing on one server. */
export function throttle(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (attempts.size > 5000) {
    for (const [k, v] of attempts) if (v.resetAt < now) attempts.delete(k);
  }
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  entry.count += 1;
  if (entry.count > limit) {
    const minutes = Math.ceil((entry.resetAt - now) / 60_000);
    throw new ApiError(
      429,
      `Too many tries. Wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`,
    );
  }
}

export const clearThrottle = (key: string) => attempts.delete(key);
