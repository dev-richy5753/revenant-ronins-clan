"use client";

import { useId } from "react";
import {
  clampCount,
  MOTIF_KEYS,
  MOTIFS,
  RING_KEYS,
  RINGS,
  type CrestSpec,
} from "@/lib/crest";
import { Crest } from "./crest";

const random = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function CrestBuilder({
  value,
  onChange,
}: {
  value: CrestSpec;
  onChange: (crest: CrestSpec) => void;
}) {
  const id = useId();
  const { min, max, label } = MOTIFS[value.motif];

  const shuffle = () => {
    const motif = random(MOTIF_KEYS);
    const range = MOTIFS[motif];
    onChange({
      motif,
      ring: random(RING_KEYS),
      count: range.min + Math.floor(Math.random() * (range.max - range.min + 1)),
    });
  };

  return (
    <div className="grid gap-8 md:grid-cols-[15rem_1fr]">
      <div className="flex items-center gap-6 md:flex-col md:items-stretch">
        <div className="grid aspect-square w-40 shrink-0 place-items-center border border-white shadow-[0_0_44px_rgb(255_255_255/.16)] md:w-full">
          <span
            key={`${value.motif}-${value.ring}-${value.count}`}
            className="text-white"
            style={{ animation: "strike .4s" }}
          >
            <Crest
              crest={value}
              size={160}
              className="drop-shadow-[0_0_14px_rgb(255_255_255/.5)] max-md:size-28"
            />
          </span>
        </div>
        <button type="button" onClick={shuffle} className="btn btn-sm">
          Shuffle
        </button>
      </div>

      <div className="space-y-6">
        <fieldset>
          <legend className="label">Motif</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {MOTIF_KEYS.map((motif) => (
              <label key={motif} className="choice !min-h-16 !px-1" title={MOTIFS[motif].label}>
                <input
                  type="radio"
                  name={`${id}-motif`}
                  className="sr-only"
                  checked={motif === value.motif}
                  onChange={() =>
                    onChange({ ...value, motif, count: clampCount(motif, value.count) })
                  }
                />
                <Crest
                  crest={{ motif, ring: "none", count: clampCount(motif, value.count) }}
                  size={40}
                />
                <span className="sr-only">{MOTIFS[motif].label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">Ring</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {RING_KEYS.map((ring) => (
              <label key={ring} className="choice !min-h-16 !px-1" title={RINGS[ring]}>
                <input
                  type="radio"
                  name={`${id}-ring`}
                  className="sr-only"
                  checked={ring === value.ring}
                  onChange={() => onChange({ ...value, ring })}
                />
                <Crest crest={{ ...value, ring }} size={40} />
                <span className="sr-only">{RINGS[ring]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={id} className="label">
            {label}: <span className="num">{value.count}</span>
          </label>
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            value={value.count}
            onChange={(event) => onChange({ ...value, count: Number(event.target.value) })}
            className="h-8 w-full max-w-sm cursor-pointer accent-white"
          />
        </div>
      </div>
    </div>
  );
}
