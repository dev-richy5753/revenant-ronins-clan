import type { CrestSpec } from "./crest";
import type { PlayerRecord } from "./queries";

export type Medal = {
  name: string;
  how: string;
  crest: CrestSpec;
  have: number;
  need: number;
};

/** Medals are worked out from the record, so editing a match keeps them honest. */
export function medalsFor(r: PlayerRecord): Medal[] {
  const { MP, BR } = r.totals;
  const list: Medal[] = [
    {
      name: "First Blood",
      how: "Log a match",
      crest: { motif: "fang", ring: "thin", count: 3 },
      have: MP.played + BR.played,
      need: 1,
    },
    {
      name: "Thirty Bomb",
      how: "30 kills in a multiplayer match",
      crest: { motif: "bullet", ring: "thick", count: 6 },
      have: MP.bestKills,
      need: 30,
    },
    {
      name: "Untouched",
      how: "Win a multiplayer match without dying",
      crest: { motif: "diamond", ring: "thin", count: 4 },
      have: r.flawless ? 1 : 0,
      need: 1,
    },
    {
      name: "Last One Standing",
      how: "Win a Battle Royale match",
      crest: { motif: "blade", ring: "thick", count: 3 },
      have: BR.wins,
      need: 1,
    },
    {
      name: "On a Tear",
      how: "Win 5 multiplayer matches in a row",
      crest: { motif: "tomoe", ring: "double", count: 3 },
      have: r.bestStreak,
      need: 5,
    },
    {
      name: "Headhunter",
      how: "500 kills on record",
      crest: { motif: "reticle", ring: "thin", count: 4 },
      have: MP.kills + BR.kills,
      need: 500,
    },
    {
      name: "Duelist",
      how: "Win 3 duels",
      crest: { motif: "shuriken", ring: "cut", count: 4 },
      have: r.duelWins,
      need: 3,
    },
    {
      name: "Armourer",
      how: "5 salutes on one loadout",
      crest: { motif: "feather", ring: "thin", count: 5 },
      have: r.topSalutes,
      need: 5,
    },
    {
      name: "Reliable",
      how: "Take a spot in 3 scrims",
      crest: { motif: "scale", ring: "thin", count: 3 },
      have: r.scrimCount,
      need: 3,
    },
    {
      name: "Season Champion",
      how: "Finish a month in first place",
      crest: { motif: "fan", ring: "solid", count: 5 },
      have: r.titles,
      need: 1,
    },
  ];
  return list.sort((a, b) => Number(b.have >= b.need) - Number(a.have >= a.need));
}
