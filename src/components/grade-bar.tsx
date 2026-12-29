import { gradeFor, GRADES } from "@/lib/scoring";

/** Five segments, one per grade. Each is a brighter tube than the one before. */
export function GradeBar({ rr }: { rr: number }) {
  const grade = gradeFor(rr);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-display text-2xl text-white">{grade.name}</p>
        <p className="num text-ash">
          {grade.next ? `${grade.toNext} RR to ${grade.next.name}` : "As bright as it gets"}
        </p>
      </div>
      <div
        className="mt-3 flex gap-1.5"
        role="img"
        aria-label={`Grade ${grade.index + 1} of ${GRADES.length}: ${grade.name}, ${rr} RR`}
      >
        {GRADES.map((g, i) => {
          const fill = i < grade.index ? 1 : i === grade.index ? grade.progress : 0;
          const v = Math.round(255 * g.light);
          return (
            <span key={g.name} className="h-3 flex-1 -skew-x-[24deg] border border-[#565656]">
              <span
                className="block h-full origin-left"
                style={{
                  width: `${fill * 100}%`,
                  background: `rgb(${v} ${v} ${v})`,
                  boxShadow: fill
                    ? `0 0 ${Math.round(g.light * 18)}px rgb(255 255 255 / ${(g.light * 0.6).toFixed(2)})`
                    : undefined,
                  animation: `grow .7s ${0.2 + i * 0.12}s var(--ease-strike) backwards`,
                }}
              />
            </span>
          );
        })}
      </div>
    </div>
  );
}
