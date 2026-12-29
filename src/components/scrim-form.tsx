"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Scrim } from "@/db/schema";
import { SCRIM_KINDS, type Mode, type ScrimKind } from "@/lib/codm";
import { useCut } from "./cut";
import { Choice, FormError, Stepper, TextArea, TextField, Toggle, useSubmit } from "./form";
import { useLocalMoment } from "./match-form";
import { useToast } from "./toast";

/** Tomorrow at eight in the evening, wherever the visitor is. */
const tomorrowNight = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(20, 0, 0, 0);
  return date;
};

export function ScrimForm({ scrim, main }: { scrim?: Scrim; main: Mode }) {
  const [title, setTitle] = useState(scrim?.title ?? "");
  const [kind, setKind] = useState<ScrimKind>(scrim?.kind ?? "SCRIM");
  const [mode, setMode] = useState<Mode>(scrim?.mode ?? main);
  const [opponent, setOpponent] = useState(scrim?.opponent ?? "");
  const [format, setFormat] = useState(scrim?.format ?? "");
  const [slots, setSlots] = useState(scrim?.slots ?? (main === "BR" ? 4 : 5));
  const [notes, setNotes] = useState(scrim?.notes ?? "");
  const [scored, setScored] = useState(scrim?.ourScore != null);
  const [ourScore, setOurScore] = useState(scrim?.ourScore ?? 0);
  const [theirScore, setTheirScore] = useState(scrim?.theirScore ?? 0);
  const starts = useLocalMoment(() => (scrim ? new Date(scrim.startsAt) : tomorrowNight()));
  const go = useCut();
  const router = useRouter();
  const toast = useToast();

  const { submit, busy, error, fields } = useSubmit<{ id: number }>(
    scrim ? `/api/scrims/${scrim.id}` : "/api/scrims",
    scrim ? "PATCH" : "POST",
    (saved) => {
      toast(scrim ? "Scrim updated." : "Scrim called. You're in it.");
      router.refresh();
      go(`/scrims/${saved.id}`);
    },
  );

  return (
    <form
      className="max-w-[46rem] space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        void submit({
          title,
          kind,
          mode,
          opponent,
          format,
          slots,
          startsAt: starts.iso(),
          notes,
          ourScore: scored ? ourScore : null,
          theirScore: scored ? theirScore : null,
        });
      }}
    >
      <TextField
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Hardpoint and Search block"
        maxLength={60}
        error={fields.title}
        required
      />
      <Choice<ScrimKind> label="Type" value={kind} onChange={setKind} options={SCRIM_KINDS} />
      <Choice<Mode>
        label="Mode"
        joined
        value={mode}
        onChange={(next) => {
          setMode(next);
          if (!scrim) setSlots(next === "BR" ? 4 : 5);
        }}
        options={[
          { value: "MP", label: "Multiplayer" },
          { value: "BR", label: "Battle Royale" },
        ]}
      />
      <div className="grid gap-8 sm:grid-cols-2">
        <TextField
          label="Opponent"
          hint="Leave empty for practice."
          value={opponent}
          onChange={(event) => setOpponent(event.target.value)}
          maxLength={40}
          error={fields.opponent}
        />
        <TextField
          label="Format"
          value={format}
          onChange={(event) => setFormat(event.target.value)}
          placeholder="Best of 5, 2026 map pool"
          maxLength={80}
          error={fields.format}
        />
        <TextField
          label="Starts"
          hint="In your time zone. Everyone sees it in theirs."
          type="datetime-local"
          value={starts.value}
          onChange={(event) => starts.setTyped(event.target.value)}
          error={fields.startsAt}
          required
        />
        <Stepper
          label="Spots"
          min={1}
          max={50}
          value={slots}
          onChange={setSlots}
          error={fields.slots}
        />
      </div>
      <TextArea
        label="Notes"
        hint="Optional. Lobby time, maps to study, who starts."
        value={notes}
        maxLength={500}
        onChange={(event) => setNotes(event.target.value)}
        error={fields.notes}
      />
      {scrim ? (
        <div className="space-y-5">
          <Toggle
            label="It's been played"
            hint="Record the score. It counts towards the clan's record."
            checked={scored}
            onChange={setScored}
          />
          {scored ? (
            <div className="grid grid-cols-2 gap-5">
              <Stepper
                label="Us"
                max={99}
                value={ourScore}
                onChange={setOurScore}
                error={fields.ourScore}
              />
              <Stepper
                label={opponent || "Them"}
                max={99}
                value={theirScore}
                onChange={setTheirScore}
                error={fields.theirScore}
              />
            </div>
          ) : null}
        </div>
      ) : null}
      <FormError>{error}</FormError>
      <button type="submit" disabled={busy} className="btn btn-lit w-full sm:w-auto">
        {busy ? "Saving…" : scrim ? "Save changes" : "Call the scrim"}
      </button>
    </form>
  );
}
