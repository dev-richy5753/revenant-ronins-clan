"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import type { Loadout } from "@/db/schema";
import {
  MAX_ATTACHMENTS,
  SLOTS,
  WEAPON_CLASSES,
  type Mode,
  type Slot,
  type WeaponClass,
} from "@/lib/codm";
import { useCut } from "./cut";
import { Choice, FieldError, FormError, TextArea, TextField, useSubmit } from "./form";
import { Gun } from "./gun";
import { useToast } from "./toast";

export function LoadoutForm({ loadout, main }: { loadout?: Loadout; main: Mode }) {
  const [name, setName] = useState(loadout?.name ?? "");
  const [weaponClass, setWeaponClass] = useState<WeaponClass>(loadout?.weaponClass ?? "AR");
  const [weapon, setWeapon] = useState(loadout?.weapon ?? "");
  const [mode, setMode] = useState<Mode>(loadout?.mode ?? main);
  const [notes, setNotes] = useState(loadout?.notes ?? "");
  const [parts, setParts] = useState<Partial<Record<Slot, string>>>(() =>
    Object.fromEntries((loadout?.attachments ?? []).map((a) => [a.slot, a.name])),
  );
  const ids = useId();
  const go = useCut();
  const router = useRouter();
  const toast = useToast();

  const filled = SLOTS.filter((s) => parts[s.slot]?.trim()).map((s) => s.slot);
  const full = filled.length >= MAX_ATTACHMENTS;
  const weapons = WEAPON_CLASSES.find((c) => c.value === weaponClass)?.weapons ?? [];

  const { submit, busy, error, fields } = useSubmit<{ id: number }>(
    loadout ? `/api/loadouts/${loadout.id}` : "/api/loadouts",
    loadout ? "PATCH" : "POST",
    (saved) => {
      toast(loadout ? "Loadout updated." : "Loadout posted.");
      router.refresh();
      go(`/loadouts/${saved.id}`);
    },
  );

  return (
    <form
      className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16"
      onSubmit={(event) => {
        event.preventDefault();
        void submit({
          name,
          weapon,
          weaponClass,
          mode,
          notes,
          attachments: filled.map((slot) => ({ slot, name: parts[slot]?.trim() })),
        });
      }}
    >
      <div className="self-start border border-white bg-black shadow-[0_0_40px_rgb(255_255_255/.14)] lg:sticky lg:top-24">
        <Gun weaponClass={weaponClass} lit={filled} className="w-full px-4 pt-8 pb-5" />
        <div className="flex items-end justify-between gap-4 border-t border-seam p-5">
          <div className="min-w-0">
            <p className="truncate font-display text-xl text-white md:text-2xl">{weapon || "Pick a weapon"}</p>
            <p className="truncate text-ash">{name || "Unnamed build"}</p>
          </div>
          <p className="num shrink-0 text-right font-semibold text-white" aria-live="polite">
            {filled.length} of {MAX_ATTACHMENTS} attached
          </p>
        </div>
      </div>

      <div className="space-y-8">
        <TextField
          label="Name the build"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="First through the door"
          maxLength={40}
          error={fields.name}
          required
        />
        <Choice<WeaponClass>
          label="Weapon class"
          value={weaponClass}
          onChange={(next) => {
            setWeaponClass(next);
            setWeapon("");
          }}
          options={WEAPON_CLASSES}
        />
        <div className="grid gap-8 sm:grid-cols-2">
          <TextField
            label="Weapon"
            value={weapon}
            onChange={(event) => setWeapon(event.target.value)}
            list={`${ids}-weapons`}
            placeholder={weapons[0]}
            maxLength={32}
            error={fields.weapon}
            autoComplete="off"
            required
          />
          <datalist id={`${ids}-weapons`}>
            {weapons.map((w) => (
              <option key={w} value={w} />
            ))}
          </datalist>
          <Choice<Mode>
            label="Built for"
            joined
            value={mode}
            onChange={setMode}
            options={[
              { value: "MP", label: "MP" },
              { value: "BR", label: "BR" },
            ]}
          />
        </div>

        <fieldset>
          <legend className="label">Attachments</legend>
          <p className="mb-3 text-sm text-ash">
            Nine slots, five attachments. Fill one and that part of the gun lights up.
          </p>
          <ul className="border-t border-seam">
            {SLOTS.map((s) => {
              const on = filled.includes(s.slot);
              const locked = full && !on;
              return (
                <li
                  key={s.slot}
                  className={`grid gap-x-5 gap-y-2 border-b border-seam py-3 transition-opacity sm:grid-cols-[11.5rem_1fr] sm:items-center ${locked ? "opacity-45" : ""}`}
                >
                  <label htmlFor={`${ids}-${s.slot}`}>
                    <span className={`font-bold ${on ? "glow text-white" : "text-bone"}`}>
                      {s.slot}
                    </span>
                    <span className="ml-2 text-sm text-ash sm:ml-0 sm:block">{s.does}</span>
                  </label>
                  <input
                    id={`${ids}-${s.slot}`}
                    className="field"
                    list={`${ids}-${s.slot}-options`}
                    value={parts[s.slot] ?? ""}
                    onChange={(event) =>
                      setParts((p) => ({ ...p, [s.slot]: event.target.value }))
                    }
                    placeholder={locked ? "Five already attached" : "Empty"}
                    disabled={locked}
                    maxLength={48}
                    autoComplete="off"
                  />
                  <datalist id={`${ids}-${s.slot}-options`}>
                    {s.options.map((o) => (
                      <option key={o} value={o} />
                    ))}
                  </datalist>
                </li>
              );
            })}
          </ul>
          <FieldError>{filled.length ? undefined : fields.attachments}</FieldError>
        </fieldset>

        <TextArea
          label="How to use it"
          hint="Optional. Ranges, maps, what it loses to."
          value={notes}
          maxLength={400}
          onChange={(event) => setNotes(event.target.value)}
          error={fields.notes}
        />
        <FormError>{error}</FormError>
        <button type="submit" disabled={busy} className="btn btn-lit w-full sm:w-auto">
          {busy ? "Saving…" : loadout ? "Save changes" : "Post loadout"}
        </button>
      </div>
    </form>
  );
}
