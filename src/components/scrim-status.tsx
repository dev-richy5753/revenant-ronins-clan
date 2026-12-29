import { SCRIM_STATUS_NAME } from "@/lib/codm";
import type { ScrimEntry } from "@/lib/queries";

/** The status tag on the public scrims pages. */
export function ScrimStatus({ scrim }: { scrim: Pick<ScrimEntry, "status"> }) {
  if (scrim.status === "SCHEDULED") return null;
  return (
    <span
      className={`inline-flex h-6 items-center px-2 text-xs font-extrabold ${
        scrim.status === "COMPLETED"
          ? "bg-white text-black"
          : "border border-dashed border-current text-ash line-through"
      }`}
    >
      {SCRIM_STATUS_NAME[scrim.status]}
    </span>
  );
}

/** When and where, in one line. */
export function ScrimWhere({
  scrim,
}: {
  scrim: Pick<ScrimEntry, "location" | "duration" | "format">;
}) {
  const parts = [scrim.format, scrim.duration ? `${scrim.duration} minutes` : null].filter(Boolean);
  if (!scrim.location && parts.length === 0) return null;
  return (
    <p className="mt-1.5 text-ash">
      {scrim.location ? <span className="font-semibold text-white">{scrim.location}</span> : null}
      {scrim.location && parts.length ? " · " : ""}
      {parts.join(" · ")}
    </p>
  );
}
