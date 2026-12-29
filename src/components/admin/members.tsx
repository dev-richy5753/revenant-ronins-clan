"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MemberStatus, Mode, Role, Tier } from "@/lib/codm";
import { ROLE_NAME, STATUSES, STATUS_NAME, TIER_NAME, TIERS, ROLES } from "@/lib/codm";
import type { AdminMember } from "@/lib/queries";
import { Crest } from "../crest";
import { CutLink } from "../cut";
import { SelectField, TextArea, TextField } from "../form";
import { Icon } from "../icon";
import { ButtonRow, ConfirmAction, Panel, StatusPill, useAdminRun } from "./ui";

const Portrait = (m: AdminMember) =>
  m.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={m.avatar} alt="" className="size-9 shrink-0 border border-seam object-cover" />
  ) : (
    <Crest crest={m.crest} size={36} className="shrink-0 text-white" />
  );

export function MembersPanel({
  members,
  query,
}: {
  members: AdminMember[];
  query: { q: string; status: string; membership: string };
}) {
  const [creating, setCreating] = useState(false);
  const router = useRouter();
  // Keeping the id rather than the row means the drawer always shows what the
  // server last sent, with no state to keep in step.
  const [openId, setOpenId] = useState<number | null>(null);
  const open = members.find((m) => m.id === openId) ?? null;

  return (
    <>
      <Panel
        title="Members"
        note={`${members.length} shown. Search by username, in-game name or email.`}
        action={
          <ButtonRow>
            <button type="button" onClick={() => setCreating(true)} className="btn btn-lit btn-sm">
              <Icon name="plus" size={16} />
              Add member
            </button>
          </ButtonRow>
        }
      >
        <form method="get" className="mb-5 grid gap-3 md:grid-cols-[1fr_11rem_11rem_auto]">
          <label>
            <span className="label">Search</span>
            <input
              className="field"
              name="q"
              defaultValue={query.q}
              placeholder="Name or email"
            />
          </label>
          <label>
            <span className="label">Status</span>
            <select className="field" name="status" defaultValue={query.status}>
              <option value="">Any</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_NAME[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Membership</span>
            <select className="field" name="membership" defaultValue={query.membership}>
              <option value="">Any</option>
              <option value="in">In the clan</option>
              <option value="out">Kicked</option>
            </select>
          </label>
          <div className="flex items-end">
            <button type="submit" className="btn w-full md:w-auto">
              Filter
            </button>
          </div>
        </form>

        <div className="scroller">
          <table className="grid-table min-w-[54rem]">
            <thead>
              <tr>
                <th scope="col">Member</th>
                <th scope="col">Main</th>
                <th scope="col">Tier</th>
                <th scope="col">Clan rank</th>
                <th scope="col">Status</th>
                <th scope="col" className="num-cell">
                  RR
                </th>
                <th scope="col" className="num-cell">
                  Matches
                </th>
                <th scope="col">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>
                    <span className="flex items-center gap-3">
                      {Portrait(m)}
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-white">{m.name}</span>
                        <span className="block truncate text-xs text-ash">
                          @{m.username}
                          {m.email ? ` · ${m.email}` : ""}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td>{m.main}</td>
                  <td>{TIER_NAME[m.tier]}</td>
                  <td>{ROLE_NAME[m.role]}</td>
                  <td>
                    <StatusPill status={m.status} member={m.isMember} />
                  </td>
                  <td className="num-cell font-bold text-white">
                    {m.rr}
                    {m.rrAdjust ? (
                      <span className="block text-xs font-normal text-ash">
                        {m.rrAdjust > 0 ? "+" : ""}
                        {m.rrAdjust} by hand
                      </span>
                    ) : null}
                  </td>
                  <td className="num-cell">{m.played}</td>
                  <td>
                    <button type="button" onClick={() => setOpenId(m.id)} className="btn btn-sm">
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
              {members.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-ash">
                    Nobody matches that filter.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      {open ? (
        <MemberDrawer member={open} onClose={() => setOpenId(null)} onChanged={() => router.refresh()} />
      ) : null}
      {creating ? <CreateMemberDialog onClose={() => setCreating(false)} /> : null}
    </>
  );
}

function MemberDrawer({
  member,
  onClose,
  onChanged,
}: {
  member: AdminMember;
  onClose: () => void;
  onChanged: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { run, busy } = useAdminRun();
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("");
  const [rank, setRank] = useState(member.rankOverride ?? 1);
  const [form, setForm] = useState({
    username: member.username,
    email: member.email ?? "",
    ign: member.ign ?? "",
    main: member.main as Mode,
    tier: member.tier as Tier,
    role: member.role as Role,
    playRole: member.playRole ?? "",
    codmRank: member.codmRank ?? "",
    weapon: member.weapon ?? "",
    codmUid: member.codmUid ?? "",
    bio: member.bio ?? "",
    adminNote: member.adminNote ?? "",
  });
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const url = `/api/admin/members/${member.id}`;

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  const act = async (action: string, extra?: Record<string, unknown>, close?: boolean) => {
    const result = await run(action, url, "POST", { action, ...extra }, `${action} done.`);
    if (result && close) onClose();
    else onChanged();
  };

  return (
    <dialog
      ref={dialog}
      aria-label={`Manage ${member.name}`}
      className="sheet sheet-wide text-left"
      onClose={onClose}
    >
      <header className="flex items-start justify-between gap-4 border-b border-seam pb-5">
        <div className="flex min-w-0 items-center gap-4">
          {member.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={member.avatar}
              alt=""
              className="size-16 shrink-0 border border-white object-cover"
            />
          ) : (
            <Crest crest={member.crest} size={64} className="shrink-0 text-white" />
          )}
          <div className="min-w-0">
            <h2 className="truncate font-display text-2xl text-white">{member.name}</h2>
            <p className="truncate text-sm text-ash">
              @{member.username}
              {member.email ? ` · ${member.email}` : " · no email"}
            </p>
            <p className="mt-1.5 flex flex-wrap items-center gap-2">
              <StatusPill status={member.status} member={member.isMember} />
              <span className="text-xs text-ash">
                {TIER_NAME[member.tier]} · {ROLE_NAME[member.role]} · joined{" "}
                {member.createdAt.toISOString().slice(0, 10)}
              </span>
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center text-white" aria-label="Close">
          <Icon name="close" size={20} />
        </button>
      </header>

      <dl className="num mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-b border-seam pb-5 sm:grid-cols-4">
        {[
          ["RR", member.rr],
          ["Matches", member.played],
          ["Wins", member.wins],
          ["K/D", member.kd.toFixed(2)],
          ["Manual points", member.rrAdjust],
          ["Pinned rank", member.rankOverride ?? "—"],
          ["Kills", member.kills],
          ["Deaths", member.deaths],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-ash">{label}</dt>
            <dd className="font-bold text-white">{value}</dd>
          </div>
        ))}
      </dl>

      <CutLink href={`/players/${member.username}`} className="link mt-4 inline-block">
        Open public profile
      </CutLink>

      <section className="mt-6">
        <h3 className="font-display text-lg text-white">Membership</h3>
        <div className="mt-3 space-y-3">
          <ButtonRow>
            {member.status === "PENDING" ? (
              <>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => act("approve")}
                  className="btn btn-lit btn-sm"
                >
                  Approve registration
                </button>
                <ConfirmAction
                  label="Reject"
                  title={`Reject ${member.name}?`}
                  body={<p>Their account and anything they logged is deleted. They can sign up again.</p>}
                  confirmLabel="Reject registration"
                  askReason
                  busy={busy === "reject"}
                  onConfirm={(r) => act("reject", { reason: r }, true)}
                />
              </>
            ) : null}
            {member.status === "ACTIVE" ? (
              <ConfirmAction
                label="Suspend"
                title={`Suspend ${member.name}?`}
                body={<p>
                    They can still sign in and read, but can&apos;t post matches, loadouts,
                    scrims or duels.
                  </p>}
                confirmLabel="Suspend account"
                askReason
                busy={busy === "suspend"}
                onConfirm={(r) => act("suspend", { reason: r })}
              />
            ) : null}
            {member.status === "SUSPENDED" ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => act("reactivate")}
                className="btn btn-lit btn-sm"
              >
                Reactivate
              </button>
            ) : null}
            {member.status === "BANNED" ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => act("unban")}
                className="btn btn-lit btn-sm"
              >
                Unban
              </button>
            ) : (
              <ConfirmAction
                label="Ban"
                title={`Ban ${member.name}?`}
                body={
                  <p>
                    They are signed out everywhere, can&apos;t sign in again, and come off the
                    roster and leaderboard. Unbanning puts them back.
                  </p>
                }
                confirmLabel="Ban permanently"
                askReason
                busy={busy === "ban"}
                onConfirm={(r) => act("ban", { reason: r })}
              />
            )}
            {member.isMember ? (
              <ConfirmAction
                label="Kick"
                title={`Kick ${member.name} from the clan?`}
                body={
                  <p>
                    Their membership is revoked: off the roster and leaderboard, no posting. The
                    account and its history stay, and you can reinstate them.
                  </p>
                }
                confirmLabel="Kick from clan"
                askReason
                busy={busy === "kick"}
                onConfirm={(r) => act("kick", { reason: r })}
              />
            ) : (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => act("reinstate")}
                className="btn btn-sm"
              >
                Reinstate
              </button>
            )}
            {member.role !== "leader" ? (
              <button
                type="button"
                disabled={busy !== null || member.isSample}
                onClick={() => act("promote")}
                className="btn btn-sm"
              >
                Promote
              </button>
            ) : null}
            {member.role !== "member" ? (
              <ConfirmAction
                label="Demote"
                title={`Demote ${member.name}?`}
                body={
                  <p>
                    {member.role === "leader"
                      ? "Someone else has to be leader first, or this will be refused."
                      : "They lose officer powers."}
                  </p>
                }
                confirmLabel="Demote"
                busy={busy === "demote"}
                onConfirm={() => act("demote")}
              />
            ) : null}
            <ConfirmAction
              label="Delete account"
              title={`Delete ${member.name}?`}
              body={
                <p>
                  Everything they logged goes too: matches, loadouts, scrims, duels. This cannot be
                  undone. Kicking keeps the record.
                </p>
              }
              confirmLabel="Delete permanently"
              askReason
              busy={busy === "delete"}
              onConfirm={async () => {
                await run("delete", url, "DELETE", undefined, "Account deleted.");
                onClose();
              }}
            />
          </ButtonRow>
          {member.isSample ? <p className="text-sm text-ash">Sample fighter: no rank changes.</p> : null}
        </div>
      </section>

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="border border-seam p-4">
          <h3 className="font-display text-lg text-white">Points</h3>
          <p className="mt-1 text-sm text-ash">
            Added straight to their rating and shown on the public leaderboard.
          </p>
          <label className="mt-4 block">
            <span className="label">Points (negative takes away)</span>
            <input
              className="field num"
              inputMode="numeric"
              value={delta}
              onChange={(event) => setDelta(Number(event.target.value.replace(/[^\d-]/g, "")) || 0)}
            />
          </label>
          <label className="mt-3 block">
            <span className="label">Reason</span>
            <input
              className="field"
              value={reason}
              maxLength={160}
              placeholder="Won the winter open"
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy !== null || delta === 0}
            onClick={() => act("points", { delta, reason: reason || null })}
            className="btn btn-lit btn-sm mt-4"
          >
            Apply {delta > 0 ? `+${delta}` : delta} RR
          </button>
        </div>
        <div className="border border-seam p-4">
          <h3 className="font-display text-lg text-white">Leaderboard position</h3>
          <p className="mt-1 text-sm text-ash">
            Pin them to a place. Rating order applies to everyone else.
          </p>
          <label className="mt-4 block">
            <span className="label">Position</span>
            <input
              className="field num"
              inputMode="numeric"
              value={rank}
              onChange={(event) => setRank(Number(event.target.value.replace(/\D/g, "")) || 1)}
            />
          </label>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => act("rank", { rank })}
              className="btn btn-lit btn-sm"
            >
              Pin to {rank}
            </button>
            {member.rankOverride ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => act("rank", { rank: null })}
                className="btn btn-sm"
              >
                Unpin
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <form
        className="mt-8 space-y-5 border-t border-seam pt-6"
        onSubmit={async (event) => {
          event.preventDefault();
          await run(
            "save",
            url,
            "PATCH",
            {
              ...form,
              email: form.email || null,
              ign: form.ign || null,
              playRole: form.playRole || null,
              codmRank: form.codmRank || null,
              weapon: form.weapon || null,
              codmUid: form.codmUid || null,
              bio: form.bio || null,
              adminNote: form.adminNote || null,
            },
            "Member updated.",
          );
          onChanged();
        }}
      >
        <h3 className="font-display text-lg text-white">Player information</h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Username" value={form.username} maxLength={16} onChange={(e) => set("username", e.target.value)} required />
          <TextField label="Email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
          <TextField label="In-game name" value={form.ign} maxLength={24} onChange={(e) => set("ign", e.target.value)} />
          <SelectField label="Main" value={form.main} onChange={(e) => set("main", e.target.value)}>
            <option value="MP">Multiplayer</option>
            <option value="BR">Battle Royale</option>
          </SelectField>
          <SelectField label="Tier" value={form.tier} onChange={(e) => set("tier", e.target.value)}>
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {TIER_NAME[t]}
              </option>
            ))}
          </SelectField>
          <SelectField label="Clan rank" value={form.role} onChange={(e) => set("role", e.target.value)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_NAME[r]}
              </option>
            ))}
          </SelectField>
          <TextField label="Play role" value={form.playRole} maxLength={24} onChange={(e) => set("playRole", e.target.value)} />
          <TextField label="CODM rank" value={form.codmRank} maxLength={16} onChange={(e) => set("codmRank", e.target.value)} />
          <TextField label="Favourite weapon" value={form.weapon} maxLength={32} onChange={(e) => set("weapon", e.target.value)} />
          <TextField label="CODM UID" value={form.codmUid} maxLength={24} onChange={(e) => set("codmUid", e.target.value)} />
        </div>
        <TextArea label="Bio" value={form.bio} maxLength={240} onChange={(e) => set("bio", e.target.value)} />
        <TextArea
          label="Administrator note"
          hint="Only administrators see this."
          value={form.adminNote}
          maxLength={240}
          onChange={(e) => set("adminNote", e.target.value)}
        />
        <button type="submit" disabled={busy !== null} className="btn btn-lit">
          {busy === "save" ? "Saving…" : "Save changes"}
        </button>
      </form>
    </dialog>
  );
}

