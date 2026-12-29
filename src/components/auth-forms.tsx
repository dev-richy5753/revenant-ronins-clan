"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
import { CODM_RANKS, PLAY_ROLES, type MemberStatus, type Mode, type Role } from "@/lib/codm";
import { crestFromName } from "@/lib/crest";
import { BannerCloth } from "./banner";
import { CutLink, useCut } from "./cut";
import { Choice, FormError, SelectField, TextArea, TextField, useSubmit } from "./form";
import { Icon } from "./icon";
import { useToast } from "./toast";

function PasswordField({
  label,
  hint,
  error,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "new-password" | "current-password";
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <TextField
        label={label}
        hint={hint}
        error={error}
        type={shown ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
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
  );
}

/** Signing up makes your war banner while you type. */
export function JoinForm({ next }: { next: string }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [main, setMain] = useState<Mode>("MP");
  const [playRole, setPlayRole] = useState("");
  const [codmRank, setCodmRank] = useState("");
  const [codmUid, setCodmUid] = useState("");
  const [bio, setBio] = useState("");
  const [salt, setSalt] = useState(0);
  const [guestBusy, setGuestBusy] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const go = useCut();
  const router = useRouter();
  const toast = useToast();
  const name = username.trim();
  const crest = crestFromName(name || "ronin", salt);

  const enterMember = async (token?: string) => {
    if (await cookieSessionWorks("user")) {
      window.location.assign(next);
      return;
    }
    if (await bearerSessionWorks("user")) {
      router.refresh();
      go(next);
      return;
    }
    window.location.assign(token ? withGuestParam(next, "user", token) : next);
  };

  const { submit, busy, error, fields } = useSubmit<{
    role: Role;
    status: MemberStatus;
    token?: string;
  }>("/api/auth/register", "POST", async (result) => {
    if (result.token) saveSessionToken("user", result.token, false);
    toast(
      result.role === "leader"
        ? "You're the first one here, so you lead the clan."
        : result.status === "PENDING"
          ? `Registration sent, ${name}. An administrator approves it, then you can post.`
          : `Welcome, ${name}. You're on trial.`,
    );
    await enterMember(result.token);
  });

  const signInGuest = async () => {
    setGuestBusy(true);
    setGuestError(null);
    try {
      const result = await send<{ username: string; token?: string }>("/api/auth/guest", "POST");
      if (result.token) saveSessionToken("user", result.token, true);
      toast(`Signed in as guest (${result.username}).`);
      await enterMember(result.token);
    } catch (e) {
      setGuestError(e instanceof Error ? e.message : "Guest sign-in didn't work.");
    } finally {
      setGuestBusy(false);
    }
  };

  return (
    <div className="grid items-start gap-10 md:grid-cols-[1fr_auto] md:gap-16">
      <form
        className="order-2 space-y-6 md:order-1"
        onSubmit={(event) => {
          event.preventDefault();
          void submit({
            username: name,
            email: email.trim() || null,
            password,
            confirm,
            main,
            crest,
            playRole: playRole || null,
            codmRank: codmRank || null,
            codmUid: codmUid || null,
            bio: bio || null,
          });
        }}
      >
        <TextField
          label="Username"
          hint="3 to 16 letters, numbers or underscores. This is your sign-in and your banner."
          error={fields.username}
          value={username}
          onChange={(event) => setUsername(event.target.value.replace(/\s/g, ""))}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={16}
          required
        />
        <TextField
          label="Email"
          hint="Optional, but it lets you sign in with it and recover the account."
          type="email"
          error={fields.email}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          maxLength={160}
        />
        <PasswordField
          label="Password"
          hint="At least 5 characters. Longer is harder to guess."
          error={fields.password}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
        />
        <PasswordField
          label="Confirm password"
          error={fields.confirm}
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />
        <Choice<Mode>
          label="What do you main?"
          joined
          value={main}
          onChange={setMain}
          options={[
            { value: "MP", label: "Multiplayer" },
            { value: "BR", label: "Battle Royale" },
          ]}
        />
        <fieldset className="space-y-5 border-t border-seam pt-6">
          <legend className="label">Clan information</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label="What do you play?"
              value={playRole}
              onChange={(event) => setPlayRole(event.target.value)}
              error={fields.playRole}
            >
              <option value="">Not sure yet</option>
              {PLAY_ROLES[main].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </SelectField>
            <SelectField
              label="Your rank in CODM"
              value={codmRank}
              onChange={(event) => setCodmRank(event.target.value)}
              error={fields.codmRank}
            >
              <option value="">Not set</option>
              {CODM_RANKS.map((r) => (
                <option key={r.name}>{r.name}</option>
              ))}
            </SelectField>
          </div>
          <TextField
            label="CODM UID"
            hint="All numbers, from your in-game profile. Only clanmates see it."
            value={codmUid}
            inputMode="numeric"
            maxLength={24}
            onChange={(event) => setCodmUid(event.target.value.replace(/\s/g, ""))}
            error={fields.codmUid}
          />
          <TextArea
            label="Anything the clan should know?"
            hint="Optional. 240 characters."
            value={bio}
            maxLength={240}
            onChange={(event) => setBio(event.target.value)}
            error={fields.bio}
          />
        </fieldset>
        <FormError>{error ?? guestError}</FormError>
        <p className="text-sm text-ash">
          Registrations are approved by an administrator. Until then you can read everything and
          finish your profile, but not post matches or join scrims.
        </p>
        <button type="submit" disabled={busy || guestBusy} className="btn btn-lit w-full">
          {busy ? "Raising your banner…" : "Send registration"}
        </button>
        <div className="border-t border-seam pt-5">
          <button
            type="button"
            disabled={guestBusy || busy}
            onClick={() => void signInGuest()}
            className="btn w-full"
          >
            {guestBusy ? "Entering as guest…" : "Sign in as guest"}
            <Icon name="arrow" size={18} />
          </button>
          <p className="mt-2 text-xs text-ash">
            Temporary guest access to inspect the clan HQ and member features (remove after review).
          </p>
        </div>
        <p>
          Already in?{" "}
          <CutLink href={`/login?next=${encodeURIComponent(next)}`} className="link">
            Sign in
          </CutLink>
        </p>
      </form>

      <div className="order-1 flex items-start gap-5 md:order-2 md:flex-col md:items-center">
        <div className="relative w-[5.6rem] shrink-0 md:w-[9rem]">
          <div className="glow-box absolute inset-x-[-1.2rem] top-0 h-[3px] bg-white" />
          <div className="banner md:hidden">
            <BannerCloth compact name={name || "YOU"} crest={crest} />
          </div>
          <div className="banner max-md:hidden">
            <BannerCloth name={name || "YOU"} crest={crest} footer={[`${main} main`, "On trial"]} />
          </div>
        </div>
        <div className="max-w-[14rem] pt-6 md:pt-0 md:text-center">
          <p className="text-sm text-ash">
            Your crest comes from your name. Don&apos;t like it? Shuffle, or draw your own later.
          </p>
          <button
            type="button"
            onClick={() => setSalt((s) => s + 1)}
            className="btn btn-sm mt-3"
          >
            Shuffle crest
          </button>
        </div>
      </div>
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [guestBusy, setGuestBusy] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const go = useCut();
  const router = useRouter();
  const toast = useToast();

  const enterMember = async (token?: string) => {
    if (await cookieSessionWorks("user")) {
      window.location.assign(next);
      return;
    }
    if (await bearerSessionWorks("user")) {
      router.refresh();
      go(next);
      return;
    }
    window.location.assign(token ? withGuestParam(next, "user", token) : next);
  };

  useEffect(() => {
    installSessionBridge();
    if (!getSessionToken("user")) return;
    let active = true;
    send("/api/auth/me", "GET")
      .then(async () => {
        if (!active) return;
        const tok = getSessionToken("user");
        if (await cookieSessionWorks("user")) {
          window.location.assign(next);
        } else if (await bearerSessionWorks("user")) {
          go(next);
        } else if (tok) {
          window.location.assign(withGuestParam(next, "user", tok));
        }
      })
      .catch(() => {
        clearSessionToken("user");
      });
    return () => {
      active = false;
    };
  }, [go, next]);

  const { submit, busy, error, fields } = useSubmit<{
    username: string;
    token?: string;
  }>("/api/auth/login", "POST", async (result) => {
    if (result.token) saveSessionToken("user", result.token, false);
    toast(`Back from the dead, ${result.username}.`);
    await enterMember(result.token);
  });

  const signInGuest = async () => {
    setGuestBusy(true);
    setGuestError(null);
    try {
      const result = await send<{ username: string; token?: string }>("/api/auth/guest", "POST");
      if (result.token) saveSessionToken("user", result.token, true);
      toast(`Signed in as guest (${result.username}).`);
      await enterMember(result.token);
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
        label="Username or email"
        error={fields.username}
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
      />
      <PasswordField
        label="Password"
        error={fields.password}
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
      />
      <FormError>{error ?? guestError}</FormError>
      <button type="submit" disabled={busy || guestBusy} className="btn btn-lit w-full">
        {busy ? "Signing in…" : "Sign in"}
        <Icon name="arrow" size={18} />
      </button>
      <div className="border-t border-seam pt-5">
        <button
          type="button"
          disabled={guestBusy || busy}
          onClick={() => void signInGuest()}
          className="btn w-full"
        >
          {guestBusy ? "Entering as guest…" : "Sign in as guest"}
          <Icon name="arrow" size={18} />
        </button>
        <p className="mt-2 text-xs text-ash">
          Temporary guest access to inspect the clan HQ and member features (remove after review).
        </p>
      </div>
      <p>
        New here?{" "}
        <CutLink href={`/join?next=${encodeURIComponent(next)}`} className="link">
          Join the clan
        </CutLink>
      </p>
      <p className="text-sm text-ash">
        Forgot your password? The clan leader can reset it for you from Command.
      </p>
    </form>
  );
}
