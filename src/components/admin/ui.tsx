"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { clearSessionToken, messageOf, RequestError, send } from "@/lib/client";
import { STATUS_NAME, type MemberStatus } from "@/lib/codm";
import { useToast } from "../toast";

/** One place for "call the admin API, tell the administrator what happened". */
export function useAdminRun() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const run = useCallback(
    async <T,>(
      key: string,
      url: string,
      method: "GET" | "POST" | "PATCH" | "DELETE",
      body?: unknown,
      done?: string | ((result: T) => string),
    ): Promise<T | null> => {
      setBusy(key);
      try {
        const result = await send<T>(url, method, body);
        toast(typeof done === "function" ? done(result) : (done ?? "Done."));
        router.refresh();
        return result;
      } catch (error) {
        toast(messageOf(error));
        if (error instanceof RequestError && error.status === 401) {
          clearSessionToken("admin");
          router.replace("/admin");
        }
        return null;
      } finally {
        setBusy(null);
      }
    },
    [router, toast],
  );

  return { run, busy };
}

export function StatCard({
  label,
  value,
  note,
  lit,
}: {
  label: string;
  value: number | string;
  note?: string;
  lit?: boolean;
}) {
  return (
    <div
      className={`border p-4 transition-colors md:p-5 ${
        lit ? "glow-box border-white bg-white text-black" : "border-seam bg-black text-white"
      }`}
    >
      <p className={`num font-display text-[clamp(1.9rem,4.4vw,2.8rem)] leading-none`}>{value}</p>
      <p className={`mt-2 text-sm font-semibold ${lit ? "" : "text-bone"}`}>{label}</p>
      {note ? <p className={`text-xs ${lit ? "font-medium" : "text-ash"}`}>{note}</p> : null}
    </div>
  );
}

export function Panel({
  title,
  note,
  action,
  children,
  id,
}: {
  title: string;
  note?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="scroll-mt-24 border border-seam bg-black">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-seam px-4 py-3.5 md:px-6">
        <div className="min-w-0">
          <h2 className="font-display text-lg leading-tight text-white md:text-xl">{title}</h2>
          {note ? <p className="text-sm text-ash">{note}</p> : null}
        </div>
        {action}
      </header>
      <div className="p-4 md:p-6">{children}</div>
    </section>
  );
}

export function StatusPill({ status, member }: { status: MemberStatus; member: boolean }) {
  const label = !member && status !== "BANNED" ? "Kicked" : STATUS_NAME[status];
  const lit = status === "ACTIVE" && member;
  return (
    <span
      className={`inline-flex h-[1.5rem] shrink-0 items-center px-2 text-xs leading-none font-extrabold whitespace-nowrap ${
        lit ? "bg-white text-black" : status === "BANNED" ? "border border-current" : "border border-dashed border-current"
      } ${status === "ACTIVE" && !member ? "text-ash" : ""}`}
    >
      {label}
    </span>
  );
}

/**
 * Asks before anything that can't be undone, optionally with a reason that
 * lands in the activity log next to the action.
 */
export function ConfirmAction({
  label,
  title,
  body,
  confirmLabel,
  askReason,
  lit,
  small = true,
  disabled,
  onConfirm,
  busy,
}: {
  label: ReactNode;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  askReason?: boolean;
  lit?: boolean;
  small?: boolean;
  disabled?: boolean;
  busy?: boolean;
  onConfirm: (reason: string | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => dialog.current?.showModal()}
        className={`btn ${small ? "btn-sm" : ""} ${lit ? "btn-lit" : ""}`}
      >
        {label}
      </button>
      <dialog ref={dialog} aria-label={title} className="sheet text-left">
        <h2 className="font-display text-2xl leading-tight text-white">{title}</h2>
        <div className="mt-3">{body}</div>
        {askReason ? (
          <label className="mt-5 block">
            <span className="label">Reason (optional, goes in the log)</span>
            <input
              className="field"
              value={reason}
              maxLength={160}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why?"
            />
          </label>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              dialog.current?.close();
              onConfirm(askReason ? reason.trim() || null : null);
              setReason("");
            }}
            className={`btn ${lit ? "" : "btn-lit"}`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
          <button type="button" onClick={() => dialog.current?.close()} className="btn">
            Cancel
          </button>
        </div>
      </dialog>
    </>
  );
}

/** Row of small buttons that all do the same kind of thing. */
export function ButtonRow({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}
