"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import type { Match } from "@/db/schema";
import {
  gameModesFor,
  mapsFor,
  MATCH_KINDS,
  SND,
  type MatchKind,
  type Mode,
} from "@/lib/codm";
import { signed } from "@/lib/format";
import { scoreMatch } from "@/lib/scoring";
import { useCut } from "./cut";
import {
  Choice,
  FormError,
  SelectField,
  Stepper,
  TextArea,
  TextField,
  Toggle,
  useSubmit,
} from "./form";
import { useToast } from "./toast";

const subscribe = () => () => undefined;

/** Turns a moment into what <input type="datetime-local"> expects. */
export function toLocalInput(date: Date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return shifted.toISOString().slice(0, 16);
}

/**
 * The visitor's time zone is only known in the browser, so the field stays
 * empty on the server and fills itself in afterwards.
 */
export function useLocalMoment(initial: () => Date) {
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [typed, setTyped] = useState<string | null>(null);
  const [start] = useState(initial);
  const value = typed ?? (inBrowser ? toLocalInput(start) : "");
  const iso = () => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
  };
  return { value, setTyped, iso };
}

export function MatchForm({ match, main }: { match?: Match; main: Mode }) {
  const [mode, setMode] = useState<Mode>(match?.mode ?? main);
  const [gameMode, setGameMode] = useState(match?.gameMode ?? gameModesFor(main)[0]);
  const [map, setMap] = useState(match?.map ?? mapsFor(main)[0]);
  const [kind, setKind] = useState<MatchKind>(match?.kind ?? "RANKED");
  const [won, setWon] = useState(match?.won ?? true);
  const [placement, setPlacement] = useState(match?.placement ?? 1);
  const [kills, setKills] = useState(match?.kills ?? 0);
  const [deaths, setDeaths] = useState(match?.deaths ?? 0);
  const [assists, setAssists] = useState(match?.assists ?? 0);
  const [mvp, setMvp] = useState(match?.mvp ?? false);
  const [notes, setNotes] = useState(match?.notes ?? "");
  const played = useLocalMoment(() => (match ? new Date(match.playedAt) : new Date()));
  const go = useCut();
  const router = useRouter();
  const toast = useToast();

  const br = mode === "BR";
  const { total, parts, weight } = scoreMatch({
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

  const { submit, busy, error, fields } = useSubmit<{ points: number }>(
    match ? `/api/matches/${match.id}` : "/api/matches",
    match ? "PATCH" : "POST",
    (saved) => {
      toast(match ? `Match updated. ${signed(saved.points)} RR.` : `Match logged. ${signed(saved.points)} RR.`);
      router.refresh();
      go(match ? "/matches?who=me" : "/leaderboard");
    },
  );

  const switchMode = (next: Mode) => {
    setMode(next);
    setGameMode(gameModesFor(next)[next === "BR" ? 2 : 0]);
    setMap(mapsFor(next)[0]);
  };

  return (
    <form
      className="grid gap-10 lg:grid-cols-[1fr_21rem] lg:gap-16"
      onSubmit={(event) => {
        event.preventDefault();
        void submit({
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
          notes,
          playedAt: played.iso(),
        });
      }}
    >
      <div className="space-y-8">
        <Choice<Mode>
          label="Mode"
          joined
          value={mode}
          onChange={switchMode}
          options={[
            { value: "MP", label: "Multiplayer" },
            { value: "BR", label: "Battle Royale" },
          ]}
        />
        <Choice
          label={br ? "Squad size" : "Game mode"}
          value={gameMode}
          onChange={setGameMode}
          options={gameModesFor(mode).map((m) => ({ value: m, label: m }))}
          error={fields.gameMode}
        />
        <div className="grid gap-8 sm:grid-cols-2">
          <SelectField
            label="Map"
            value={map}
            onChange={(event) => setMap(event.target.value)}
            error={fields.map}
          >
            {mapsFor(mode).map((m) => (
              <option key={m}>{m}</option>
            ))}
          </SelectField>
          <TextField
            label="Played"
            type="datetime-local"
            value={played.value}
            onChange={(event) => played.setTyped(event.target.value)}
            error={fields.playedAt}
            required
          />
        </div>
        <Choice<MatchKind>
          label="What kind of match?"
          value={kind}
          onChange={setKind}
          options={MATCH_KINDS}
        />
        {br ? null : (
          <Choice<"win" | "loss">
            label="Result"
            joined
            value={won ? "win" : "loss"}
            onChange={(v) => setWon(v === "win")}
            options={[
              { value: "win", label: "Won" },
              { value: "loss", label: "Lost" },
            ]}
          />
        )}
        <div className={`grid gap-3 sm:gap-5 ${br ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
          {br ? (
            <Stepper
              label="Placed"
              min={1}
              max={100}
              value={placement}
              onChange={setPlacement}
              error={fields.placement}
            />
          ) : null}
          <Stepper label="Kills" max={200} value={kills} onChange={setKills} error={fields.kills} />
          <Stepper
            label="Deaths"
            max={200}
            value={deaths}
            onChange={setDeaths}
            error={fields.deaths}
          />
          <Stepper
            label="Assists"
            max={200}
            value={assists}
            onChange={setAssists}
            error={fields.assists}
          />
        </div>
        <Toggle label="MVP" hint="Top of the scoreboard" checked={mvp} onChange={setMvp} />
        <TextArea
          label="Notes"
          hint="Optional. What won it, or what lost it."
          value={notes}
          maxLength={280}
          onChange={(event) => setNotes(event.target.value)}
          error={fields.notes}
        />
      </div>

      <aside className="self-start border border-white bg-black p-6 shadow-[0_0_40px_rgb(255_255_255/.14)] lg:sticky lg:top-24">
        <h2 className="font-semibold text-white">This match is worth</h2>
        <p className="mt-2 flex items-baseline gap-2" aria-live="polite">
          <span
            key={total}
            className="num glow font-display text-6xl leading-none text-white"
            style={{ animation: "strike .45s" }}
          >
            {signed(total)}
          </span>
          <span className="font-bold text-white">RR</span>
        </p>
        <dl className="num mt-6 space-y-2 border-t border-seam pt-4">
          {parts.map((p) => (
            <div key={p.label} className="flex justify-between">
              <dt>{p.label}</dt>
              <dd className="font-semibold text-white">{signed(p.value)}</dd>
            </div>
          ))}
          {weight !== 1 ? (
            <div className="flex justify-between">
              <dt>{kind === "SCRIM" ? "Scrim" : "Tournament"} bonus</dt>
              <dd className="font-semibold text-white">{total > 0 ? `×${weight}` : "wins only"}</dd>
            </div>
          ) : null}
        </dl>
        {gameMode === SND && !br ? (
          <p className="mt-4 text-sm text-ash">
            Kills and deaths count double in Search. Nobody respawns.
          </p>
        ) : null}
        <div className="mt-6 space-y-3">
          <FormError>{error}</FormError>
          <button type="submit" disabled={busy} className="btn btn-lit w-full">
            {busy ? "Saving…" : match ? "Save changes" : "Log match"}
          </button>
        </div>
      </aside>
    </form>
  );
}
