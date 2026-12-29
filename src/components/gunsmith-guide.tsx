"use client";

import { useState } from "react";
import { SLOTS, type Slot } from "@/lib/codm";
import { Gun } from "./gun";

/** Hover, focus or tap a slot to see where it sits on the gun. */
export function GunsmithGuide() {
  const [slot, setSlot] = useState<Slot>("Muzzle");
  const current = SLOTS.find((s) => s.slot === slot);
  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-center">
      <div className="border border-white shadow-[0_0_44px_rgb(255_255_255/.14)]">
        <Gun weaponClass="AR" lit={[slot]} className="w-full px-4 py-8 md:px-8 md:py-12" />
        <p className="border-t border-seam p-5" aria-live="polite">
          <span className="font-bold text-white">{slot}.</span> {current?.does}.
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-2 lg:grid-cols-1">
        {SLOTS.map((s) => (
          <li key={s.slot}>
            <button
              type="button"
              aria-current={s.slot === slot}
              onClick={() => setSlot(s.slot)}
              onMouseEnter={() => setSlot(s.slot)}
              onFocus={() => setSlot(s.slot)}
              className="choice w-full !min-h-11 lg:!justify-items-start"
            >
              {s.slot}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
