/** The clan mark: a ronin's straw hat, two lit eyes, a fanged mask. */
export const EMBLEM = {
  hat: "M3 35C14 28.5 24 15 32 7.5 40 15 50 28.5 61 35 51 32.4 41.5 31.4 32 31.4 22.5 31.4 13 32.4 3 35Z",
  eyeLeft: "M17.5 38 29.2 42.2 27.4 45.2C23 44.6 19.6 42 17.5 38Z",
  eyeRight: "M46.5 38 34.8 42.2 36.6 45.2C41 44.6 44.4 42 46.5 38Z",
  mask: "M16.5 45.5 21.5 56 27 51.4 32 59 37 51.4 42.5 56 47.5 45.5",
};

export function Emblem({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 ${className ?? ""}`}
      aria-hidden="true"
    >
      <path d={EMBLEM.hat} fill="currentColor" />
      <path d={EMBLEM.eyeLeft} fill="currentColor" />
      <path d={EMBLEM.eyeRight} fill="currentColor" />
      <path
        d={EMBLEM.mask}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
