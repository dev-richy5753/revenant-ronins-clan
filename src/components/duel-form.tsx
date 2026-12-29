"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Duel } from "@/db/schema";
import { DUEL_MAPS, DUEL_RULES, DUEL_STAKES } from "@/lib/codm";
import type { Fighter } from "@/lib/queries";
import { Crest } from "./crest";
import { useCut } from "./cut";
import { Choice, FieldError, FormError, SelectField, TextArea, useSubmit } from "./form";
import { TierTag } from "./tags";
import { useToast } from "./toast";

export type Tale = { rr: number; kd: number; winRate: number; played: number };
type Rated = Fighter & { tale: Tale };

const NONE: Tale = { rr: 0, kd: 0, winRate: 0, played: 0 };

export function DuelForm({
  me,
  opponents,
  preset,
  duel,
}: {
  me: Rated;
  opponents: Rated[];
  preset?: number;
  duel?: Duel;
}) {
  const [opponentId, setOpponentId] = useState<number | null>(duel?.opponentId ?? preset ?? null);
  const [rules, setRules] = useState<string>(duel?.rules ?? DUEL_RULES[0].value);
  const [map, setMap] = useState<string>(duel?.map ?? DUEL_MAPS[0]);
  const [stake, setStake] = useState<number>(duel?.stake ?? 25);
  const [message, setMessage] = useState(duel?.message ?? "");
  const [term, setTerm] = useState("");
  const go = useCut();
  const router = useRouter();
  const toast = useToast();

  const rival = opponents.find((o) => o.id === opponentId) ?? null;
  const shown = opponents.filter((o) =>
    `${o.name} ${o.username}`.toLowerCase().includes(term.trim().toLowerCase()),
  );

  const { submit, busy, error, fields } = useSubmit(
    duel ? `/api/duels/${duel.id}` : "/api/duels",
    duel ? "PATCH" : "POST",
    () => {
      toast(duel ? "Terms updated." : `Challenge sent to ${rival?.name ?? "them"}.`);
      router.refresh();
      go("/duels");
    },
  );

  return (
    <form
      className="space-y-12"
      onSubmit={(event) => {
        event.preventDefault();
        const terms = { rules, map, stake, message };
        void submit(duel ? terms : { ...terms, opponentId: opponentId ?? undefined });
      }}
    >
      <TaleOfTheTape me={me} rival={rival} />

      {duel ? null : (
        <fieldset>
          <legend className="label">Who are you calling out?</legend>
          {opponents.length > 8 ? (
            <input
              className="field mb-3 max-w-sm"
              placeholder="Filter by name"
              aria-label="Filter fighters by name"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
            />
          ) : null}
          <div className="grid max-h-[24rem] gap-2 overflow-y-auto p-1 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((o) => (
              <label key={o.id} className="choice !justify-items-stretch text-left">
                <input
                  type="radio"
                  name="opponent"
                  className="sr-only"
                  checked={o.id === opponentId}
                  onChange={() => setOpponentId(o.id)}
                />
                <span className="flex items-center gap-3 py-1">
                  <Crest crest={o.crest} size={36} />
                  <span className="min-w-0 truncate">{o.name}</span>
                  <TierTag tier={o.tier} />
                  <span className="num ml-auto text-sm font-normal">{o.tale.rr} RR</span>
                </span>
              </label>
            ))}
            {shown.length === 0 ? <p className="py-4 text-ash">Nobody by that name.</p> : null}
          </div>
          <FieldError>{fields.opponentId}</FieldError>
        </fieldset>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <Choice
          label="Rules"
          value={rules}
          onChange={setRules}
          options={DUEL_RULES.map((r) => ({ value: r.value as string, label: r.value }))}
          error={fields.rules}
        />
        <div className="space-y-8">
          <SelectField
            label="Map"
            value={map}
            onChange={(event) => setMap(event.target.value)}
            error={fields.map}
          >
            {DUEL_MAPS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </SelectField>
          <Choice<number>
            label="Stake"
            joined
            value={stake}
            onChange={setStake}
            options={DUEL_STAKES.map((s) => ({ value: s, label: `${s} RR` }))}
            error={fields.stake}
          />
        </div>
      </div>
      <p className="-mt-6 max-w-[56ch] text-ash">
        {DUEL_RULES.find((r) => r.value === rules)?.note} The loser hands the winner {stake} RR.
      </p>
      <TextArea
        label="Say something"
        hint="Optional. They'll see it with the challenge."
        value={message}
        maxLength={160}
        onChange={(event) => setMessage(event.target.value)}
        error={fields.message}
      />
      <FormError>{error}</FormError>
      <button type="submit" disabled={busy || (!duel && !rival)} className="btn btn-lit">
        {busy ? "Sending…" : duel ? "Save terms" : rival ? `Challenge ${rival.name}` : "Pick an opponent"}
      </button>
    </form>
  );
}

