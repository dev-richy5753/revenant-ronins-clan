"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { clearSessionToken, messageOf, send } from "@/lib/client";
import { useCut } from "./cut";
import { Icon } from "./icon";
import { useToast } from "./toast";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const go = useCut();
  const router = useRouter();
  const toast = useToast();
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await send("/api/auth/logout", "POST");
          clearSessionToken("user");
          toast("Signed out.");
          go("/");
          router.refresh();
        } catch (error) {
          toast(messageOf(error));
          setBusy(false);
        }
      }}
      className="btn btn-sm"
    >
      <Icon name="out" size={16} />
      Sign out
    </button>
  );
}
