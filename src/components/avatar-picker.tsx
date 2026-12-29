"use client";

import { useRef, useState } from "react";
import { toDataUrl } from "@/lib/picture";
import { Crest } from "./crest";
import type { CrestSpec } from "@/lib/crest";
import { useToast } from "./toast";

/**
 * A member's own picture. It's shrunk in the browser to a small square and
 * stored with the account, so there's no upload service to depend on.
 */
export function AvatarPicker({
  value,
  crest,
  name,
  onChange,
}: {
  value: string | null;
  crest: CrestSpec;
  name: string;
  onChange: (dataUrl: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  return (
    <div className="flex flex-wrap items-center gap-5">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={value}
          alt=""
          className="size-24 border border-white object-cover shadow-[0_0_30px_rgb(255_255_255/.25)]"
        />
      ) : (
        <span className="grid size-24 place-items-center border border-seam">
          <Crest crest={crest} size={64} className="text-white" />
        </span>
      )}
      <div>
        <p className="font-semibold text-white">Profile picture</p>
        <p className="mt-1 max-w-[38ch] text-sm text-ash">
          Optional. A square PNG, JPEG or WebP. Without one your crest is used.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setBusy(true);
              try {
                onChange(await toDataUrl(file, 320, 0.75));
                toast("Picture ready. Save your profile to keep it.");
              } catch (error) {
                toast(error instanceof Error ? error.message : "That picture didn't work.");
              } finally {
                setBusy(false);
              }
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="btn btn-sm"
          >
            {busy ? "Shrinking…" : value ? "Replace picture" : "Upload picture"}
          </button>
          {value ? (
            <button type="button" onClick={() => onChange(null)} className="btn btn-sm">
              Remove
            </button>
          ) : null}
        </div>
        <p className="sr-only" aria-live="polite">
          {name}
        </p>
      </div>
    </div>
  );
}
