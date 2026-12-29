"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import {
  bearerSessionWorks,
  clearSessionToken,
  cookieSessionWorks,
  getSessionToken,
  installSessionBridge,
  saveSessionToken,
  send,
  withGuestParam,
} from "@/lib/client";
import { CutLink } from "../cut";
import { FormError, TextField, useSubmit } from "../form";
import { Icon } from "../icon";
import { useToast } from "../toast";

/**
 * The administrator's own door. Separate from member sign-in on purpose: these
 * accounts live in their own table with their own sessions.
 */
export function AdminLogin({ next = "/admin/overview" }: { next?: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [guestBusy, setGuestBusy] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();

  // If a cookie-blocked iframe reloaded an admin page, it lands here with a
  // stored session token. Verify it and jump right back to the dashboard.
  useEffect(() => {
    installSessionBridge();
    if (!getSessionToken("admin")) return;
    let active = true;
    send("/api/admin/session", "GET")
      .then(async () => {
        if (!active) return;
        const tok = getSessionToken("admin");
        if (await cookieSessionWorks("admin")) {
          window.location.assign(next);
        } else if (await bearerSessionWorks("admin")) {
          startTransition(() => router.replace(next));
        } else if (tok) {
          window.location.assign(withGuestParam(next, "admin", tok));
        }
      })
      .catch(() => {
        clearSessionToken("admin");
      });
    return () => {
      active = false;
    };
  }, [next, router]);

  const enterAdmin = async (token?: string) => {
    if (await cookieSessionWorks("admin")) {
      window.location.assign(next);
      return;
    }
    if (await bearerSessionWorks("admin")) {
      startTransition(() => router.replace(next));
      return;
    }
    const dest = token ? withGuestParam(next, "admin", token) : next;
    window.location.assign(dest);
  };

  const { submit, busy, error, fields } = useSubmit<{
    username: string;
    role: string;
    token?: string;
  }>("/api/admin/session", "POST", async (result) => {
    if (result.token) saveSessionToken("admin", result.token, false);
    toast(`Signed in as ${result.username}.`);
    await enterAdmin(result.token);
  });

  const enterAsGuest = async () => {
    setGuestBusy(true);
    setGuestError(null);
    try {
      const result = await send<{ username: string; token?: string; guest?: boolean }>(
        "/api/admin/guest",
        "POST",
      );
      if (result.token) saveSessionToken("admin", result.token, true);
      toast("Signed in as guest admin.");
      await enterAdmin(result.token);
    } catch (e) {
      setGuestError(e instanceof Error ? e.message : "Guest sign-in didn't work.");
    } finally {
      setGuestBusy(false);
    }
  };

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit({ username, password });
      }}
    >
      <TextField
        label="Administrator username or email"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        error={fields.username}
        required
      />
      <div className="relative">
        <TextField
          label="Administrator password"
          type={shown ? "text" : "password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          enterKeyHint="go"
          error={fields.password}
          required
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          className="absolute top-0 right-0 text-sm font-semibold text-ash hover:text-white"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      <FormError>{error ?? guestError}</FormError>
      <button type="submit" disabled={busy || guestBusy} className="btn btn-lit w-full">
        {busy ? "Checking…" : "Open admin panel"}
        <Icon name="arrow" size={18} />
      </button>

      <div className="border-t border-seam pt-5">
        <button
          type="button"
          disabled={guestBusy || busy}
          onClick={() => void enterAsGuest()}
          className="btn w-full"
        >
          {guestBusy ? "Entering guest preview…" : "Sign in as guest"}
          <Icon name="arrow" size={18} />
        </button>
        <p className="mt-2 text-xs text-ash">
          Temporary guest access to inspect the dashboard (remove after review).
        </p>
      </div>

      <p className="text-sm text-ash">
        Members sign in from the main{" "}
        <CutLink href="/login" className="link">
          sign in
        </CutLink>{" "}
        page. This door is for administrators only.
      </p>
    </form>
  );
}
