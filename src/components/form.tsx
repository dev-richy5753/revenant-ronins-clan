"use client";

import { useRouter } from "next/navigation";
import {
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { messageOf, RequestError, send } from "@/lib/client";
import { sliceAway, useCut } from "./cut";
import { Icon } from "./icon";
import { useToast } from "./toast";

/** Sends a form and keeps track of what the server said about it. */
export function useSubmit<T>(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  onDone: (result: T) => void | Promise<void>,
) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const submit = async (body?: unknown) => {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await onDone(await send<T>(url, method, body));
    } catch (e) {
      setError(messageOf(e));
      if (e instanceof RequestError) setFields(e.fields);
      // Take the visitor to the first problem once it has rendered.
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
    } finally {
      setBusy(false);
    }
  };
  return { submit, busy, error, fields };
}

export function FieldError({ id, children }: { id?: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-2 inline-block bg-white px-2 py-1 text-sm font-bold text-black">
      {children}
    </p>
  );
}

export function FormError({ children }: { children: string | null }) {
  return (
    <div role="alert">
      {children ? (
        <p className="border border-white bg-white px-4 py-3 font-bold text-black">{children}</p>
      ) : null}
    </div>
  );
}

type Shared = { label: string; hint?: ReactNode; error?: string };

function Wrap({
  id,
  label,
  hint,
  error,
  children,
}: Shared & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ash">
          {hint}
        </p>
      ) : null}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

const describe = (id: string, hint?: ReactNode, error?: string) =>
  [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;

export function TextField({
  label,
  hint,
  error,
  ...props
}: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        className="field"
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, hint, error)}
        {...props}
      />
    </Wrap>
  );
}

export function TextArea({
  label,
  hint,
  error,
  ...props
}: Shared & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error}>
      <textarea
        id={id}
        className="field"
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, hint, error)}
        {...props}
      />
    </Wrap>
  );
}

export function SelectField({
  label,
  hint,
  error,
  children,
  ...props
}: Shared & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        className="field"
        aria-invalid={error ? true : undefined}
        aria-describedby={describe(id, hint, error)}
        {...props}
      >
        {children}
      </select>
    </Wrap>
  );
}

/** A radio group. `joined` packs the options into one bar. */
export function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
  joined,
  error,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
  joined?: boolean;
  error?: string;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className={joined ? "flex -space-x-px" : "flex flex-wrap gap-2"}>
        {options.map((option) => (
          <label
            key={option.value}
            className={`choice ${joined ? "flex-1 has-checked:relative has-checked:z-10" : ""}`}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldError>{error}</FieldError>
    </fieldset>
  );
}

/** A big number with thumb-sized buttons. Easier than a keyboard after a match. */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max,
  error,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  error?: string;
}) {
  const id = useId();
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="border border-[#565656] bg-coal transition-shadow focus-within:border-white focus-within:shadow-[0_0_22px_rgb(255_255_255/.26)]">
        <input
          id={id}
          inputMode="numeric"
          value={value}
          aria-invalid={error ? true : undefined}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 3);
            onChange(digits === "" ? min : Math.min(max, Number(digits)));
          }}
          className="num w-full bg-transparent py-2.5 text-center font-display text-4xl leading-none text-white outline-none"
        />
        <div className="grid grid-cols-2 border-t border-seam">
          <button
            type="button"
            onClick={() => onChange(clamp(value - 1))}
            disabled={value <= min}
            aria-label={`Less: ${label}`}
            className="grid h-11 place-items-center border-r border-seam text-ash transition-colors hover:bg-white hover:text-black disabled:pointer-events-none disabled:opacity-30"
          >
            <Icon name="minus" size={18} />
          </button>
          <button
            type="button"
            onClick={() => onChange(clamp(value + 1))}
            disabled={value >= max}
            aria-label={`More: ${label}`}
            className="grid h-11 place-items-center text-white transition-colors hover:bg-white hover:text-black disabled:pointer-events-none disabled:opacity-30"
          >
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 border border-[#565656] px-4 py-3 transition-colors hover:border-white has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-white">
      <span>
        <span className="block font-semibold text-white">{label}</span>
        {hint ? <span className="text-sm text-ash">{hint}</span> : null}
      </span>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span
        aria-hidden="true"
        className="relative h-7 w-13 shrink-0 border border-[#8a8a8a] transition-all duration-300 after:absolute after:inset-y-[3px] after:left-[3px] after:w-5 after:bg-[#8a8a8a] after:transition-all after:duration-300 after:ease-strike peer-checked:border-white peer-checked:shadow-[0_0_16px_rgb(255_255_255/.5)] peer-checked:after:left-[calc(100%-1.45rem)] peer-checked:after:bg-white"
      />
    </label>
  );
}

/**
 * Asks once, deletes, then slices the item out of the page. `target` is the id
 * of the element to cut. `next` leaves the page when there's nothing to go back to.
 */
export function DeleteButton({
  url,
  noun,
  consequence,
  target,
  next,
  verb = "Delete",
  small = true,
  compact,
}: {
  url: string;
  noun: string;
  consequence: string;
  target?: string;
  next?: string;
  verb?: string;
  small?: boolean;
  /** Icon only on phones. */
  compact?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const go = useCut();
  const toast = useToast();
  const title = useId();

  const confirm = async () => {
    setBusy(true);
    try {
      await send(url, "DELETE");
      dialog.current?.close();
      if (target) await sliceAway(document.getElementById(target));
      toast(`${noun[0].toUpperCase()}${noun.slice(1)} ${verb === "Withdraw" ? "withdrawn" : verb === "Remove" ? "removed" : "deleted"}.`);
      if (next) go(next);
      else router.refresh();
    } catch (error) {
      dialog.current?.close();
      toast(messageOf(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className={`btn ${small ? "btn-sm" : ""}`}
      >
        <Icon name="trash" size={16} />
        <span className={compact ? "max-md:sr-only" : ""}>{verb}</span>
      </button>
      <dialog ref={dialog} aria-labelledby={title} className="sheet text-left">
        <h2 id={title} className="font-display text-2xl leading-tight text-white">
          {verb} this {noun}?
        </h2>
        <p className="mt-3">{consequence}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={confirm} disabled={busy} className="btn btn-lit">
            {busy ? "Cutting…" : `${verb} ${noun}`}
          </button>
          <button type="button" onClick={() => dialog.current?.close()} className="btn">
            Keep it
          </button>
        </div>
      </dialog>
    </>
  );
}
