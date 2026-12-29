"use client";

import { useState } from "react";
import type { Standing } from "@/lib/queries";
import { Crest } from "../crest";
import { CutLink } from "../cut";
import { Icon } from "../icon";
import { FormMarks } from "../tags";
import { CreateMemberDialog } from "./members";
import { ButtonRow, ConfirmAction, Panel, useAdminRun } from "./ui";

/**
 * The same board the public site shows. Every change here lands on it at once,
 * because it is the same query with the same rows.
 */
export function LeaderboardPanel({ rows }: { rows: Standing[] }) {
  const { run, busy } = useAdminRun();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Standing | null>(null);

  return (
    <>
      <Panel
        title="Leaderboard"
        note={`${rows.length} ranked fighters, all time. Manual points and pinned positions are marked.`}
        action={
          <ButtonRow>
            <button type="button" onClick={() => setAdding(true)} className="btn btn-lit btn-sm">
              <Icon name="plus" size={16} />
              Add player
            </button>
            <ConfirmAction
              label="Reset manual points"
              title="Clear every hand-made adjustment?"
              body={
                <p>
                  Points added or taken away by hand go back to zero for everyone. Ratings return to
                  what the logged matches say. Matches themselves are untouched.
                </p>
              }
              confirmLabel="Reset all manual points"
              busy={busy === "reset-points"}
              onConfirm={() =>
                run(
                  "reset-points",
                  "/api/admin/leaderboard",
                  "POST",
                  { action: "reset-adjustments" },
                  "Manual points cleared.",
                )
              }
            />
            <ConfirmAction
              label="Reset pinned ranks"
              title="Unpin every position?"
              body={<p>The board goes back to rating order for everyone.</p>}
              confirmLabel="Unpin everyone"
              busy={busy === "reset-ranks"}
              onConfirm={() =>
                run(
                  "reset-ranks",
                  "/api/admin/leaderboard",
                  "POST",
                  { action: "reset-overrides" },
                  "Pinned ranks cleared.",
                )
              }
            />
          </ButtonRow>
        }
      >
        <div className="scroller">
          <table className="grid-table min-w-[58rem]">
            <thead>
              <tr>
                <th scope="col">Pos</th>
                <th scope="col">Fighter</th>
                <th scope="col" className="num-cell">
                  RR
                </th>
                <th scope="col" className="num-cell">
                  K/D
                </th>
                <th scope="col" className="num-cell">
                  Wins
                </th>
                <th scope="col">Form</th>
                <th scope="col">Controls</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="num-cell font-display text-lg text-white">
                    {row.rank}
                    {row.override ? <span className="block text-[0.65rem] text-ash">pinned</span> : null}
                  </td>
                  <td>
                    <span className="flex items-center gap-3">
                      <Crest crest={row.crest} size={32} className="shrink-0 text-white" />
                      <span className="min-w-0">
                        <CutLink
                          href={`/players/${row.username}`}
                          className="block truncate font-bold text-white hover:underline"
                        >
                          {row.name}
                        </CutLink>
                        <span className="block truncate text-xs text-ash">
                          @{row.username} · {row.main} · {row.tier}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="num-cell font-bold text-white">
                    {row.rr}
                    {row.adjust ? (
                      <span className="block text-xs font-normal text-ash">
                        {row.adjust > 0 ? "+" : ""}
                        {row.adjust} by hand
                      </span>
                    ) : null}
                  </td>
                  <td className="num-cell">{row.kd.toFixed(2)}</td>
                  <td className="num-cell">{Math.round(row.winRate * 100)}%</td>
                  <td>
                    <FormMarks marks={row.form} />
                  </td>
                  <td>
                    <ButtonRow>
                      <button type="button" onClick={() => setEditing(row)} className="btn btn-sm">
                        Adjust
                      </button>
                      <ConfirmAction
                        label="Remove"
                        title={`Take ${row.name} off the board?`}
                        body={
                          <p>
                            Kicks them from the clan, so they leave the roster and the leaderboard.
                            Their account and history stay, and you can reinstate them from Members.
                          </p>
                        }
                        confirmLabel="Remove from board"
                        askReason
                        busy={busy === `kick-${row.id}`}
                        onConfirm={(reason) =>
                          run(
                            `kick-${row.id}`,
                            `/api/admin/members/${row.id}`,
                            "POST",
                            { action: "kick", reason },
                            `${row.name} is off the board.`,
                          )
                        }
                      />
                    </ButtonRow>
                  </td>
                </tr>
              ))}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-ash">
                    The board is empty. Add a player, or let members log matches.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      {adding ? <CreateMemberDialog onClose={() => setAdding(false)} /> : null}
      {editing ? (
        <AdjustDialog
          row={editing}
          onClose={() => setEditing(null)}
          run={run}
          busy={busy}
        />
      ) : null}
    </>
  );
}

function AdjustDialog({
  row,
  onClose,
  run,
  busy,
}: {
  row: Standing;
  onClose: () => void;
  run: ReturnType<typeof useAdminRun>["run"];
  busy: string | null;
}) {
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("");
  const [rank, setRank] = useState(row.override ?? row.rank);
  const url = `/api/admin/members/${row.id}`;

  return (
    <dialog open aria-label={`Adjust ${row.name}`} className="sheet text-left">
      <h2 className="font-display text-2xl text-white">{row.name}</h2>
      <p className="num mt-1 text-ash">
        {row.rr} RR now{row.adjust ? ` (includes ${row.adjust > 0 ? "+" : ""}${row.adjust} by hand)` : ""}
      </p>
      <label className="mt-5 block">
        <span className="label">Add or take points</span>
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
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      <label className="mt-3 block">
        <span className="label">Pin to position</span>
        <input
          className="field num"
          inputMode="numeric"
          value={rank}
          onChange={(event) => setRank(Number(event.target.value.replace(/\D/g, "")) || 1)}
        />
      </label>
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy !== null || delta === 0}
          onClick={async () => {
            await run("points", url, "POST", { action: "points", delta, reason: reason || null }, "Points updated.");
            setDelta(0);
            setReason("");
          }}
          className="btn btn-lit btn-sm"
        >
          Apply points
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => run("rank", url, "POST", { action: "rank", rank }, `Pinned to ${rank}.`)}
          className="btn btn-sm"
        >
          Pin position
        </button>
        {row.override ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => run("rank", url, "POST", { action: "rank", rank: null }, "Unpinned.")}
            className="btn btn-sm"
          >
            Unpin
          </button>
        ) : null}
        <button type="button" onClick={onClose} className="btn btn-sm">
          Close
        </button>
      </div>
    </dialog>
  );
}
