const PATHS = {
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.4 15.4 21 21",
  plus: "M12 4v16M4 12h16",
  minus: "M4 12h16",
  menu: "M3 7h18M3 17h12",
  close: "M5 5l14 14M19 5 5 19",
  edit: "M4 20l1.2-5L16.6 3.6l3.8 3.8L9 18.8 4 20ZM14 6.2l3.8 3.8",
  trash: "M4 6.5h16M9 6.5V4h6v2.5M6.5 6.5 7.5 20h9l1-13.5M10 10.5v5.5M14 10.5v5.5",
  arrow: "M4 12h15M13 6l6 6-6 6",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  check: "M4.5 12.5 10 18 20 6.5",
  swords: "M4 4l12.5 12.5M20 4 7.5 16.5M13.5 19.5l6-6M10.5 19.5l-6-6M17.5 17.5 21 21M6.5 17.5 3 21",
  chart: "M4 20V11M12 20V4M20 20v-6",
  salute: "M12 3 14.6 9.2 21 9.8 16.2 14.2 17.6 20.6 12 17.2 6.4 20.6 7.8 14.2 3 9.8 9.4 9.2Z",
  out: "M14 4H5v16h9M10 12h11M17 8l4 4-4 4",
  gear: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 20,
  className,
  filled,
}: {
  name: IconName;
  size?: number;
  className?: string;
  filled?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      className={`shrink-0 ${className ?? ""}`}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
