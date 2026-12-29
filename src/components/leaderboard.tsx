"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useTransition, type CSSProperties } from "react";
import { TIER_NAME } from "@/lib/codm";
import type { SortKey, Span, Standing } from "@/lib/queries";
import { Crest } from "./crest";
import { CutLink, prefersStill } from "./cut";
import { Icon } from "./icon";
import { FormMarks, TierTag } from "./tags";

export type BoardFilter = { mode: "all" | "mp" | "br"; span: Span; sort: SortKey };

const GROUPS = [
  {
    key: "mode",
    label: "Mode",
    options: [
      ["all", "All"],
      ["mp", "Multiplayer"],
      ["br", "Battle Royale"],
    ],
  },
  {
    key: "span",
    label: "When",
    options: [
      ["week", "This week"],
      ["season", "Season"],
      ["all", "All time"],
    ],
  },
  {
    key: "sort",
    label: "Rank by",
    options: [
      ["rr", "RR"],
      ["kd", "K/D"],
      ["win", "Win rate"],
      ["kills", "Kills"],
    ],
  },
] as const;

const urlFor = (filter: BoardFilter) =>
  `/leaderboard?mode=${filter.mode}&when=${filter.span}&by=${filter.sort}`;

const percent = (n: number) => `${Math.round(n * 100)}%`;

