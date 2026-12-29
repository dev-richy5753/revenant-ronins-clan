"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { Clan } from "@/db/schema";
import { messageOf, send } from "@/lib/client";
import { ROLE_NAME, ROLES, TIER_NAME, TIERS, type Role, type Tier } from "@/lib/codm";
import type { Fighter } from "@/lib/queries";
import { Crest } from "./crest";
import { CutLink } from "./cut";
import { DeleteButton, FormError, TextArea, TextField, Toggle, useSubmit } from "./form";
import { useToast } from "./toast";

export function MemberRow({
  member,
  role,
  viewerId,
  leader,
}: {
  member: Fighter;
  role: Role;
  viewerId: number;
  leader: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [temporary, setTemporary] = useState<string | null>(null);
  const handover = useRef<HTMLDialogElement>(null);
  const handoverTitle = useId();
  const router = useRouter();
  const toast = useToast();
  const self = member.id === viewerId;

  const change = async (body: { tier?: Tier; role?: Role }, done: string) => {
    setBusy(true);
    try {
      await send(`/api/members/${member.id}`, "PATCH", body);
      toast(done);
    } catch (error) {
      toast(messageOf(error));
    } finally {
      setBusy(false);
      router.refresh();
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      const result = await send<{ password: string }>(
        `/api/members/${member.id}/password`,
        "POST",
      );
      setTemporary(result.password);
    } catch (error) {
      toast(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li id={`member-${member.id}`} className="border-b border-seam py-4">
      <div className="grid grid-cols-2 items-center gap-3 md:grid-cols-[1fr_9rem_9rem_auto] md:gap-5">
        <CutLink
          href={`/players/${member.username}`}
          className="col-span-2 flex min-w-0 items-center gap-3 text-white hover:underline md:col-span-1"
        >
          <Crest crest={member.crest} size={36} />
          <span className="min-w-0">
            <span className="block truncate font-bold">
              {member.name}
              {self ? " (you)" : ""}
            </span>
            <span className="block text-sm text-ash">
              {member.main} main{member.isSample ? ", sample" : ""}
            </span>
          </span>
        </CutLink>
        <select
          className="field"
          aria-label={`Tier for ${member.name}`}
          value={member.tier}
          disabled={busy}
          onChange={(event) => {
            const tier = event.target.value as Tier;
            void change({ tier }, `${member.name} is now ${TIER_NAME[tier]}.`);
          }}
        >
          {TIERS.map((t) => (
            <option key={t} value={t}>
              {TIER_NAME[t]}
            </option>
          ))}
        </select>
        <select
          className="field disabled:opacity-50"
          aria-label={`Clan rank for ${member.name}`}
          value={role}
          disabled={busy || !leader || self || member.isSample}
          onChange={(event) => {
            const next = event.target.value as Role;
            if (next === "leader") return handover.current?.showModal();
            void change({ role: next }, `${member.name} is now ${ROLE_NAME[next].toLowerCase()}.`);
          }}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_NAME[r]}
            </option>
          ))}
        </select>
        {leader && !self ? (
          <div className="col-span-2 flex justify-end gap-2 md:col-span-1 md:w-[17.5rem]">
            {member.isSample ? null : (
              <button type="button" disabled={busy} onClick={reset} className="btn btn-sm">
                Reset password
              </button>
            )}
            <DeleteButton
              url={`/api/members/${member.id}`}
              noun="member"
              verb="Remove"
              consequence={`${member.name}'s account goes, along with every match, duel and loadout they logged.`}
              target={`member-${member.id}`}
            />
          </div>
        ) : (
          <span className="hidden md:block md:w-[17.5rem]" />
        )}
      </div>
      {leader && !self && !member.isSample ? (
        <dialog ref={handover} aria-labelledby={handoverTitle} className="sheet">
          <h2 id={handoverTitle} className="font-display text-2xl text-white">
            Hand the clan to {member.name}?
          </h2>
          <p className="mt-3">
            They become leader and you step down to officer. Only they can give it back.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                handover.current?.close();
                void change({ role: "leader" }, `${member.name} leads the clan now.`);
              }}
              className="btn btn-lit"
            >
              Hand it over
            </button>
            <button type="button" onClick={() => handover.current?.close()} className="btn">
              Keep it
            </button>
          </div>
        </dialog>
      ) : null}
      {temporary ? (
        <p className="mt-3 bg-white p-4 text-black">
          New password for {member.name}:{" "}
          <code className="font-sans text-lg font-extrabold select-all">{temporary}</code>
          <span className="block text-sm">
            Send it to them now. It won&apos;t be shown again, and they can change it in Settings.
          </span>
        </p>
      ) : null}
    </li>
  );
}

export function ClanForm({ clan }: { clan: Clan }) {
  const [motto, setMotto] = useState(clan.motto);
  const [about, setAbout] = useState(clan.about);
  const [requirements, setRequirements] = useState(clan.requirements);
  const [recruiting, setRecruiting] = useState(clan.recruiting);
  const [discordUrl, setDiscordUrl] = useState(clan.discordUrl ?? "");
  const router = useRouter();
  const toast = useToast();
  const { submit, busy, error, fields } = useSubmit("/api/clan", "PATCH", () => {
    toast("Clan details saved.");
    router.refresh();
  });
  return (
    <form
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        void submit({ motto, about, requirements, recruiting, discordUrl });
      }}
    >
      <TextField
        label="Motto"
        value={motto}
        maxLength={120}
        onChange={(event) => setMotto(event.target.value)}
        error={fields.motto}
        required
      />
      <TextArea
        label="About the clan"
        value={about}
        maxLength={900}
        rows={6}
        onChange={(event) => setAbout(event.target.value)}
        error={fields.about}
        required
      />
      <TextArea
        label="What you ask of new members"
        hint="One per line."
        value={requirements}
        maxLength={900}
        rows={6}
        onChange={(event) => setRequirements(event.target.value)}
        error={fields.requirements}
        required
      />
      <TextField
        label="Discord invite"
        hint="Optional. Shows on the clan page."
        type="url"
        placeholder="https://discord.gg/"
        value={discordUrl}
        onChange={(event) => setDiscordUrl(event.target.value)}
        error={fields.discordUrl}
      />
      <Toggle
        label="Recruiting"
        hint="Tells visitors whether you're looking for people. Sign-up stays open either way."
        checked={recruiting}
        onChange={setRecruiting}
      />
      <FormError>{error}</FormError>
      <button type="submit" disabled={busy} className="btn btn-lit">
        {busy ? "Saving…" : "Save clan details"}
      </button>
    </form>
  );
}

export function ClearSamples({ count }: { count: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const router = useRouter();
  const toast = useToast();
  const { submit, busy, error } = useSubmit<{ removed: number }>(
    "/api/sample-data",
    "DELETE",
    (result) => {
      dialog.current?.close();
      toast(`${result.removed} sample fighters cleared. The board is yours.`);
      router.refresh();
    },
  );
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="btn">
        Clear sample fighters
      </button>
      <dialog ref={dialog} aria-labelledby={title} className="sheet">
        <h2 id={title} className="font-display text-2xl text-white">
          Clear {count} sample fighters?
        </h2>
        <p className="mt-3">
          Their matches, loadouts, scrims and duels go too. Real members and everything they&apos;ve
          logged stay put. This can&apos;t be undone.
        </p>
        <div className="mt-6 space-y-4">
          <FormError>{error}</FormError>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit()}
              className="btn btn-lit"
            >
              {busy ? "Clearing…" : "Clear them"}
            </button>
            <button type="button" onClick={() => dialog.current?.close()} className="btn">
              Keep them
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
