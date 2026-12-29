"use client";

import { useEffect, useRef, useState } from "react";
import type { Scrim } from "@/db/schema";
import {
  SCRIM_KINDS,
  SCRIM_STATUS_NAME,
  type Mode,
  type ScrimKind,
  type ScrimStatus,
} from "@/lib/codm";
import type { AdminScrim } from "@/lib/queries";
import { toLocalInput } from "../match-form";
import { Icon } from "../icon";
import { LocalTime } from "../time";
import { ButtonRow, ConfirmAction, Panel, useAdminRun } from "./ui";

type Light = { id: number; name: string; username: string };

export function ScrimsPanel({
  scrims,
  members,
}: {
  scrims: AdminScrim[];
  members: Light[];
}) {
  const [editing, setEditing] = useState<AdminScrim | "new" | null>(null);
  const { run, busy } = useAdminRun();

  const setStatus = (scrim: AdminScrim, status: ScrimStatus) =>
    run(
      `status-${scrim.id}`,
      `/api/admin/scrims/${scrim.id}`,
      "PATCH",
      { ...toInput(scrim), status },
      status === "CANCELLED" ? "Scrim cancelled." : "Marked completed.",
    );

  return (
    <>
      <Panel
        title="Scrims and events"
        note="Booked here, shown on the public scrims page at once."
        action={
          <button type="button" onClick={() => setEditing("new")} className="btn btn-lit btn-sm">
            <Icon name="plus" size={16} />
            New scrim
          </button>
        }
      >
        <div className="scroller">
          <table className="grid-table min-w-[62rem]">
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">When</th>
                <th scope="col">Room</th>
                <th scope="col" className="num-cell">
                  Slots
                </th>
                <th scope="col">Status</th>
                <th scope="col" className="num-cell">
                  Score
                </th>
                <th scope="col">Controls</th>
              </tr>
            </thead>
            <tbody>
              {scrims.map((s) => (
                <tr key={s.id}>
                  <td>
                    <span className="block font-bold text-white">{s.title}</span>
                    <span className="block text-xs text-ash">
                      {SCRIM_KINDS.find((k) => k.value === s.kind)?.label} · {s.mode}
                      {s.opponent ? ` vs ${s.opponent}` : ""} · hosted by {s.hostName}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    <LocalTime iso={s.startsAt.toISOString()} format="date" />
                    <span className="block text-xs text-ash">
                      <LocalTime iso={s.startsAt.toISOString()} format="time" />
                      {s.duration ? ` · ${s.duration} min` : ""}
                    </span>
                  </td>
                  <td className="max-w-[12rem] truncate">{s.location ?? "—"}</td>
                  <td className="num-cell">
                    {s.going.length}/{s.slots}
                  </td>
                  <td>
                    <span
                      className={`inline-flex h-6 items-center px-2 text-xs font-extrabold ${
                        s.status === "COMPLETED"
                          ? "bg-white text-black"
                          : s.status === "CANCELLED"
                            ? "border border-dashed border-current text-ash line-through"
                            : "border border-current text-white"
                      }`}
                    >
                      {SCRIM_STATUS_NAME[s.status]}
                    </span>
                  </td>
                  <td className="num-cell font-bold text-white">
                    {s.ourScore !== null && s.theirScore !== null
                      ? `${s.ourScore} : ${s.theirScore}`
                      : "—"}
                  </td>
                  <td>
                    <ButtonRow>
                      <button type="button" onClick={() => setEditing(s)} className="btn btn-sm">
                        <Icon name="edit" size={15} />
                        Edit
                      </button>
                      {s.status === "SCHEDULED" ? (
                        <>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => setStatus(s, "COMPLETED")}
                            className="btn btn-sm"
                          >
                            Complete
                          </button>
                          <ConfirmAction
                            label="Cancel"
                            title={`Cancel ${s.title}?`}
                            body={<p>It stays listed as cancelled, and booked players can see why.</p>}
                            confirmLabel="Cancel scrim"
                            busy={busy === `cancel-${s.id}`}
                            onConfirm={() => setStatus(s, "CANCELLED")}
                          />
                        </>
                      ) : null}
                      <ConfirmAction
                        label="Delete"
                        title={`Delete ${s.title}?`}
                        body={<p>Booked players lose their spot and any score leaves the record.</p>}
                        confirmLabel="Delete scrim"
                        busy={busy === `del-${s.id}`}
                        onConfirm={() =>
                          run(`del-${s.id}`, `/api/admin/scrims/${s.id}`, "DELETE", undefined, "Scrim deleted.")
                        }
                      />
                    </ButtonRow>
                  </td>
                </tr>
              ))}
              {scrims.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ash">
                    Nothing booked.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      {editing ? (
        <ScrimDialog
          scrim={editing === "new" ? null : editing}
          members={members}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

function toInput(s: AdminScrim | Scrim) {
  return {
    title: s.title,
    kind: s.kind,
    mode: s.mode,
    opponent: s.opponent,
    format: s.format,
    duration: s.duration,
    location: s.location,
    status: s.status,
    slots: s.slots,
    startsAt: new Date(s.startsAt).toISOString(),
    notes: s.notes,
    ourScore: s.ourScore,
    theirScore: s.theirScore,
  };
}

function ScrimDialog({
  scrim,
  members,
  onClose,
}: {
  scrim: AdminScrim | null;
  members: Light[];
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { run, busy } = useAdminRun();
  const [form, setForm] = useState(() =>
    scrim
      ? toInput(scrim)
      : {
          title: "",
          kind: "SCRIM" as ScrimKind,
          mode: "MP" as Mode,
          opponent: "",
          format: "",
          duration: 120 as number | null,
          location: "",
          status: "SCHEDULED" as ScrimStatus,
          slots: 5,
          startsAt: new Date(Date.now() + 86_400_000).toISOString(),
          notes: "",
          ourScore: null as number | null,
          theirScore: null as number | null,
        },
  );
  const [starts, setStarts] = useState(() => toLocalInput(new Date(form.startsAt)));
  const [roster, setRoster] = useState<number[]>(scrim?.going.map((g) => g.id) ?? []);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  const save = async () => {
    const body = { ...form, startsAt: new Date(starts).toISOString() };
    const saved = scrim
      ? await run("save", `/api/admin/scrims/${scrim.id}`, "PATCH", body, "Scrim updated.")
      : await run<{ id: number }>("save", "/api/admin/scrims", "POST", body, "Scrim created.");
    return saved;
  };

  return (
    <dialog ref={dialog} aria-label={scrim ? "Edit scrim" : "New scrim"} className="sheet sheet-wide text-left" onClose={onClose}>
      <div className="flex items-start justify-between gap-4 border-b border-seam pb-4">
        <h2 className="font-display text-2xl text-white">{scrim ? "Edit scrim" : "New scrim"}</h2>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center text-white" aria-label="Close">
          <Icon name="close" size={20} />
        </button>
      </div>
      <form
        className="mt-5 grid gap-5 md:grid-cols-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const saved = await save();
          if (saved && scrim) {
            await run(
              "roster",
              `/api/admin/scrims/${scrim.id}`,
              "POST",
              { userIds: roster },
              "Roster assigned.",
            );
          }
          if (saved) onClose();
        }}
      >
        <label className="md:col-span-2">
          <span className="label">Title</span>
          <input className="field" value={form.title} maxLength={60} required onChange={(e) => set("title", e.target.value)} />
        </label>
        <label>
          <span className="label">Type</span>
          <select className="field" value={form.kind} onChange={(e) => set("kind", e.target.value as ScrimKind)}>
            {SCRIM_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Mode</span>
          <select className="field" value={form.mode} onChange={(e) => set("mode", e.target.value as Mode)}>
            <option value="MP">Multiplayer</option>
            <option value="BR">Battle Royale</option>
          </select>
        </label>
        <label>
          <span className="label">Opponent</span>
          <input className="field" value={form.opponent ?? ""} maxLength={40} onChange={(e) => set("opponent", e.target.value)} />
        </label>
        <label>
          <span className="label">Format</span>
          <input
            className="field"
            value={form.format ?? ""}
            maxLength={80}
            placeholder="Best of 5, 2026 map pool"
            onChange={(e) => set("format", e.target.value)}
          />
        </label>
        <label>
          <span className="label">Date and time</span>
          <input className="field" type="datetime-local" value={starts} required onChange={(e) => setStarts(e.target.value)} />
        </label>
        <label>
          <span className="label">Duration (minutes)</span>
          <input
            className="field num"
            inputMode="numeric"
            value={form.duration ?? ""}
            onChange={(e) => set("duration", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)}
          />
        </label>
        <label>
          <span className="label">Room or location</span>
          <input
            className="field"
            value={form.location ?? ""}
            maxLength={120}
            placeholder="Room code 4417 · #scrims"
            onChange={(e) => set("location", e.target.value)}
          />
        </label>
        <label>
          <span className="label">Slots</span>
          <input
            className="field num"
            inputMode="numeric"
            value={form.slots}
            onChange={(e) => set("slots", Number(e.target.value.replace(/\D/g, "")) || 1)}
          />
        </label>
        <label>
          <span className="label">Status</span>
          <select className="field" value={form.status} onChange={(e) => set("status", e.target.value as ScrimStatus)}>
            {(["SCHEDULED", "COMPLETED", "CANCELLED"] as const).map((s) => (
              <option key={s} value={s}>
                {SCRIM_STATUS_NAME[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Our score</span>
          <input
            className="field num"
            inputMode="numeric"
            value={form.ourScore ?? ""}
            onChange={(e) => set("ourScore", e.target.value === "" ? null : Number(e.target.value))}
          />
        </label>
        <label>
          <span className="label">Their score</span>
          <input
            className="field num"
            inputMode="numeric"
            value={form.theirScore ?? ""}
            onChange={(e) => set("theirScore", e.target.value === "" ? null : Number(e.target.value))}
          />
        </label>
        <label className="md:col-span-2">
          <span className="label">Notes for the clan</span>
          <textarea className="field" rows={3} maxLength={500} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} />
        </label>

        {scrim ? (
          <fieldset className="md:col-span-2">
            <legend className="label">
              Assigned players ({roster.length} of {form.slots})
            </legend>
            <div className="max-h-[16rem] space-y-1.5 overflow-y-auto border border-seam p-2">
              {members.map((m) => (
                <label key={m.id} className="choice block !justify-items-stretch text-left">
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={roster.includes(m.id)}
                    onChange={(event) =>
                      setRoster((r) =>
                        event.target.checked ? [...r, m.id] : r.filter((id) => id !== m.id),
                      )
                    }
                  />
                  <span className="flex items-center gap-3 py-0.5">
                    <span className="min-w-0 flex-1 truncate">{m.name}</span>
                    <span className="shrink-0 text-sm font-normal">@{m.username}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-ash">
              Saved with the scrim. Assigned players appear on the public page and in their HQ.
            </p>
          </fieldset>
        ) : null}

        <div className="md:col-span-2">
          <button type="submit" disabled={busy !== null} className="btn btn-lit">
            {busy ? "Saving…" : scrim ? "Save scrim" : "Create scrim"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
