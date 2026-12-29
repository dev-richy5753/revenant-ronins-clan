import type { Metadata } from "next";
import { CutLink } from "@/components/cut";
import { CutTitle } from "@/components/cut-title";
import { GunsmithGuide } from "@/components/gunsmith-guide";
import { BR_MAP_NOTES, CODM_RANKS, SND, WORLDS_2026 } from "@/lib/codm";

export const metadata: Metadata = {
  title: "CODM field manual",
  description:
    "The 2026 competitive map pool, every Battle Royale map, the ranked ladder and how Gunsmith works.",
};

const SHORT: Record<string, string> = { Hardpoint: "HP", [SND]: "S&D", Control: "CTL" };

export default function IntelPage() {
  return (
    <div className="pt-12 pb-24 md:pt-20">
      <div className="gutter mx-auto max-w-[100rem]">
        <CutTitle>Field manual</CutTitle>
        <p className="mt-6 max-w-[58ch] text-lg">
          What you need in your head before a clan match: the maps, the modes, the ladder and the
          gun bench. Checked December 2026.
        </p>
        <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-7 gap-y-2">
          {[
            ["#multiplayer", "Competitive multiplayer"],
            ["#battle-royale", "Battle Royale maps"],
            ["#ranks", "Ranked ladder"],
            ["#gunsmith", "Gunsmith"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="link">
              {label}
            </a>
          ))}
        </nav>
      </div>

      {/* Multiplayer lives on the white side, as it does everywhere else. */}
      <section
        id="multiplayer"
        className="mt-16 scroll-mt-16 bg-white text-black [clip-path:polygon(0_0,100%_3.5rem,100%_100%,0_calc(100%-3.5rem))]"
      >
        <div className="gutter mx-auto max-w-[100rem] pt-24 pb-28 md:pt-28">
          <h2 className="font-display text-[clamp(2rem,5vw,4.2rem)] leading-none">
            Competitive multiplayer
          </h2>
          <p className="mt-5 max-w-[60ch] text-lg font-medium">
            The official 2026 settings. A series is best of five, always in this order. The clan
            scrims by the same rules.
          </p>
          <ol className="mt-9 flex max-w-[46rem] gap-1.5">
            {WORLDS_2026.order.map((mode, i) => (
              <li
                key={i}
                className="flex-1 -skew-x-[18deg] bg-black py-4 text-center font-display text-lg text-white md:py-6 md:text-3xl"
              >
                <span className="block skew-x-[18deg]">
                  <span aria-hidden="true">{SHORT[mode]}</span>
                  <span className="sr-only">
                    Map {i + 1}: {mode}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
            {WORLDS_2026.modes.map((mode) => (
              <div key={mode.name}>
                <h3 className="font-display text-2xl leading-tight">{mode.name}</h3>
                <p className="num mt-1 font-bold">{mode.rule}</p>
                <p className="mt-3">{mode.brief}</p>
                <ul className="mt-5 border-t-2 border-black">
                  {mode.maps.map((map) => (
                    <li key={map} className="border-b border-black/25 py-2 text-lg font-bold">
                      {map}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-14">
            <h3 className="font-display text-xl">Weapon limits per team</h3>
            <ul className="num mt-4 flex flex-wrap gap-x-9 gap-y-3">
              {WORLDS_2026.roleCaps.map((r) => (
                <li key={r.role} className="flex items-baseline gap-2">
                  <span className="font-display text-3xl">{r.cap}</span>
                  <span className="font-medium">{r.role}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="battle-royale" className="gutter mx-auto max-w-[100rem] scroll-mt-24 pt-20">
        <h2 className="font-display text-[clamp(2rem,5vw,4.2rem)] leading-none text-white">
          Battle Royale maps
        </h2>
        <ul className="mt-10 border-t border-white">
          {BR_MAP_NOTES.map((map) => (
            <li
              key={map.name}
              className="group grid gap-x-10 gap-y-2 border-b border-seam py-7 md:grid-cols-[1.1fr_.8fr_1.4fr] md:items-baseline"
            >
              <h3 className="font-display text-[clamp(1.7rem,3.6vw,3.2rem)] leading-none text-[#b5b5b5] transition-[color,text-shadow] duration-300 group-hover:text-white group-hover:[text-shadow:0_0_18px_rgb(255_255_255/.55)]">
                {map.name}
              </h3>
              <p className="num">
                <span className="font-bold text-white">{map.added}</span>
                <span className="block text-ash">{map.size}</span>
              </p>
              <p className="max-w-[56ch]">{map.brief}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="ranks" className="gutter mx-auto max-w-[100rem] scroll-mt-24 pt-24">
        <h2 className="font-display text-[clamp(2rem,5vw,4.2rem)] leading-none text-white">
          Ranked ladder
        </h2>
        <p className="mt-5 max-w-[60ch] text-lg">
          Multiplayer and Battle Royale are separate ladders with the same seven ranks. Rookie to
          Pro have five divisions each, and past Legendary the only thing left is the top 5,000.
        </p>
        {/* Phones get the same ladder lying down. */}
        <ol className="mt-10 space-y-3 md:hidden">
          {CODM_RANKS.map((rank, i) => {
            const v = Math.round(84 + (i / 6) * 171);
            return (
              <li key={rank.name}>
                <span className="num flex justify-between text-sm">
                  <span className="font-bold text-white">{rank.name}</span>
                  <span className="text-ash">
                    {rank.from ? `${rank.from.toLocaleString("en")}+` : "Start"}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1.5 block h-4 origin-left"
                  style={{
                    width: `${((i + 1) / 7) * 100}%`,
                    background: `rgb(${v} ${v} ${v})`,
                    clipPath: "polygon(0 0, 100% 0, calc(100% - 0.6rem) 100%, 0 100%)",
                  }}
                />
              </li>
            );
          })}
        </ol>
        <ol className="mt-12 hidden grid-cols-7 items-end gap-3 md:grid">
          {CODM_RANKS.map((rank, i) => {
            const v = Math.round(84 + (i / 6) * 171);
            return (
              <li key={rank.name} className="min-w-0">
                <span
                  aria-hidden="true"
                  className="block origin-bottom -skew-x-6"
                  style={{
                    height: `${3 + i * 2.6}rem`,
                    background: `rgb(${v} ${v} ${v})`,
                    boxShadow: i > 3 ? `0 0 ${i * 7}px rgb(255 255 255 / ${i * 0.07})` : undefined,
                    animation: `rise-bar .8s ${i * 0.07}s var(--ease-strike) backwards`,
                  }}
                />
                <span className="mt-4 block leading-tight font-bold text-white">
                  {rank.name}
                </span>
                <span className="num block text-sm text-ash">
                  {rank.from ? `${rank.from.toLocaleString("en")}+` : "Start"}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="gunsmith" className="gutter mx-auto max-w-[100rem] scroll-mt-24 pt-24">
        <h2 className="font-display text-[clamp(2rem,5vw,4.2rem)] leading-none text-white">
          Gunsmith
        </h2>
        <p className="mt-5 mb-10 max-w-[60ch] text-lg">
          Nine slots, but only five attachments. Most of them take something away as well, so build
          for one job.{" "}
          <CutLink href="/loadouts" className="link">
            See what the clan runs
          </CutLink>
        </p>
        <GunsmithGuide />
      </section>

      <section className="gutter mx-auto max-w-[100rem] pt-20 text-sm text-ash">
        <h2 className="font-bold text-white">Sources</h2>
        <p className="mt-2 max-w-[80ch]">
          Map pool, round limits and weapon limits come from Activision&apos;s{" "}
          <a href="https://www.callofduty.com/mobile/esports/esports-settings" className="link">
            esports settings
          </a>
          . Battle Royale maps follow the{" "}
          <a href="https://callofduty.fandom.com/wiki/Battle_Royale" className="link">
            Call of Duty Wiki
          </a>
          . Rank thresholds are reported by the community, because Activision doesn&apos;t publish
          them. Maps rotate, so check in game before a match that matters.
        </p>
      </section>
    </div>
  );
}