export function CreateMemberDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { run, busy } = useAdminRun();
  const [issued, setIssued] = useState<{ name: string; password: string } | null>(null);
  const [form, setForm] = useState({
    username: "",
    email: "",
    main: "MP" as Mode,
    tier: "TRIAL" as Tier,
    role: "member" as Role,
    status: "ACTIVE" as MemberStatus,
    playRole: "",
    bio: "",
  });

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  return (
    <dialog ref={dialog} aria-label="Add a member" className="sheet sheet-wide text-left" onClose={onClose}>
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-display text-2xl text-white">Add a member</h2>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center text-white" aria-label="Close">
          <Icon name="close" size={20} />
        </button>
      </div>
      {issued ? (
        <div className="mt-5 bg-white p-5 text-black">
          <p className="font-bold">{issued.name} is on the roster.</p>
          <p className="mt-2">
            Temporary password:{" "}
            <code className="text-lg font-extrabold select-all">{issued.password}</code>
          </p>
          <p className="mt-2 text-sm">Send it to them now. It isn&apos;t shown again.</p>
          <button type="button" onClick={onClose} className="btn mt-4">
            Done
          </button>
        </div>
      ) : (
        <form
          className="mt-5 space-y-5"
          onSubmit={async (event) => {
            event.preventDefault();
            const result = await run<{ password: string; username: string }>(
              "create",
              "/api/admin/members",
              "POST",
              { ...form, email: form.email || null, playRole: form.playRole || null, bio: form.bio || null },
              "Member added.",
            );
            if (result) setIssued({ name: result.username, password: result.password });
          }}
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Username" value={form.username} maxLength={16} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
            <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <SelectField label="Main" value={form.main} onChange={(e) => setForm({ ...form, main: e.target.value as Mode })}>
              <option value="MP">Multiplayer</option>
              <option value="BR">Battle Royale</option>
            </SelectField>
            <SelectField label="Tier" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value as Tier })}>
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {TIER_NAME[t]}
                </option>
              ))}
            </SelectField>
            <SelectField label="Clan rank" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_NAME[r]}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as MemberStatus })}
            >
              {(["ACTIVE", "PENDING", "SUSPENDED"] as const).map((s) => (
                <option key={s} value={s}>
                  {STATUS_NAME[s]}
                </option>
              ))}
            </SelectField>
          </div>
          <TextField label="Play role" value={form.playRole} maxLength={24} onChange={(e) => setForm({ ...form, playRole: e.target.value })} />
          <TextArea label="Bio" value={form.bio} maxLength={240} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          <p className="text-sm text-ash">
            They get a temporary password, shown once here so you can hand it over.
          </p>
          <button type="submit" disabled={busy !== null} className="btn btn-lit">
            {busy === "create" ? "Adding…" : "Add member"}
          </button>
        </form>
      )}
    </dialog>
  );
}
