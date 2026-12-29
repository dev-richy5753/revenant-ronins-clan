"use client";

import { useState } from "react";
import { messageOf, send } from "@/lib/client";
import { useCut } from "./cut";
import { Icon } from "./icon";
import { useToast } from "./toast";

export function SaluteButton({
  loadoutId,
  salutes,
  saluted,
  signedIn,
}: {
  loadoutId: number;
  salutes: number;
  saluted: boolean;
  signedIn: boolean;
}) {
  const [state, setState] = useState({ salutes, saluted });
  const go = useCut();
  const toast = useToast();

  const toggle = async () => {
    if (!signedIn) return go(`/login?next=/loadouts/${loadoutId}`);
    const before = state;
    setState({
      saluted: !before.saluted,
      salutes: before.salutes + (before.saluted ? -1 : 1),
    });
    try {
      setState(
        await send<{ saluted: boolean; salutes: number }>(
          `/api/loadouts/${loadoutId}/salute`,
          "POST",
        ),
      );
    } catch (error) {
      setState(before);
      toast(messageOf(error));
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={state.saluted}
      aria-label={`Salute this build. ${state.salutes} so far.`}
      className={`num relative z-10 inline-flex h-10 shrink-0 items-center gap-2 border px-3 font-bold transition-all duration-300 ${
        state.saluted
          ? "glow-box border-white bg-white text-black"
          : "border-[#565656] text-white hover:border-white"
      }`}
    >
      <Icon name="salute" size={17} filled={state.saluted} />
      {state.salutes}
    </button>
  );
}
