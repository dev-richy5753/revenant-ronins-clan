import { TIER_NAME, type Tier } from "@/lib/codm";
import type { FormMark } from "@/lib/queries";

/** T1 is lit, T2 is outlined, trial is dashed. */
export function TierTag({ tier, className }: { tier: Tier; className?: string }) {
  const look =
    tier === "T1"
      ? "bg-current [&>span]:text-[var(--crest-bg,#000)]"
      : tier === "T2"
        ? "border border-current"
        : "border border-dashed border-current opacity-80";
  return (
    <span
      className={`inline-flex h-[1.45em] shrink-0 items-center px-[0.45em] text-xs leading-none font-extrabold ${look} ${className ?? ""}`}
    >
      <span>{TIER_NAME[tier]}</span>
    </span>
  );
}

const MARK_WORDS: Record<FormMark, string> = { W: "win", T: "top ten", L: "loss" };

/** Recent results, newest first: full for a win, half for a top ten, hollow for a loss. */
export function FormMarks({ marks }: { marks: FormMark[] }) {
  return (
    <span className="inline-flex gap-[5px]" role="img" aria-label={`Last ${marks.length}: ${marks.map((m) => MARK_WORDS[m]).join(", ")}`}>
      {marks.map((mark, i) => (
        <span
          key={i}
          title={MARK_WORDS[mark]}
          className="block h-4 w-[9px] -skew-x-12 border border-current"
          style={{
            background:
              mark === "W"
                ? "currentColor"
                : mark === "T"
                  ? "linear-gradient(to top, currentColor 50%, transparent 50%)"
                  : undefined,
            opacity: mark === "L" ? 0.5 : 1,
          }}
        />
      ))}
    </span>
  );
}

/** Shown while made-up fighters are still on the board. */
export function SampleNote({ leader }: { leader: boolean }) {
  return (
    <p className="mt-8 text-sm text-ash">
      Some of these fighters are sample data, here so the pages aren&apos;t empty.{" "}
      {leader ? (
        <a href="/command#samples" className="link">
          Clear them in Command
        </a>
      ) : (
        "The clan leader can clear them in Command."
      )}
    </p>
  );
}
