"use client";

import { useRef, useState } from "react";
import type { Announcement, Clan, StatsOverride } from "@/db/schema";
import { timeAgo } from "@/lib/format";
import type { AdminMember } from "@/lib/queries";
import { Crest } from "../crest";
import { CutLink } from "../cut";
import { Icon } from "../icon";
import { ButtonRow, ConfirmAction, Panel, useAdminRun } from "./ui";

type Light = Pick<AdminMember, "id" | "name" | "username" | "tier" | "main" | "crest">;

import { toDataUrl } from "@/lib/picture";

export function ContentPanel({
  clan,
  members,
  announcements,
  queue,
}: {
  clan: Clan;
  members: Light[];
  announcements: Announcement[];
  queue: {
    matches: { id: number; what: string; who: string | null; username: string; detail: number; at: Date }[];
    loadouts: { id: number; what: string; who: string | null; username: string; detail: string; at: Date }[];
    scrims: { id: number; what: string; who: string | null; username: string; at: Date }[];
    duels: { id: number; what: string; who: string; username: string; detail: number; at: Date }[];
  };
}) {
  const { run, busy } = useAdminRun();
  const [form, setForm] = useState({
    motto: clan.motto,
    about: clan.about,
    requirements: clan.requirements,
    recruiting: clan.recruiting,
    discordUrl: clan.discordUrl ?? "",
    intro: clan.intro ?? "",
    promoTitle: clan.promoTitle ?? "",
    promoBody: clan.promoBody ?? "",
    promoCta: clan.promoCta ?? "",
    promoHref: clan.promoHref ?? "",
    heroImage: clan.heroImage ?? "",
    featured: (clan.featured ?? []) as string[],
    stats: (clan.statsOverride ?? {}) as StatsOverride,
  });
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setStat = (key: keyof StatsOverride, value: string) =>
    set("stats", { ...form.stats, [key]: value === "" ? null : Number(value) });

  const move = (index: number, by: number) => {
    const next = [...form.featured];
    const target = index + by;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    set("featured", next);
  };

  return (
    <>
      <Panel
        title="Landing page"
        note="Everything here is what visitors see on the front page and the clan page."
        action={
          <button
            type="button"
            disabled={busy !== null}
            onClick={() =>
              run(
                "clan",
                "/api/admin/clan",
                "PATCH",
                {
                  ...form,
                  discordUrl: form.discordUrl || null,
                  intro: form.intro || null,
                  promoTitle: form.promoTitle || null,
                  promoBody: form.promoBody || null,
                  promoCta: form.promoCta || null,
                  promoHref: form.promoHref || null,
                  heroImage: form.heroImage || null,
                  statsOverride: Object.values(form.stats).some((v) => v !== null && v !== undefined)
                    ? form.stats
                    : null,
                },
                "Landing page updated.",
              )
            }
            className="btn btn-lit btn-sm"
          >
            {busy === "clan" ? "Saving…" : "Save everything"}
          </button>
        }
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-5">
            <Field label="Front page introduction">
              <textarea
                className="field"
                rows={4}
                maxLength={320}
                value={form.intro}
                placeholder="A Call of Duty: Mobile clan. Multiplayer and Battle Royale mains…"
                onChange={(e) => set("intro", e.target.value)}
              />
            </Field>
            <Field label="Featured players" hint="Shown as war banners on the front page and roster, in this order. Empty means the T1 line-up.">
              <ul className="space-y-1.5">
                {form.featured.map((name, i) => {
                  const member = members.find((m) => m.username.toLowerCase() === name.toLowerCase());
                  return (
                    <li key={`${name}-${i}`} className="flex items-center gap-2 border border-seam px-3 py-2">
                      {member ? <Crest crest={member.crest} size={26} className="text-white" /> : null}
                      <span className="min-w-0 flex-1 truncate font-semibold text-white">
                        {member?.name ?? name}
                      </span>
                      <button type="button" onClick={() => move(i, -1)} className="btn btn-sm !min-h-9 !px-2" aria-label={`Move ${name} up`}>
                        <Icon name="up" size={15} />
                      </button>
                      <button type="button" onClick={() => move(i, 1)} className="btn btn-sm !min-h-9 !px-2" aria-label={`Move ${name} down`}>
                        <Icon name="down" size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => set("featured", form.featured.filter((_, index) => index !== i))}
                        className="btn btn-sm !min-h-9 !px-2"
                        aria-label={`Remove ${name}`}
                      >
                        <Icon name="close" size={15} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <select
                className="field mt-2"
                value=""
                onChange={(event) => {
                  const value = event.target.value;
                  if (value && !form.featured.some((f) => f.toLowerCase() === value.toLowerCase())) {
                    set("featured", [...form.featured, value]);
                  }
                }}
              >
                <option value="">Add a featured player…</option>
                {members
                  .filter(
                    (m) =>
                      !form.featured.some((f) => f.toLowerCase() === m.username.toLowerCase()),
                  )
                  .map((m) => (
                    <option key={m.id} value={m.username}>
                      {m.name} (@{m.username})
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Hero picture" hint="Upload a square picture, or type a path like /art/hero.webp. Empty uses the ronin artwork.">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={file}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={async (event) => {
                    const picked = event.target.files?.[0];
                    if (!picked) return;
                    try {
                      set("heroImage", await toDataUrl(picked, 900));
                    } catch {
                      set("heroImage", "");
                    }
                  }}
                />
                <button type="button" onClick={() => file.current?.click()} className="btn btn-sm">
                  Upload picture
                </button>
                {form.heroImage ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={form.heroImage} alt="" className="h-14 w-24 border border-seam object-cover" />
                    <button type="button" onClick={() => set("heroImage", "")} className="btn btn-sm">
                      Clear
                    </button>
                  </>
                ) : null}
              </div>
              <input
                className="field mt-2"
                value={form.heroImage.startsWith("data:") ? "uploaded picture" : form.heroImage}
                readOnly={form.heroImage.startsWith("data:")}
                placeholder="/art/hero.webp"
                onChange={(e) => set("heroImage", e.target.value)}
              />
            </Field>
          </div>

          <div className="space-y-5">
            <Field label="Promotional block" hint="Shown near the bottom of the front page.">
              <input className="field" value={form.promoTitle} maxLength={80} placeholder="Open scrims every week" onChange={(e) => set("promoTitle", e.target.value)} />
              <textarea className="field mt-2" rows={3} maxLength={400} value={form.promoBody} placeholder="What you want visitors to know." onChange={(e) => set("promoBody", e.target.value)} />
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <input className="field" value={form.promoCta} maxLength={40} placeholder="Button text" onChange={(e) => set("promoCta", e.target.value)} />
                <input className="field" value={form.promoHref} maxLength={120} placeholder="/join or https://…" onChange={(e) => set("promoHref", e.target.value)} />
              </div>
            </Field>
            <Field label="Displayed statistics" hint="Empty boxes use the real numbers from the database.">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["total", "Fighters"],
                    ["t1", "On T1"],
                    ["mp", "MP mains"],
                    ["br", "BR mains"],
                    ["wins", "Scrims won"],
                    ["losses", "Scrims lost"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    <span className="label !mb-1 text-xs">{label}</span>
                    <input
                      className="field num"
                      inputMode="numeric"
                      value={form.stats[key] ?? ""}
                      onChange={(e) => setStat(key, e.target.value.replace(/\D/g, ""))}
                    />
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Motto">
              <input className="field" value={form.motto} maxLength={120} onChange={(e) => set("motto", e.target.value)} />
            </Field>
            <Field label="About the clan">
              <textarea className="field" rows={5} maxLength={900} value={form.about} onChange={(e) => set("about", e.target.value)} />
            </Field>
            <Field label="Requirements" hint="One per line.">
              <textarea className="field" rows={5} maxLength={900} value={form.requirements} onChange={(e) => set("requirements", e.target.value)} />
            </Field>
            <Field label="Discord invite">
              <input className="field" value={form.discordUrl} placeholder="https://discord.gg/" onChange={(e) => set("discordUrl", e.target.value)} />
            </Field>
            <label className="flex items-center gap-3">
              <input type="checkbox" className="size-5 accent-white" checked={form.recruiting} onChange={(e) => set("recruiting", e.target.checked)} />
              <span className="font-semibold text-white">Recruiting now</span>
            </label>
          </div>
        </div>
      </Panel>

      <AnnouncementsPanel announcements={announcements} run={run} busy={busy} />

      <Panel title="Moderate content" note="Anything members have posted. Removing it also removes it from the public site.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Queue
            title="Matches"
            rows={queue.matches.map((m) => ({
              id: m.id,
              label: `${m.what} · ${m.detail} RR`,
              who: m.who ?? m.username,
              at: m.at,
            }))}
            type="match"
            run={run}
            busy={busy}
          />
          <Queue
            title="Loadouts"
            rows={queue.loadouts.map((l) => ({
              id: l.id,
              label: `${l.what} · ${l.detail}`,
              who: l.who ?? l.username,
              at: l.at,
            }))}
            type="loadout"
            run={run}
            busy={busy}
          />
          <Queue
            title="Scrims"
            rows={queue.scrims.map((s) => ({ id: s.id, label: s.what, who: s.who ?? s.username, at: s.at }))}
            type="scrim"
            run={run}
            busy={busy}
          />
          <Queue
            title="Duels"
            rows={queue.duels.map((d) => ({
              id: d.id,
              label: `${d.what} · ${d.detail} RR`,
              who: `${d.who} vs ${d.username}`,
              at: d.at,
            }))}
            type="duel"
            run={run}
            busy={busy}
          />
        </div>
      </Panel>
    </>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="label">{label}</p>
      {children}
      {hint ? <p className="mt-1.5 text-sm text-ash">{hint}</p> : null}
    </div>
  );
}

function Queue({
  title,
  rows,
  type,
  run,
  busy,
}: {
  title: string;
  rows: { id: number; label: string; who: string; at: Date }[];
  type: "match" | "loadout" | "scrim" | "duel";
  run: ReturnType<typeof useAdminRun>["run"];
  busy: string | null;
}) {
  return (
    <div>
      <h3 className="font-display text-lg text-white">{title}</h3>
      <ul className="mt-2 border-t border-seam">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center gap-3 border-b border-seam py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-white">{row.label}</span>
              <span className="block truncate text-xs text-ash">
                {row.who} · {timeAgo(row.at)}
              </span>
            </span>
            <ConfirmAction
              label="Remove"
              title={`Remove this ${type}?`}
              body={<p>{row.label} by {row.who} comes off the public site. This can&apos;t be undone.</p>}
              confirmLabel="Remove"
              busy={busy === `${type}-${row.id}`}
              onConfirm={() =>
                run(`${type}-${row.id}`, "/api/admin/moderate", "POST", { type, id: row.id }, "Removed.")
              }
            />
          </li>
        ))}
        {rows.length === 0 ? <li className="py-4 text-sm text-ash">Nothing posted yet.</li> : null}
      </ul>
    </div>
  );
}

function AnnouncementsPanel({
  announcements,
  run,
  busy,
}: {
  announcements: Announcement[];
  run: ReturnType<typeof useAdminRun>["run"];
  busy: string | null;
}) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);

  return (
    <Panel title="Announcements" note="Shown on the front page, the clan page and every member's HQ.">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const payload = { title, body, pinned };
            if (editing) {
              await run(`ann-${editing.id}`, `/api/admin/announcements/${editing.id}`, "PATCH", payload, "Announcement updated.");
              setEditing(null);
            } else {
              await run("ann", "/api/admin/announcements", "POST", payload, "Announcement posted.");
            }
            setTitle("");
            setBody("");
            setPinned(false);
          }}
        >
          <Field label={editing ? "Edit announcement" : "New announcement"}>
            <input className="field" value={title} maxLength={80} placeholder="Scrim times move to Fridays" required onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <textarea className="field" rows={4} value={body} maxLength={600} placeholder="What the clan needs to know." required onChange={(e) => setBody(e.target.value)} />
          <label className="flex items-center gap-3">
            <input type="checkbox" className="size-5 accent-white" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            <span className="font-semibold text-white">Pin to the top</span>
          </label>
          <ButtonRow>
            <button type="submit" disabled={busy !== null} className="btn btn-lit btn-sm">
              {editing ? "Save changes" : "Post announcement"}
            </button>
            {editing ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setEditing(null);
                  setTitle("");
                  setBody("");
                  setPinned(false);
                }}
              >
                Cancel edit
              </button>
            ) : null}
          </ButtonRow>
        </form>
        <ul className="space-y-2">
          {announcements.map((a) => (
            <li key={a.id} className="border border-seam p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-white">
                    {a.pinned ? <span className="mr-2 text-xs">◆</span> : null}
                    {a.title}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{a.body}</p>
                  <p className="mt-2 text-xs text-ash">
                    {a.createdBy ?? "clan"} · {timeAgo(a.publishedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setEditing(a);
                      setTitle(a.title);
                      setBody(a.body);
                      setPinned(a.pinned);
                    }}
                  >
                    <Icon name="edit" size={15} />
                  </button>
                  <ConfirmAction
                    label={<Icon name="trash" size={15} />}
                    title="Delete announcement?"
                    body={<p>{a.title} comes off the site for everyone.</p>}
                    confirmLabel="Delete"
                    busy={busy === `del-ann-${a.id}`}
                    onConfirm={() =>
                      run(`del-ann-${a.id}`, `/api/admin/announcements/${a.id}`, "DELETE", undefined, "Announcement deleted.")
                    }
                  />
                </div>
              </div>
            </li>
          ))}
          {announcements.length === 0 ? (
            <li className="border border-dashed border-[#565656] p-6 text-center text-ash">
              Nothing announced yet.
            </li>
          ) : null}
        </ul>
      </div>
      <p className="mt-5 text-sm text-ash">
        Members see these on their HQ.{" "}
        <CutLink href="/clan" className="link">
          Check the clan page
        </CutLink>
      </p>
    </Panel>
  );
}
