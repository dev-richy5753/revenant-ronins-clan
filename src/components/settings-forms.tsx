"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { CurrentUser } from "@/lib/auth";
import { clearSessionToken } from "@/lib/client";
import { CODM_RANKS, PLAY_ROLES, WEAPON_CLASSES, type Mode } from "@/lib/codm";
import type { CrestSpec } from "@/lib/crest";
import { AvatarPicker } from "./avatar-picker";
import { CrestBuilder } from "./crest-builder";
import { useCut } from "./cut";
import { Choice, FormError, SelectField, TextArea, TextField, useSubmit } from "./form";
import { useToast } from "./toast";

export function ProfileForm({ user }: { user: CurrentUser }) {
  const [avatar, setAvatar] = useState<string | null>(user.avatar);
  const [ign, setIgn] = useState(user.ign ?? "");
  const [main, setMain] = useState<Mode>(user.main);
  const [playRole, setPlayRole] = useState(user.playRole ?? "");
  const [codmRank, setCodmRank] = useState(user.codmRank ?? "");
  const [weapon, setWeapon] = useState(user.weapon ?? "");
  const [codmUid, setCodmUid] = useState(user.codmUid ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [crest, setCrest] = useState<CrestSpec>({
    motif: user.crestMotif,
    ring: user.crestRing,
    count: user.crestCount,
  });
  const list = useId();
  const router = useRouter();
  const toast = useToast();
  const { submit, busy, error, fields } = useSubmit("/api/account", "PATCH", () => {
    toast("Profile saved.");
    router.refresh();
  });
  const roles = PLAY_ROLES[main];

  return (
    <form
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        void submit({
          ign,
          main,
          playRole,
          codmRank: codmRank || null,
          weapon,
          codmUid,
          bio,
          crest,
          avatar,
        });
      }}
    >
      <AvatarPicker
        value={avatar}
        crest={crest}
        name={user.username}
        onChange={setAvatar}
      />
      <CrestBuilder value={crest} onChange={setCrest} />
      <Choice<Mode>
        label="Main"
        joined
        value={main}
        onChange={(next) => {
          setMain(next);
          if (!PLAY_ROLES[next].includes(playRole)) setPlayRole("");
        }}
        options={[
          { value: "MP", label: "Multiplayer" },
          { value: "BR", label: "Battle Royale" },
        ]}
      />
      <div className="grid gap-8 sm:grid-cols-2">
        <TextField
          label="In-game name"
          hint={`Shown across the site. Leave empty to use ${user.username}.`}
          value={ign}
          maxLength={24}
          onChange={(event) => setIgn(event.target.value)}
          error={fields.ign}
        />
        <SelectField
          label="Role"
          value={playRole}
          onChange={(event) => setPlayRole(event.target.value)}
          error={fields.playRole}
        >
          <option value="">Not set</option>
          {roles.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </SelectField>
        <SelectField
          label="Rank in CODM"
          value={codmRank}
          onChange={(event) => setCodmRank(event.target.value)}
          error={fields.codmRank}
        >
          <option value="">Not set</option>
          {CODM_RANKS.map((r) => (
            <option key={r.name}>{r.name}</option>
          ))}
        </SelectField>
        <TextField
          label="Favourite weapon"
          value={weapon}
          maxLength={32}
          list={list}
          onChange={(event) => setWeapon(event.target.value)}
          error={fields.weapon}
          autoComplete="off"
        />
        <datalist id={list}>
          {WEAPON_CLASSES.flatMap((c) => c.weapons).map((w) => (
            <option key={w} value={w} />
          ))}
        </datalist>
      </div>
      <TextField
        label="CODM UID"
        hint="So clanmates can add you for scrims. Only signed-in members see it."
        value={codmUid}
        inputMode="numeric"
        maxLength={24}
        onChange={(event) => setCodmUid(event.target.value.replace(/\s/g, ""))}
        error={fields.codmUid}
      />
      <TextArea
        label="Bio"
        hint={`${240 - bio.length} characters left.`}
        value={bio}
        maxLength={240}
        onChange={(event) => setBio(event.target.value)}
        error={fields.bio}
      />
      <FormError>{error}</FormError>
      <button type="submit" disabled={busy} className="btn btn-lit">
        {busy ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const toast = useToast();
  const { submit, busy, error, fields } = useSubmit("/api/account/password", "POST", () => {
    setCurrent("");
    setNext("");
    toast("Password changed. Other devices are signed out.");
  });
  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit({ current, next });
      }}
    >
      <div className="grid gap-8 sm:grid-cols-2">
        <TextField
          label="Current password"
          type="password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          autoComplete="current-password"
          error={fields.current}
          required
        />
        <TextField
          label="New password"
          type="password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
          autoComplete="new-password"
          hint="At least 5 characters."
          error={fields.next}
          required
        />
      </div>
      <FormError>{error}</FormError>
      <button type="submit" disabled={busy} className="btn">
        {busy ? "Changing…" : "Change password"}
      </button>
    </form>
  );
}

export function DeleteAccount({ username }: { username: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [password, setPassword] = useState("");
  const go = useCut();
  const router = useRouter();
  const toast = useToast();
  const { submit, busy, error, fields } = useSubmit("/api/account", "DELETE", () => {
    dialog.current?.close();
    clearSessionToken("user");
    toast("Account deleted.");
    go("/");
    router.refresh();
  });
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="btn">
        Delete account
      </button>
      <dialog ref={dialog} aria-labelledby={title} className="sheet">
        <h2 id={title} className="font-display text-2xl text-white">
          Delete {username}?
        </h2>
        <p className="mt-3">
          Your matches, loadouts, scrims and duels go with it. This can&apos;t be undone.
        </p>
        <form
          className="mt-5 space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void submit({ password });
          }}
        >
          <TextField
            label="Your password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            error={fields.password}
            required
          />
          <FormError>{error}</FormError>
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={busy} className="btn btn-lit">
              {busy ? "Deleting…" : "Delete account"}
            </button>
            <button type="button" onClick={() => dialog.current?.close()} className="btn">
              Keep it
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
