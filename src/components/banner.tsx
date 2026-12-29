import type { CSSProperties } from "react";
import type { Fighter } from "@/lib/queries";
import { widthInEms } from "@/lib/lettering";
import { Crest } from "./crest";
import { CutLink } from "./cut";

/**
 * A nobori: the tall white war banner a clan plants on the field. Short names
 * stack letter by letter, longer ones turn on their side.
 */
export function BannerCloth({
  name,
  crest,
  footer,
  className,
  compact,
}: {
  name: string;
  crest: Fighter["crest"];
  footer?: string[];
  className?: string;
  compact?: boolean;
}) {
  const stacked = name.length <= 8;
  // The cloth has 19rem of room. Stacked letters each take about 1.1em of it,
  // while a name on its side takes its real width.
  const full = stacked
    ? Math.min(2.5, 17 / Math.max(name.length, 4))
    : Math.min(2.7, 18.4 / widthInEms(name));
  const size = compact ? full * 0.56 : full;
  return (
    <span className={`banner-cloth px-3 ${compact ? "pt-3 pb-10" : "pt-5 pb-14"} ${className ?? ""}`}>
      <Crest crest={crest} size={compact ? 58 : 84} />
      <span
        className={`flex items-center justify-center ${compact ? "mt-3 h-[10.6rem]" : "mt-4 h-[19rem]"}`}
      >
        <span
          className="font-display leading-none"
          style={{
            writingMode: "vertical-rl",
            textOrientation: stacked ? "upright" : "mixed",
            fontSize: `${size}rem`,
            letterSpacing: stacked ? "-0.06em" : undefined,
          }}
        >
          {name}
        </span>
      </span>
      {footer ? (
        <span className="num mt-3 text-center text-sm leading-snug font-bold">
          {footer.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

export function Banner({
  fighter,
  footer,
  index = 0,
}: {
  fighter: Fighter;
  footer: string[];
  index?: number;
}) {
  return (
    <CutLink
      href={`/players/${fighter.username}`}
      className="banner w-[8.6rem] shrink-0 outline-offset-8"
      style={{ "--i": index } as CSSProperties}
      aria-label={`${fighter.name}, ${fighter.main} main, ${footer.join(", ")}`}
    >
      <BannerCloth name={fighter.name} crest={fighter.crest} footer={footer} />
    </CutLink>
  );
}