/** Both records side by side, divided by the cut. The better number is lit. */
function TaleOfTheTape({ me, rival }: { me: Rated; rival: Rated | null }) {
  const them = rival?.tale ?? NONE;
  const lines = [
    { label: "RR", mine: me.tale.rr, theirs: them.rr, show: (n: number) => String(n) },
    { label: "K/D", mine: me.tale.kd, theirs: them.kd, show: (n: number) => n.toFixed(2) },
    {
      label: "Wins",
      mine: me.tale.winRate,
      theirs: them.winRate,
      show: (n: number) => `${Math.round(n * 100)}%`,
    },
  ];
  return (
    <div className="divide border border-white shadow-[0_0_50px_rgb(255_255_255/.14)]">
      <div className="divide-light" />
      <div className="relative grid grid-cols-2">
        <Corner fighter={me} className="max-md:bg-white" ink />
        {rival ? (
          <Corner fighter={rival} right />
        ) : (
          <div className="grid place-items-center p-6 text-center text-ash">
            <span className="grid size-20 place-items-center rounded-full border border-dashed border-current font-display text-3xl md:size-28">
              ?
            </span>
          </div>
        )}
      </div>
      <div className="divide-line pointer-events-none" />
      <dl className="num relative grid grid-cols-3 border-t border-white bg-black text-center">
        {lines.map((l) => (
          <div key={l.label} className="border-r border-seam py-4 last:border-r-0">
            <dt className="text-sm text-ash">{l.label}</dt>
            <dd className="mt-1 flex items-baseline justify-center gap-1.5 font-display text-sm md:gap-4 md:text-2xl">
              <span className={l.mine >= l.theirs || !rival ? "glow text-white" : "text-[#8a8a8a]"}>
                {l.show(l.mine)}
              </span>
              <span className="text-xs text-[#8a8a8a] md:text-sm">/</span>
              <span className={rival && l.theirs >= l.mine ? "glow text-white" : "text-[#8a8a8a]"}>
                {rival ? l.show(l.theirs) : "–"}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Corner({
  fighter,
  ink,
  right,
  className,
}: {
  fighter: Rated;
  ink?: boolean;
  right?: boolean;
  className?: string;
}) {
  return (
    <div
      key={fighter.id}
      className={`flex flex-col gap-4 p-5 md:flex-row md:items-center md:gap-7 md:p-9 ${
        ink ? "text-black [--crest-bg:#fff]" : "text-white"
      } ${right ? "items-end text-right md:flex-row-reverse" : ""} ${className ?? ""}`}
      style={{ animation: "strike .5s" }}
    >
      <Crest crest={fighter.crest} size={112} className="max-md:size-20" />
      <div className="max-w-full min-w-0">
        <p className="truncate font-display text-xl leading-tight md:text-4xl">{fighter.name}</p>
        <p className="mt-1 text-sm">
          {fighter.main} main{fighter.playRole ? `, ${fighter.playRole.toLowerCase()}` : ""}
        </p>
      </div>
    </div>
  );
}
