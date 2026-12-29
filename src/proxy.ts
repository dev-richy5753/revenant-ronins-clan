import { NextResponse, type NextRequest } from "next/server";

/**
 * Copies a guest-preview query token (`?_rg=`) into an internal header so
 * Server Components and Route Handlers can validate it against guest-only
 * session rows even when an upstream proxy strips Cookie and Authorization.
 */
export function proxy(req: NextRequest) {
  const rg = req.nextUrl.searchParams.get("_rg")?.trim();
  if (!rg) return NextResponse.next();
  const headers = new Headers(req.headers);
  headers.set("x-rg-token", rg);
  return NextResponse.next({ request: { headers } });
}
