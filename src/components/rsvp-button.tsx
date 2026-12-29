"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { messageOf, send } from "@/lib/client";
import { useCut } from "./cut";
import { Icon } from "./icon";
import { useToast } from "./toast";

export function RsvpButton({
  scrimId,
  going,
  full,
  signedIn,
  small,
}: {
  scrimId: number;
  going: boolean;
  full: boolean;
  signedIn: boolean;
  small?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const go = useCut();
  const toast = useToast();

  const toggle = async () => {
    if (!signedIn) return go(`/login?next=/scrims/${scrimId}`);
    setBusy(true);
    try {
      const result = await send<{ going: boolean }>(`/api/scrims/${scrimId}/rsvp`, "POST");
      toast(result.going ? "You're in. Don't be late." : "You gave up your spot.");
      router.refresh();
    } catch (error) {
      toast(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  const shut = full && !going;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || shut}
      aria-pressed={going}
      className={`btn ${going ? "btn-lit" : ""} ${small ? "btn-sm" : ""}`}
    >
      {going ? <Icon name="check" size={18} /> : null}
      {going ? "You're in" : shut ? "Full" : "Take a spot"}
    </button>
  );
}
