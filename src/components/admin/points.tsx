"use client";

import { useMemo, useState } from "react";
import {
  gameModesFor,
  mapsFor,
  MATCH_KINDS,
  type MatchKind,
  type Mode,
} from "@/lib/codm";
import { signed, timeAgo } from "@/lib/format";
import type { AdminMatchRow, AdminMember } from "@/lib/queries";
import { scoreMatch } from "@/lib/scoring";
import { toLocalInput } from "../match-form";
import { Icon } from "../icon";
import { ButtonRow, ConfirmAction, Panel, useAdminRun } from "./ui";

type Light = Pick<AdminMember, "id" | "name" | "username" | "rr" | "rrAdjust" | "status">;

export function PointsPanel({
  members,
  history,
}: {
  members: Light[];
  history: AdminMatchRow[];
}) {
  const { run, busy } = useAdminRun();
  const [picked, setPicked] = useState<number[]>([]);
  const [term, setTerm] = useState("");
  const [delta, setDelta] = useState(50);
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState<AdminMatchRow | null>(null);

  const shown = useMemo(
    () =>
      members.filter((m) =>
        `${m.name} ${m.username}`.toLowerCase().includes(term.trim().toLowerCase()),
      ),
    [members, term],
  );

  const award = async () => {
    let done = 0;
    for (const id of picked) {
      const result = await run(
        `points-${id}`,
        `/api/admin/members/${id}`,
        "POST",
        { action: "points", delta, reason: reason || null },
        "",
      );
      if (result) done += 1;
    }
    setPicked([]);
    setReason("");
    if (done) {
      // run() already toasted per call; keep it to one clear summary.
      await run("summary", "/api/admin/activity", "GET", undefined, "");
    }
  };

  return (
    <>
      <Panel
        title="Award or deduct points"
        note="Applies to every member you tick, one entry each in the activity log."
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div>
            <input
              className="field mb-3 max-w-sm"
              placeholder="Filter members"
              aria-label="Filter members"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
            <div className="max-h-[22rem] space-y-1.5 overflow-y-auto border border-seam p-2">
              {shown.map((m) => (
                <label
                  key={m.id}
                  className={`choice block !justify-items-stretch text-left ${m.status === "BANNED" ? "opacity-50" : ""}`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={picked.includes(m.id)}
                    onChange={(event) =>
                      setPicked((p) =>
                        event.target.checked ? [...p, m.id] : p.filter((id) => id !== m.id),
                      )
                    }
                  />
                  <span className="flex items-center gap-3 py-0.5">
                    <span className="min-w-0 flex-1 truncate">{m.name}</span>
                    <span className="num shrink-0 text-sm font-normal">{m.rr} RR</span>
                  </span>
                </label>
              ))}
              {shown.length === 0 ? <p className="p-3 text-ash">Nobody by that name.</p> : null}
            </div>
          </div>
          <div className="space-y-4">
            <label className="block">
              <span className="label">Points (negative deducts)</span>
              <input
                className="field num"
                inputMode="numeric"
                value={delta}
                onChange={(event) => setDelta(Number(event.target.value.replace(/[^\d-]/g, "")) || 0)}
              />
            </label>
            <label className="block">
              <span className="label">Reason</span>
              <input
                className="field"
                value={reason}
                maxLength={160}
                placeholder="Tournament winnings"
                onChange={(event) => setReason(event.target.value)}
              />
            </label>
            <p className="num text-sm text-ash">
              {picked.length} selected · {delta > 0 ? "+" : ""}
              {delta * picked.length} RR total
            </p>
            <button
              type="button"
              disabled={busy !== null || picked.length === 0 || delta === 0}
              onClick={award}
              className="btn btn-lit w-full"
            >
              {busy ? "Applying…" : delta > 0 ? "Award points" : "Deduct points"}
            </button>
          </div>
        </div>
      </Panel>

      <RecordPerformance members={members} />

      <Panel title="Recorded performances" note="Correct or remove any match. Rating updates at once.">
        <div className="scroller">
          <table className="grid-table min-w-[52rem]">
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">Match</th>
                <th scope="col" className="num-cell">
                  K/D/A
                </th>
                <th scope="col" className="num-cell">
                  RR
                </th>
                <th scope="col">When</th>
                <th scope="col">
                  <span className="sr-only">Controls</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((m) => (
                <tr key={m.id}>
                  <td className="font-bold text-white">{m.playerName}</td>
                  <td>
                    {m.map}
                    <span className="block text-xs text-ash">
                      {m.mode} {m.gameMode} · {m.kind.toLowerCase()}
                      {m.won ? " · won" : ""}
                      {m.placement ? ` · placed ${m.placement}` : ""}
                    </span>
                  </td>
                  <td className="num-cell">
                    {m.kills}/{m.deaths}/{m.assists}
                  </td>
                  <td className="num-cell font-bold text-white">{signed(m.points)}</td>
                  <td className="text-ash">{timeAgo(m.playedAt)}</td>
                  <td>
                    <ButtonRow>
                      <button type="button" onClick={() => setEditing(m)} className="btn btn-sm">
                        <Icon name="edit" size={15} />
                        Edit
                      </button>
                      <ConfirmAction
                        label="Delete"
                        title="Delete this match?"
                        body={
                          <p>
                            {signed(-m.points)} RR comes off {m.playerName}&apos;s rating. This
                            can&apos;t be undone.
                          </p>
                        }
                        confirmLabel="Delete match"
                        busy={busy === `del-${m.id}`}
                        onConfirm={() =>
                          run(
                            `del-${m.id}`,
                            `/api/admin/matches/${m.id}`,
                            "DELETE",
                            undefined,
                            "Match deleted.",
                          )
                        }
                      />
                    </ButtonRow>
                  </td>
                </tr>
              ))}
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-ash">
                    No matches recorded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      {editing ? <EditMatch match={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

/** Logs a match on a member's behalf, with the same rating maths they see. */
function RecordPerformance({ members }: { members: Light[] }) {
  const { run, busy } = useAdminRun();
  const [userId, setUserId] = useState<number | "">("");
  const [mode, setMode] = useState<Mode>("MP");
  const [gameMode, setGameMode] = useState("Hardpoint");
  const [map, setMap] = useState("Summit");
  const [kind, setKind] = useState<MatchKind>("RANKED");
  const [won, setWon] = useState(true);
  const [placement, setPlacement] = useState(1);
  const [kills, setKills] = useState(20);
  const [deaths, setDeaths] = useState(15);
  const [assists, setAssists] = useState(5);
  const [mvp, setMvp] = useState(false);
  const [playedAt, setPlayedAt] = useState(() => toLocalInput(new Date()));
  const br = mode === "BR";
  const { total } = scoreMatch({
    mode,
    gameMode,
    kind,
    won: br ? placement === 1 : won,
    placement: br ? placement : null,
    kills,
    deaths,
    assists,
    mvp,
  });

  return (
    <Panel
      title="Record a match performance"
      note={
        <>
          Worth <span className="num font-bold text-white">{signed(total)} RR</span> as filled in.
        </>
      }
    >
      <form
        className="grid gap-5 md:grid-cols-3"
        onSubmit={async (event) => {
          event.preventDefault();
          if (userId === "") return;
          await run(
            "record",
            "/api/admin/matches",
            "POST",
            {
              userId,
              mode,
              gameMode,
              map,
              kind,
              won: br ? placement === 1 : won,
              placement: br ? placement : null,
              kills,
              deaths,
              assists,
              mvp,
              notes: null,
              playedAt: new Date(playedAt).toISOString(),
            },
            `Recorded for ${members.find((m) => m.id === userId)?.name ?? "them"}.`,
          );
        }}
      >
        <label>
          <span className="label">Player</span>
          <select
            className="field"
            value={userId}
            onChange={(event) => setUserId(event.target.value ? Number(event.target.value) : "")}
            required
          >
            <option value="">Choose…</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} (@{m.username})
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Mode</span>
          <select
            className="field"
            value={mode}
            onChange={(event) => {
              const next = event.target.value as Mode;
              setMode(next);
              setGameMode(gameModesFor(next)[next === "BR" ? 2 : 0]);
              setMap(mapsFor(next)[0]);
            }}
          >
            <option value="MP">Multiplayer</option>
            <option value="BR">Battle Royale</option>
          </select>
        </label>
        <label>
          <span className="label">{br ? "Squad size" : "Game mode"}</span>
          <select className="field" value={gameMode} onChange={(event) => setGameMode(event.target.value)}>
            {gameModesFor(mode).map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Map</span>
          <select className="field" value={map} onChange={(event) => setMap(event.target.value)}>
            {mapsFor(mode).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Match type</span>
          <select className="field" value={kind} onChange={(event) => setKind(event.target.value as MatchKind)}>
            {MATCH_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Played</span>
          <input
            className="field"
            type="datetime-local"
            value={playedAt}
            onChange={(event) => setPlayedAt(event.target.value)}
            required
          />
        </label>
        {br ? (
          <label>
            <span className="label">Placement</span>
            <input
              className="field num"
              inputMode="numeric"
              value={placement}
              onChange={(event) => setPlacement(Number(event.target.value.replace(/\D/g, "")) || 1)}
            />
          </label>
        ) : (
          <label>
            <span className="label">Result</span>
            <select
              className="field"
              value={won ? "win" : "loss"}
              onChange={(event) => setWon(event.target.value === "win")}
            >
              <option value="win">Won</option>
              <option value="loss">Lost</option>
            </select>
          </label>
        )}
        {(
          [
            ["Kills", kills, setKills],
            ["Deaths", deaths, setDeaths],
            ["Assists", assists, setAssists],
          ] as const
        ).map(([label, value, set]) => (
          <label key={label}>
            <span className="label">{label}</span>
            <input
              className="field num"
              inputMode="numeric"
              value={value}
              onChange={(event) => set(Number(event.target.value.replace(/\D/g, "")) || 0)}
            />
          </label>
        ))}
        <label className="flex items-center gap-3 self-end pb-2">
          <input
            type="checkbox"
            className="size-5 accent-white"
            checked={mvp}
            onChange={(event) => setMvp(event.target.checked)}
          />
          <span className="font-semibold text-white">MVP</span>
        </label>
        <div className="md:col-span-3">
          <button type="submit" disabled={busy !== null || userId === ""} className="btn btn-lit">
            {busy === "record" ? "Recording…" : "Record performance"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

function EditMatch({ match, onClose }: { match: AdminMatchRow; onClose: () => void }) {
  const { run, busy } = useAdminRun();
  const [kills, setKills] = useState(match.kills);
  const [deaths, setDeaths] = useState(match.deaths);
  const [assists, setAssists] = useState(match.assists);
  const [won, setWon] = useState(match.won);
  const [placement, setPlacement] = useState(match.placement ?? 1);
  const [mvp, setMvp] = useState(match.mvp);
  const [playedAt, setPlayedAt] = useState(() => toLocalInput(new Date(match.playedAt)));
  const br = match.mode === "BR";
  const { total } = scoreMatch({
    mode: match.mode,
    gameMode: match.gameMode,
    kind: match.kind,
    won: br ? placement === 1 : won,
    placement: br ? placement : null,
    kills,
    deaths,
    assists,
    mvp,
  });

  return (
    <dialog open aria-label="Edit match" className="sheet sheet-wide text-left">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl text-white">Edit {match.playerName}&apos;s match</h2>
          <p className="text-sm text-ash">
            {match.mode} {match.gameMode} on {match.map} · worth{" "}
            <span className="num font-bold text-white">{signed(total)} RR</span> (was{" "}
            {signed(match.points)})
          </p>
        </div>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center text-white" aria-label="Close">
          <Icon name="close" size={20} />
        </button>
      </div>
      <form
        className="mt-5 grid gap-4 sm:grid-cols-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const saved = await run(
            "edit",
            `/api/admin/matches/${match.id}`,
            "PATCH",
            {
              mode: match.mode,
              gameMode: match.gameMode,
              map: match.map,
              kind: match.kind,
              won: br ? placement === 1 : won,
              placement: br ? placement : null,
              kills,
              deaths,
              assists,
              mvp,
              notes: match.notes,
              playedAt: new Date(playedAt).toISOString(),
            },
            "Match updated.",
          );
          if (saved) onClose();
        }}
      >
        {br ? (
          <label>
            <span className="label">Placement</span>
            <input
              className="field num"
              value={placement}
              inputMode="numeric"
              onChange={(event) => setPlacement(Number(event.target.value.replace(/\D/g, "")) || 1)}
            />
          </label>
        ) : (
          <label>
            <span className="label">Result</span>
            <select className="field" value={won ? "win" : "loss"} onChange={(e) => setWon(e.target.value === "win")}>
              <option value="win">Won</option>
              <option value="loss">Lost</option>
            </select>
          </label>
        )}
        {(
          [
            ["Kills", kills, setKills],
            ["Deaths", deaths, setDeaths],
            ["Assists", assists, setAssists],
          ] as const
        ).map(([label, value, set]) => (
          <label key={label}>
            <span className="label">{label}</span>
            <input
              className="field num"
              inputMode="numeric"
              value={value}
              onChange={(event) => set(Number(event.target.value.replace(/\D/g, "")) || 0)}
            />
          </label>
        ))}
        <label>
          <span className="label">Played</span>
          <input
            className="field"
            type="datetime-local"
            value={playedAt}
            onChange={(event) => setPlayedAt(event.target.value)}
          />
        </label>
        <label className="flex items-center gap-3 self-end pb-2">
          <input type="checkbox" className="size-5 accent-white" checked={mvp} onChange={(e) => setMvp(e.target.checked)} />
          <span className="font-semibold text-white">MVP</span>
        </label>
        <div className="sm:col-span-3">
          <button type="submit" disabled={busy !== null} className="btn btn-lit">
            {busy === "edit" ? "Saving…" : "Save score"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
