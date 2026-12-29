import type { CSSProperties } from "react";
import { widthInEms } from "@/lib/lettering";

/** A page headline with the clan's cut through it. Screen readers get it whole. */
export function CutTitle({
  children,
  className,
  style,
  as: Tag = "h1",
}: {
  children: string;
  className?: string;
  style?: CSSProperties;
  as?: "h1" | "h2";
}) {
  return (
    <Tag
      className={`cut-title ${className ?? "text-[clamp(2.4rem,7.2vw,6rem)]"}`}
      style={style}
    >
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" className="half-a">
        {children}
      </span>
      <span aria-hidden="true" className="half-b">
        {children}
      </span>
      <span aria-hidden="true" className="blade" />
    </Tag>
  );
}

/** A fighter's name, sized so that even sixteen letters stay on one line. */
export function NameTitle({ name, max = "7rem" }: { name: string; max?: string }) {
  return (
    <div className="@container w-full">
      <CutTitle
        className=""
        style={{ fontSize: `min(${max}, ${(94 / Math.max(widthInEms(name), 4)).toFixed(2)}cqi)` }}
      >
        {name}
      </CutTitle>
    </div>
  );
}
