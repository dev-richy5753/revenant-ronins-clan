/** All-time rating as one continuous tube of light. */
export function RatingChart({ history }: { history: { at: string; rr: number }[] }) {
  if (history.length < 2) {
    return (
      <p className="border border-dashed border-[#565656] px-6 py-10 text-center">
        Two matches make a line. Log another and it starts here.
      </p>
    );
  }
  const first = new Date(history[0].at).getTime();
  const last = new Date(history[history.length - 1].at).getTime();
  const span = Math.max(1, last - first);
  const peak = Math.max(...history.map((h) => h.rr), 1);
  const now = history[history.length - 1].rr;
  const x = (at: string) => ((new Date(at).getTime() - first) / span) * 1000;
  const y = (rr: number) => 250 - (rr / peak) * 230;
  const line = history.map((h) => `${x(h.at).toFixed(1)} ${y(h.rr).toFixed(1)}`).join(" L");
  const day = (ms: number) =>
    new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <figure>
      <div className="relative">
        <svg
          viewBox="0 0 1000 260"
          preserveAspectRatio="none"
          className="h-56 w-full overflow-visible md:h-72"
          style={{ animation: "wipe 1.5s .25s var(--ease-blade) backwards" }}
          role="img"
          aria-label={`Rating from ${day(first)} to ${day(last)}. Peak ${peak}, now ${now}.`}
        >
          <defs>
            <linearGradient id="rating-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.24" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`M0 260 L${line} L1000 260Z`} fill="url(#rating-fill)" />
          <path
            d={`M${line}`}
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{
              filter:
                "drop-shadow(0 0 3px rgb(255 255 255 / .95)) drop-shadow(0 0 12px rgb(255 255 255 / .55))",
            }}
          />
        </svg>
        <span
          aria-hidden="true"
          className="absolute right-0 size-3 translate-x-1/2 -translate-y-1/2 bg-white shadow-[0_0_18px_#fff]"
          style={{ top: `${(y(now) / 260) * 100}%` }}
        />
      </div>
      <figcaption className="num mt-3 flex justify-between border-t border-seam pt-3 text-sm text-ash">
        <span>{day(first)}</span>
        <span>Peak {peak} RR</span>
        <span>{day(last)}</span>
      </figcaption>
    </figure>
  );
}
