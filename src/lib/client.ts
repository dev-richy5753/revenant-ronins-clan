/** Browser-side calls to this app's own API. */

export type SessionKind = "admin" | "user";

const TOKEN_KEYS: Record<SessionKind, string> = {
  admin: "rr_admin_tok",
  user: "rr_user_tok",
};

const GUEST_KEYS: Record<SessionKind, string> = {
  admin: "rr_admin_guest",
  user: "rr_user_guest",
};

const memoryTokens: Partial<Record<SessionKind, string>> = {};
const memoryGuest: Partial<Record<SessionKind, boolean>> = {};

export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/**
 * Stores the opaque session token in memory and first-party browser storage so
 * embedded preview iframes (Safari ITP, Firefox ETP, Chrome with third-party
 * cookies blocked, or proxies that drop Set-Cookie) keep the session alive.
 */
export function saveSessionToken(kind: SessionKind, token: string, guest = false) {
  if (!token || typeof window === "undefined") return;
  installSessionBridge();
  memoryTokens[kind] = token;
  memoryGuest[kind] = guest;
  const key = TOKEN_KEYS[kind];
  const gKey = GUEST_KEYS[kind];
  try {
    window.sessionStorage.setItem(key, token);
    if (guest) window.sessionStorage.setItem(gKey, "1");
    else window.sessionStorage.removeItem(gKey);
  } catch {
    // Storage blocked.
  }
  try {
    window.localStorage.setItem(key, token);
    if (guest) window.localStorage.setItem(gKey, "1");
    else window.localStorage.removeItem(gKey);
  } catch {
    // Storage blocked.
  }
}

export function getSessionToken(kind: SessionKind): string | null {
  if (typeof window === "undefined") return null;
  const key = TOKEN_KEYS[kind];
  const gKey = GUEST_KEYS[kind];
  if (memoryTokens[kind]) return memoryTokens[kind] ?? null;
  try {
    const s = window.sessionStorage.getItem(key);
    if (s) {
      memoryTokens[kind] = s;
      memoryGuest[kind] = window.sessionStorage.getItem(gKey) === "1";
      return s;
    }
  } catch {
    // Storage blocked.
  }
  try {
    const l = window.localStorage.getItem(key);
    if (l) {
      memoryTokens[kind] = l;
      memoryGuest[kind] = window.localStorage.getItem(gKey) === "1";
      return l;
    }
  } catch {
    // Storage blocked.
  }
  return null;
}

export function isGuestSession(kind: SessionKind): boolean {
  getSessionToken(kind);
  return Boolean(memoryGuest[kind]);
}

export function withGuestParam(href: string, kind: SessionKind, token: string): string {
  const url = new URL(href, "http://localhost");
  if (isGuestSession(kind)) {
    url.searchParams.set("_rg", token);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

export function clearSessionToken(kind: SessionKind) {
  if (typeof window === "undefined") return;
  delete memoryTokens[kind];
  delete memoryGuest[kind];
  const key = TOKEN_KEYS[kind];
  const gKey = GUEST_KEYS[kind];
  try {
    window.sessionStorage.removeItem(key);
    window.sessionStorage.removeItem(gKey);
  } catch {
    // Storage blocked.
  }
  try {
    window.localStorage.removeItem(key);
    window.localStorage.removeItem(gKey);
  } catch {
    // Storage blocked.
  }
}

function authKindFor(pathname: string): { kind: SessionKind; header: "x-rr-admin" | "x-rr-session" } {
  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin")) {
    return { kind: "admin", header: "x-rr-admin" };
  }
  return { kind: "user", header: "x-rr-session" };
}

const isAuthEntry = (pathname: string) =>
  pathname === "/api/admin/session" ||
  pathname === "/api/admin/guest" ||
  pathname === "/api/auth/login" ||
  pathname === "/api/auth/register" ||
  pathname === "/api/auth/guest";

const PATCHED = Symbol.for("rr.fetch.bridge");
const NATIVE_FETCH = Symbol.for("rr.fetch.native");

type BridgedWindow = Window & {
  [PATCHED]?: boolean;
  [NATIVE_FETCH]?: typeof window.fetch;
};

/**
 * Wraps same-origin `window.fetch` once so Next.js RSC navigations and API
 * calls carry standard `Authorization: Bearer` (plus `x-rr-*` backup) alongside
 * cookies. Standard `Authorization` survives proxies that strip custom headers.
 */
export function installSessionBridge() {
  if (typeof window === "undefined") return;
  const g = window as BridgedWindow;
  if (g[PATCHED]) return;
  g[PATCHED] = true;

  const original = window.fetch.bind(window);
  g[NATIVE_FETCH] = original;

  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      const rawUrl =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      const target = new URL(rawUrl, window.location.href);
      const method = (
        init?.method ?? (input instanceof Request ? input.method : "GET")
      ).toUpperCase();
      const skipAuth = method === "POST" && isAuthEntry(target.pathname);
      if (target.origin === window.location.origin && !skipAuth) {
        const { kind, header } = authKindFor(target.pathname);
        const token = getSessionToken(kind);
        if (token) {
          const headers = new Headers(
            init?.headers ?? (input instanceof Request ? input.headers : undefined),
          );
          if (!headers.has("authorization")) {
            headers.set("authorization", `Bearer ${token}`);
          }
          if (!headers.has(header)) {
            headers.set(header, token);
          }
          const targetUrl = new URL(target.href);
          if (isGuestSession(kind) && !targetUrl.searchParams.has("_rg")) {
            targetUrl.searchParams.set("_rg", token);
          }
          if (input instanceof Request && !init) {
            return original(new Request(targetUrl.href, { headers }));
          }
          return original(targetUrl.href, { ...init, headers });
        }
      }
    } catch {
      // Fall through untouched.
    }
    return original(input, init);
  };
}

/**
 * Checks whether the browser actually persisted and sends the HttpOnly session
 * cookie without any Authorization header. Lets login pick a clean hard
 * navigation when cookies work, or an SPA RSC transition when cookies are
 * blocked by an iframe.
 */
export async function cookieSessionWorks(kind: SessionKind): Promise<boolean> {
  if (typeof window === "undefined") return false;
  installSessionBridge();
  const g = window as BridgedWindow;
  const raw = g[NATIVE_FETCH] ?? window.fetch.bind(window);
  try {
    const res = await raw(kind === "admin" ? "/api/admin/session" : "/api/auth/me", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function bearerSessionWorks(kind: SessionKind): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const token = getSessionToken(kind);
  if (!token) return false;
  const g = window as BridgedWindow;
  const raw = g[NATIVE_FETCH] ?? window.fetch.bind(window);
  try {
    const res = await raw(kind === "admin" ? "/api/admin/session" : "/api/auth/me", {
      method: "GET",
      credentials: "omit",
      cache: "no-store",
      headers: { authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function send<T = { ok: true }>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<T> {
  installSessionBridge();
  const headers: Record<string, string> = { "content-type": "application/json", "x-ronin": "1" };
  const pathname = new URL(url, "http://localhost").pathname;
  if (!isAuthEntry(pathname)) {
    const { kind, header } = authKindFor(pathname);
    const token = getSessionToken(kind);
    if (token) {
      headers.authorization = `Bearer ${token}`;
      headers[header] = token;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RequestError("Can't reach the server. Check your connection.", 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new RequestError(
      data?.error ?? "That didn't work. Try again.",
      response.status,
      data?.fields ?? {},
    );
  }
  return data as T;
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "That didn't work. Try again.";