export function Leaderboard({
  rows,
  filter,
  viewerId,
}: {
  rows: Standing[];
  filter: BoardFilter;
  viewerId: number | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const body = useRef<HTMLTableSectionElement>(null);
  const places = useRef(new Map<string, number>());

  // When the ranking changes, every row travels from its old place to its new one.
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    const still = prefersStill();
    body.current?.querySelectorAll<HTMLElement>("[data-id]").forEach((row) => {
      const id = row.dataset.id ?? "";
      const top = row.offsetTop;
      const old = places.current.get(id);
      next.set(id, top);
      if (still || places.current.size === 0) return;
      if (old === undefined) {
        row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
      } else if (old !== top) {
        row.animate([{ transform: `translateY(${old - top}px)` }, { transform: "none" }], {
          duration: 640,
          easing: "cubic-bezier(.16,1,.3,1)",
        });
      }
    });
    places.current = next;
  }, [rows]);

  const best = Math.max(1, ...rows.map((r) => r.rr));

  return (
    <div>
      <div className="grid gap-2 md:gap-5 lg:grid-cols-[1.25fr_1.1fr_1.25fr]">
        {GROUPS.map((group) => (
          <div key={group.key} role="group" aria-label={group.label}>
            <p className="label max-md:sr-only">{group.label}</p>
            <div className="flex -space-x-px">
              {group.options.map(([value, label]) => {
                const active = filter[group.key] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-current={active}
                    onClick={() =>
                      startTransition(() =>
                        router.replace(urlFor({ ...filter, [group.key]: value }), {
                          scroll: false,
                        }),
                      )
                    }
                    className={`choice flex-1 px-2 whitespace-nowrap max-md:min-h-11 max-md:text-sm ${active ? "relative z-10" : ""}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="mt-10 border border-dashed border-[#565656] px-6 py-16 text-center">
          <p className="font-display text-2xl text-white">Nobody&apos;s on this board yet</p>
          <p className="mx-auto mt-3 max-w-[44ch]">
            No matches fit these filters. Log one and you lead it.
          </p>
          <CutLink href="/matches/new" className="btn btn-lit mt-6">
            Log a match
          </CutLink>
        </div>
      ) : (
        <table
          className="mt-8 w-full border-collapse text-left transition-opacity duration-300"
          style={{ opacity: pending ? 0.5 : 1 }}
        >
          <caption className="sr-only">Clan leaderboard</caption>
          <thead className="text-sm text-ash">
            <tr>
              <th scope="col" className="w-[3.6rem] py-3 pl-2 font-medium md:w-32 md:pl-4">
                Rank
              </th>
              <th scope="col" className="py-3 font-medium">
                Fighter
              </th>
              <th scope="col" className="hidden py-3 text-right font-medium md:table-cell">
                Matches
              </th>
              <th scope="col" className="hidden py-3 text-right font-medium md:table-cell">
                Wins
              </th>
              <th scope="col" className="hidden py-3 text-right font-medium md:table-cell">
                K/D
              </th>
              <th scope="col" className="hidden py-3 text-right font-medium lg:table-cell">
                Kills
              </th>
              <th scope="col" className="hidden py-3 pl-8 font-medium sm:table-cell">
                Form
              </th>
              <th scope="col" className="py-3 pr-2 text-right font-medium md:pr-4">
                RR
              </th>
            </tr>
          </thead>
          <tbody ref={body}>
            {rows.map((row, i) => (
              <Row key={row.id} row={row} index={i} best={best} me={row.id === viewerId} />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Row({ row, index, best, me }: { row: Standing; index: number; best: number; me: boolean }) {
  const first = index === 0;
  // Light falls off with rank, but never below readable grey.
  const v = Math.max(164, 255 - index * 10);
  const style = {
    "--i": Math.min(index, 14),
    color: first ? "#000" : `rgb(${v} ${v} ${v})`,
    "--crest-bg": first ? "#fff" : "#000",
  } as CSSProperties;

  return (
    <tr
      data-id={row.id}
      style={style}
      className={`strike group relative border-b transition-colors ${
        first
          ? "glow-box border-white bg-white"
          : "border-seam hover:bg-iron hover:[--crest-bg:#171717]"
      }`}
    >
      <td className="py-3.5 pr-3 pl-2 align-middle md:pr-0 md:pl-4">
        <span className="flex items-center gap-2.5">
          <span
            className={`num font-display leading-none ${first ? "text-3xl md:text-5xl" : "min-w-[1.7em] text-lg md:min-w-0 md:text-2xl"}`}
          >
            {row.rank}
          </span>
          <Move move={row.move} />
        </span>
      </td>
      <td className={`max-w-0 pr-3 ${first ? "py-5 md:py-7" : "py-3.5"} w-full md:w-auto md:max-w-none`}>
        <CutLink
          href={`/players/${row.username}`}
          className="flex items-center gap-3 before:absolute before:inset-0 md:gap-4"
        >
          <Crest
            crest={row.crest}
            size={first ? 56 : 40}
            className="max-md:size-9 transition-transform duration-700 ease-strike group-hover:rotate-90"
          />
          <span className="min-w-0">
            <span className="flex items-center gap-2.5">
              <span
                className={`truncate leading-[1.25] ${first ? "font-display text-xl md:text-4xl" : "text-lg font-bold"}`}
              >
                {row.name}
              </span>
              <TierTag tier={row.tier} className="max-md:hidden" />
              {me ? <span className="text-sm font-bold">you</span> : null}
            </span>
            <span className="num block truncate text-sm opacity-80 md:hidden">
              {TIER_NAME[row.tier]}, {row.kd.toFixed(2)} K/D, {percent(row.winRate)} wins
            </span>
            <span className="hidden text-sm opacity-80 md:block">
              {row.main} main{row.playRole ? `, ${row.playRole.toLowerCase()}` : ""}
              {row.qualified ? "" : `. Needs 5 matches to rank here`}
            </span>
          </span>
        </CutLink>
      </td>
      <td className="num hidden text-right md:table-cell">{row.played}</td>
      <td className="num hidden text-right md:table-cell">
        {percent(row.winRate)}
        <span className="block text-sm opacity-85">{row.wins} won</span>
      </td>
      <td className="num hidden text-right font-semibold md:table-cell">{row.kd.toFixed(2)}</td>
      <td className="num hidden text-right lg:table-cell">{row.kills}</td>
      <td className="hidden pl-8 sm:table-cell">
        <FormMarks marks={row.form} />
      </td>
      <td className="pr-2 text-right md:pr-4">
        <span
          className={`num font-display leading-none ${first ? "text-2xl md:text-5xl" : "text-xl md:text-2xl"}`}
        >
          {row.rr}
        </span>
        {/* Sits on the row's bottom edge: a tube as long as the rating. */}
        {first ? null : (
          <span
            aria-hidden="true"
            className="tube-bar absolute -bottom-px left-0 block"
            style={{ width: `${(row.rr / best) * 100}%` }}
          />
        )}
      </td>
    </tr>
  );
}

function Move({ move }: { move: number | null }) {
  if (move === null) {
    return <span className="hidden text-xs font-semibold opacity-75 md:inline">new</span>;
  }
  if (move === 0) return null;
  const up = move > 0;
  return (
    <span
      className="num hidden items-center text-sm font-bold md:inline-flex"
      title={`${up ? "Up" : "Down"} ${Math.abs(move)} since last week`}
    >
      <Icon name={up ? "up" : "down"} size={14} />
      <span className="sr-only">{up ? "up" : "down"}</span>
      {Math.abs(move)}
    </span>
  );
}
