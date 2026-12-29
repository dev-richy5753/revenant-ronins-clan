import type { CSSProperties, ReactNode } from "react";
import { clampCount, type CrestSpec, type Motif, type Ring } from "@/lib/crest";
import { gradeFor } from "@/lib/scoring";

/**
 * A mon is one petal, repeated around a circle. `--fg` is the ink and `--cut`
 * is whatever is behind it, so details stay carved out on any background.
 */
const PETALS: Record<Motif, ReactNode> = {
  blade: (
    <>
      <path d="M0 -38C3.8 -31 4.2 -21 3.2 -12H-3.2C-2.8 -21 -2.6 -31 0 -38Z" />
      <path d="M-7 -11.4H7V-8.8H-7Z" />
      <path d="M-2 -8.2H2V-3H-2Z" />
    </>
  ),
  tomoe: <path d="M0 -34A34 34 0 0 1 34 1C28 -8.5 20.5 -13 12.7 -16.2A13 13 0 1 1 0 -34Z" />,
  shuriken: <path d="M0 -38 8 -11C4.5 -7 2 -6 0 -6-4.5 -7 -8 -9.5 -11 -14Z" />,
  bullet: (
    <>
      <path d="M0 -38C4.8 -33 5.6 -28.5 5.6 -24H-5.6C-5.6 -28.5 -4.8 -33 0 -38Z" />
      <path d="M-5.6 -22.4H5.6V-11H-5.6Z" />
      <path d="M-6.4 -9.6H6.4V-7.2H-6.4Z" />
    </>
  ),
  feather: (
    <>
      <path d="M0 -38C8 -33 9.4 -22 6.2 -10L1.4 -7.6V-2H-1.4V-7.6L-6.2 -10C-9.4 -22 -8 -33 0 -38Z" />
      <path
        d="M0 -34V-8M0 -26 7.5 -31M0 -18.5 8.6 -24M0 -26-7.5 -31M0 -18.5-8.6 -24"
        fill="none"
        stroke="var(--cut)"
        strokeWidth="1.4"
      />
    </>
  ),
  fang: <path d="M-5 -6C-12 -19 -8 -32 10 -38.5 1.8 -28 2.6 -18 6 -7.5Z" />,
  arrow: (
    <path d="M0 -39 8.4 -24.5 2.3 -27.2V-12.5L6.4 -8.6V-3L0 -7.8-6.4 -3V-8.6L-2.3 -12.5V-27.2L-8.4 -24.5Z" />
  ),
  fan: (
    <>
      <path d="M0 -5-14.5 -30A33 33 0 0 1 14.5 -30Z" />
      <path
        d="M0 -8-7.2 -34M0 -8V-38M0 -8 7.2 -34M-9 -20.5A24 24 0 0 1 9 -20.5"
        fill="none"
        stroke="var(--cut)"
        strokeWidth="1.3"
      />
    </>
  ),
  diamond: (
    <>
      <path d="M0 -38 10 -22.5 0 -7-10 -22.5Z" />
      <path d="M0 -29 4.2 -22.5 0 -16-4.2 -22.5Z" fill="var(--cut)" />
    </>
  ),
  scale: <path d="M0 -37 15 -11H-15Z" />,
  reticle: (
    <>
      <path d="M-1.9 -38H1.9V-17H-1.9Z" />
      <path d="M-6.5 -29.4H6.5V-27H-6.5Z" />
    </>
  ),
};

const CENTERS: Partial<Record<Motif, ReactNode>> = {
  blade: <circle r="3.6" />,
  shuriken: <circle r="4.6" fill="var(--cut)" />,
  bullet: <circle r="4.4" />,
  reticle: (
    <>
      <circle r="13" fill="none" stroke="var(--fg)" strokeWidth="2.6" />
      <circle r="2.8" />
    </>
  ),
};

/** Motifs drawn wide need to slim down as they multiply. */
const SLIMS: Motif[] = ["blade", "bullet", "feather", "arrow", "fan", "diamond", "shuriken", "fang", "scale"];

function RingShape({ ring }: { ring: Ring }) {
  const stroke = { fill: "none", stroke: "currentColor" };
  switch (ring) {
    case "thin":
      return <circle r="46" {...stroke} strokeWidth="2" />;
    case "thick":
      return <circle r="44" {...stroke} strokeWidth="6" />;
    case "double":
      return (
        <>
          <circle r="47.5" {...stroke} strokeWidth="1.6" />
          <circle r="42.8" {...stroke} strokeWidth="3.8" />
        </>
      );
    case "cut":
      return (
        <circle
          r="44"
          {...stroke}
          strokeWidth="6"
          strokeDasharray="122.2 16"
          transform="rotate(-34)"
        />
      );
    case "beads":
      return (
        <circle
          r="45"
          {...stroke}
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeDasharray="0 11.78"
        />
      );
    case "solid":
      return <circle r="48" fill="currentColor" />;
    default:
      return null;
  }
}

export function Crest({
  crest,
  size = 44,
  className,
  style,
}: {
  crest: CrestSpec;
  size?: number | string;
  className?: string;
  style?: CSSProperties;
}) {
  const n = clampCount(crest.motif, crest.count);
  const solid = crest.ring === "solid";
  const scale = crest.ring === "none" ? 1.2 : 0.95;
  const slim = SLIMS.includes(crest.motif) ? Math.min(1, 5.8 / n) : 1;
  const inks = {
    "--fg": solid ? "var(--crest-bg, #000)" : "currentColor",
    "--cut": solid ? "currentColor" : "var(--crest-bg, #000)",
  } as CSSProperties;

  return (
    <svg
      viewBox="-50 -50 100 100"
      // Safari only takes plain numbers here, so fluid sizes go in CSS.
      width={typeof size === "number" ? size : undefined}
      height={typeof size === "number" ? size : undefined}
      className={`shrink-0 ${className ?? ""}`}
      style={{
        ...(typeof size === "string" ? { width: size, height: size } : {}),
        ...inks,
        ...style,
      }}
      aria-hidden="true"
    >
      <RingShape ring={crest.ring} />
      <g fill="var(--fg)" transform={`scale(${scale})`}>
        {Array.from({ length: n }, (_, i) => (
          <g key={i} transform={`rotate(${(360 / n) * i}) scale(${slim} 1)`}>
            {PETALS[crest.motif]}
          </g>
        ))}
        {CENTERS[crest.motif]}
      </g>
    </svg>
  );
}

/** A crest that burns as brightly as its owner's all-time rating. */
export function GradeCrest({
  crest,
  rr,
  size = 44,
  className,
}: {
  crest: CrestSpec;
  rr: number;
  size?: number | string;
  className?: string;
}) {
  const { light } = gradeFor(rr);
  const v = Math.round(255 * light);
  return (
    <Crest
      crest={crest}
      size={size}
      className={className}
      style={{
        color: `rgb(${v} ${v} ${v})`,
        filter:
          light > 0.7
            ? `drop-shadow(0 0 ${Math.round(light * 9)}px rgb(255 255 255 / ${(light * 0.6).toFixed(2)}))`
            : undefined,
      }}
    />
  );
}
