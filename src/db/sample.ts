import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import {
  SND,
  WORLDS_2026,
  type MatchKind,
  type Mode,
  type Tier,
} from "../lib/codm";
import type { CrestSpec } from "../lib/crest";
import { scoreMatch } from "../lib/scoring";
import {
  clan,
  duels,
  loadoutSalutes,
  loadouts,
  matches,
  scrimRsvps,
  scrims,
  users,
  type Attachment,
} from "./schema";

/**
 * Starter content for an empty database: the clan's text and a made-up roster,
 * so every page has something on it. Sample fighters have no password, so
 * nobody can sign in as them, and the leader can clear them from Command.
 */

type Writer = Pick<NodePgDatabase, "insert">;

/** Small seeded generator, so a fresh database always looks the same. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type SampleFighter = {
  username: string;
  main: Mode;
  tier: Tier;
  playRole: string;
  weapon: string;
  codmRank: string;
  bio: string;
  crest: CrestSpec;
  skill: number;
  games: number;
};

const FIGHTERS: SampleFighter[] = [
  {
    username: "Kurogane",
    main: "MP",
    tier: "T1",
    playRole: "Slayer",
    weapon: "Fennec",
    codmRank: "Legendary",
    bio: "First one into the hill. If I die, trade me.",
    crest: { motif: "blade", ring: "thick", count: 4 },
    skill: 0.92,
    games: 26,
  },
  {
    username: "Hexley",
    main: "MP",
    tier: "T1",
    playRole: "Shot-caller",
    weapon: "Kilo 141",
    codmRank: "Legendary",
    bio: "Calls the rotations. Talks too much in Search.",
    crest: { motif: "tomoe", ring: "double", count: 3 },
    skill: 0.8,
    games: 24,
  },
  {
    username: "vantaa",
    main: "MP",
    tier: "T1",
    playRole: "Objective",
    weapon: "M13",
    codmRank: "Legendary",
    bio: "Hill time over K/D. Somebody has to stand in it.",
    crest: { motif: "scale", ring: "thin", count: 3 },
    skill: 0.7,
    games: 23,
  },
  {
    username: "Yurei",
    main: "BR",
    tier: "T1",
    playRole: "Sniper",
    weapon: "Locus",
    codmRank: "Legendary",
    bio: "One shot, then move.",
    crest: { motif: "reticle", ring: "cut", count: 4 },
    skill: 0.9,
    games: 22,
  },
  {
    username: "Dredge",
    main: "BR",
    tier: "T1",
    playRole: "Shot-caller",
    weapon: "RPD",
    codmRank: "Legendary",
    bio: "I drive. You shoot. We both live.",
    crest: { motif: "shuriken", ring: "thick", count: 6 },
    skill: 0.76,
    games: 21,
  },
  {
    username: "OniZuka",
    main: "MP",
    tier: "T2",
    playRole: "Flex",
    weapon: "CBR4",
    codmRank: "Grandmaster",
    bio: "Plays whatever the team is missing.",
    crest: { motif: "fang", ring: "thin", count: 5 },
    skill: 0.66,
    games: 19,
  },
  {
    username: "Kestrel",
    main: "BR",
    tier: "T2",
    playRole: "Scout",
    weapon: "SP-R 208",
    codmRank: "Legendary",
    bio: "Finds the last squad before they find us.",
    crest: { motif: "feather", ring: "double", count: 5 },
    skill: 0.72,
    games: 18,
  },
  {
    username: "Sable",
    main: "MP",
    tier: "T2",
    playRole: "Anchor",
    weapon: "AK117",
    codmRank: "Grandmaster",
    bio: "Holds spawns. Ask me why you keep spawning there.",
    crest: { motif: "diamond", ring: "none", count: 4 },
    skill: 0.58,
    games: 18,
  },
  {
    username: "Tombstone",
    main: "BR",
    tier: "T2",
    playRole: "Fragger",
    weapon: "KRM-262",
    codmRank: "Grandmaster",
    bio: "Hot drop or don't queue with me.",
    crest: { motif: "bullet", ring: "solid", count: 6 },
    skill: 0.62,
    games: 17,
  },
  {
    username: "reqz",
    main: "MP",
    tier: "T2",
    playRole: "Slayer",
    weapon: "QQ9",
    codmRank: "Legendary",
    bio: "Shipment. QQ9. Bad decisions.",
    crest: { motif: "arrow", ring: "cut", count: 7 },
    skill: 0.68,
    games: 20,
  },
  {
    username: "Ashfall",
    main: "BR",
    tier: "T2",
    playRole: "Medic",
    weapon: "DR-H",
    codmRank: "Master",
    bio: "I will revive you. I will also complain about it.",
    crest: { motif: "fan", ring: "thin", count: 5 },
    skill: 0.48,
    games: 15,
  },
  {
    username: "Muramasa",
    main: "MP",
    tier: "TRIAL",
    playRole: "Slayer",
    weapon: "DL Q33",
    codmRank: "Grandmaster",
    bio: "Search only. One life is enough.",
    crest: { motif: "blade", ring: "solid", count: 3 },
    skill: 0.74,
    games: 11,
  },
  {
    username: "LowTide",
    main: "MP",
    tier: "TRIAL",
    playRole: "Objective",
    weapon: "Type 19",
    codmRank: "Master",
    bio: "On trial. Learning the Hardpoint rotations.",
    crest: { motif: "tomoe", ring: "none", count: 2 },
    skill: 0.4,
    games: 10,
  },
  {
    username: "nightfee",
    main: "BR",
    tier: "TRIAL",
    playRole: "Fragger",
    weapon: "Switchblade X9",
    codmRank: "Master",
    bio: "Rebirth Island all day.",
    crest: { motif: "shuriken", ring: "beads", count: 4 },
    skill: 0.5,
    games: 9,
  },
];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function buildMatches(userId: number, f: SampleFighter, rand: () => number, now: number) {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  // Two uniform samples averaged: clustered around the middle, like real scores.
  const around = (mean: number, spread: number) =>
    Math.max(0, Math.round(mean + (rand() + rand() - 1) * spread));

  return Array.from({ length: f.games }, (_, i) => {
    const mode: Mode = rand() < 0.86 ? f.main : f.main === "MP" ? "BR" : "MP";
    const roll = rand();
    const kind: MatchKind = roll < 0.62 ? "RANKED" : roll < 0.9 ? "SCRIM" : "TOURNAMENT";
    // Spread over about two months, leaning towards the last few weeks.
    const daysAgo = Math.pow((i + rand()) / f.games, 1.5) * 58 + 0.1;
    const playedAt = new Date(now - daysAgo * DAY);

    let gameMode: string;
    let map: string;
    let won: boolean;
    let placement: number | null = null;
    let kills: number;
    let deaths: number;
    let assists: number;

    if (mode === "MP") {
      const spec = pick([
        WORLDS_2026.modes[0],
        WORLDS_2026.modes[0],
        WORLDS_2026.modes[1],
        WORLDS_2026.modes[1],
        WORLDS_2026.modes[2],
      ]);
      gameMode = spec.name;
      map = pick(spec.maps);
      won = rand() < 0.34 + f.skill * 0.36;
      if (gameMode === SND) {
        kills = around(6 + f.skill * 7, 5);
        deaths = around(7 - f.skill * 2 + (won ? -1 : 1), 3);
        assists = around(3, 3);
      } else {
        kills = around(16 + f.skill * 16, 9);
        deaths = around(22 - f.skill * 7 + (won ? -2 : 2), 6);
        assists = around(7, 5);
      }
    } else {
      gameMode = rand() < 0.75 ? "Squad" : pick(["Solo", "Duo"]);
      map = pick(["Isolated", "Blackout", "Krai", "Rebirth Island", "Verdansk", "Verdansk"]);
      const luck = rand();
      won = luck < f.skill * 0.26;
      placement = won
        ? 1
        : luck < 0.45 + f.skill * 0.3
          ? 2 + Math.floor(rand() * 9)
          : 11 + Math.floor(rand() * 30);
      kills = around(2 + f.skill * 7 + (won ? 3 : 0), 5);
      deaths = won ? around(0.4, 1) : 1 + Math.floor(rand() * 2);
      assists = around(2.5, 3);
    }

    const mvp = won && rand() < f.skill * 0.42;
    const input = { mode, gameMode, kind, won, placement, kills, deaths, assists, mvp };
    return {
      userId,
      ...input,
      map,
      points: scoreMatch(input).total,
      playedAt,
      createdAt: playedAt,
      updatedAt: playedAt,
    };
  });
}

const at = (pairs: [Attachment["slot"], string][]): Attachment[] =>
  pairs.map(([slot, name]) => ({ slot, name }));

export async function seed(tx: Writer) {
  const now = Date.now();
  const rand = mulberry32(8_201_027);

  await tx.insert(clan).values({
    id: 1,
    motto: "No master. No respawn. No excuses.",
    about:
      "Revenant Ronins is a Call of Duty: Mobile clan for people who play to win. We field multiplayer and Battle Royale mains side by side, keep a T1 line-up for scrims and tournaments, and settle every argument on the leaderboard. New fighters start on trial. Log your matches, show up to scrims, and climb.",
    recruiting: true,
    requirements: [
      "Grandmaster or Legendary in your main mode",
      "Two scrims a week, on time",
      "Voice comms on during clan matches",
      "Log every clan match, wins and losses",
      "No cheats, no modded clients. One strike and you're out",
    ].join("\n"),
  });

  const people = await tx
    .insert(users)
    .values(
      FIGHTERS.map((f, i) => ({
        username: f.username,
        usernameKey: f.username.toLowerCase(),
        passwordHash: null,
        role: "member" as const,
        tier: f.tier,
        main: f.main,
        playRole: f.playRole,
        codmRank: f.codmRank,
        weapon: f.weapon,
        bio: f.bio,
        crestMotif: f.crest.motif,
        crestRing: f.crest.ring,
        crestCount: f.crest.count,
        isSample: true,
        createdAt: new Date(now - (70 - i) * DAY),
      })),
    )
    .returning({ id: users.id, username: users.username });

  const id = (name: string) => {
    const found = people.find((p) => p.username === name);
    if (!found) throw new Error(`Unknown sample fighter: ${name}`);
    return found.id;
  };

  await tx
    .insert(matches)
    .values(FIGHTERS.flatMap((f) => buildMatches(id(f.username), f, rand, now)));

  const builds = await tx
    .insert(loadouts)
    .values([
      {
        userId: id("Kurogane"),
        name: "First through the door",
        weapon: "Fennec",
        weaponClass: "SMG",
        mode: "MP",
        attachments: at([
          ["Muzzle", "Monolithic Suppressor"],
          ["Barrel", "MIP Extended Light Barrel"],
          ["Stock", "No Stock"],
          ["Laser", "OWC Laser - Tactical"],
          ["Ammunition", "Extended Mag A"],
        ]),
        notes:
          "Built for the first three seconds of a hill. Suppressor keeps you off the map while you hold the break. Don't take it past mid-range.",
        createdAt: new Date(now - 21 * DAY),
      },
      {
        userId: id("Hexley"),
        name: "Rotation rifle",
        weapon: "Kilo 141",
        weaponClass: "AR",
        mode: "MP",
        attachments: at([
          ["Barrel", "OWC Marksman"],
          ["Laser", "OWC Laser - Tactical"],
          ["Underbarrel", "Operator Foregrip"],
          ["Rear Grip", "Granulated Grip Tape"],
          ["Ammunition", "Extended Mag A"],
        ]),
        notes: "Flat recoil, fast enough to swing with. This is the one if you only build one AR.",
        createdAt: new Date(now - 17 * DAY),
      },
      {
        userId: id("Yurei"),
        name: "Quiet hands",
        weapon: "Locus",
        weaponClass: "SNIPER",
        mode: "BR",
        attachments: at([
          ["Muzzle", "OWC Light Suppressor"],
          ["Optic", "4.0x Flip Scope"],
          ["Stock", "YKM Combat Stock"],
          ["Laser", "OWC Laser - Tactical"],
          ["Rear Grip", "Stippled Grip Tape"],
        ]),
        notes: "Shoot, slide, relocate. The flip scope saves you when they push the ridge.",
        createdAt: new Date(now - 13 * DAY),
      },
      {
        userId: id("vantaa"),
        name: "Hill sitter",
        weapon: "M13",
        weaponClass: "AR",
        mode: "MP",
        attachments: at([
          ["Barrel", "RTC Heavy Long Barrel"],
          ["Stock", "RTC Steady Stock"],
          ["Underbarrel", "Strike Foregrip"],
          ["Ammunition", "Large Extended Mag B"],
        ]),
        notes: "You're not moving, so stop paying for mobility. Big mag, no flinch.",
        createdAt: new Date(now - 11 * DAY),
      },
      {
        userId: id("Dredge"),
        name: "Passenger seat",
        weapon: "RPD",
        weaponClass: "LMG",
        mode: "BR",
        attachments: at([
          ["Muzzle", "Tactical Suppressor"],
          ["Barrel", "MIP Light Barrel (Short)"],
          ["Optic", "3x Tactical Scope 1"],
          ["Perk", "Sleight of Hand"],
          ["Rear Grip", "Rubberized Grip Tape"],
        ]),
        notes: "For whoever isn't driving. Shreds vehicles, reloads before the next one.",
        createdAt: new Date(now - 8 * DAY),
      },
      {
        userId: id("Muramasa"),
        name: "Round winner",
        weapon: "DL Q33",
        weaponClass: "SNIPER",
        mode: "MP",
        attachments: at([
          ["Barrel", "MIP Light Barrel (Short)"],
          ["Stock", "YKM Combat Stock"],
          ["Laser", "OWC Laser - Tactical"],
          ["Perk", "FMJ"],
          ["Rear Grip", "Stippled Grip Tape"],
        ]),
        notes: "Search only. Quick to scope, and FMJ keeps the wallbang on Firing Range.",
        createdAt: new Date(now - 6 * DAY),
      },
      {
        userId: id("Tombstone"),
        name: "Stairwell",
        weapon: "KRM-262",
        weaponClass: "SHOTGUN",
        mode: "BR",
        attachments: at([
          ["Muzzle", "Monolithic Suppressor"],
          ["Stock", "No Stock"],
          ["Laser", "RTC Laser 1mW"],
          ["Perk", "Sleight of Hand"],
        ]),
        notes: "Hot drops only. Find a building, stay in the building.",
        createdAt: new Date(now - 4 * DAY),
      },
      {
        userId: id("Kestrel"),
        name: "Long look",
        weapon: "SP-R 208",
        weaponClass: "MARKSMAN",
        mode: "BR",
        attachments: at([
          ["Muzzle", "Monolithic Suppressor"],
          ["Barrel", "OWC Ranger"],
          ["Optic", "3x Tactical Scope 1"],
          ["Laser", "MIP Laser 5mW"],
          ["Rear Grip", "Granulated Grip Tape"],
        ]),
        notes: "Scouting gun. Ping first, shoot second.",
        createdAt: new Date(now - 2 * DAY),
      },
    ])
    .returning({ id: loadouts.id });

  await tx.insert(loadoutSalutes).values(
    builds.flatMap((b, i) =>
      people
        .filter((_, p) => (p * 7 + i * 5) % 11 < 7 - (i % 6))
        .map((p) => ({ loadoutId: b.id, userId: p.id })),
    ),
  );

  const evening = (days: number, hour: number) => {
    const d = new Date(now + days * DAY);
    d.setUTCHours(hour, 0, 0, 0);
    return d;
  };

  const booked = await tx
    .insert(scrims)
    .values([
      {
        hostId: id("Hexley"),
        title: "Hardpoint and Search block",
        kind: "SCRIM",
        mode: "MP",
        opponent: "Paper Tigers",
        format: "Best of 5, 2026 map pool",
        slots: 5,
        startsAt: evening(2, 19),
        notes: "Lobby opens 15 minutes early. We run Summit and Hacienda first, so know your rotations.",
      },
      {
        hostId: id("Dredge"),
        title: "Verdansk drop practice",
        kind: "PRACTICE",
        mode: "BR",
        format: "4 matches, squads, classless",
        slots: 8,
        startsAt: evening(4, 20),
        notes: "Two squads, same drop. We're learning Dam and Storage Town until nobody has to ask.",
      },
      {
        hostId: id("Kurogane"),
        title: "Winter Open, round one",
        kind: "TOURNAMENT",
        mode: "MP",
        opponent: "Ninth Gate",
        format: "Best of 5, double elimination",
        slots: 5,
        startsAt: evening(7, 18),
        notes: "T1 starts. T2 stays warm in the lobby.",
      },
      {
        hostId: id("Hexley"),
        title: "Open tryouts",
        kind: "TRYOUT",
        mode: "MP",
        format: "Three maps, mixed teams",
        slots: 12,
        startsAt: evening(11, 18),
        notes: "Anyone on trial should be here. We're watching comms as much as kills.",
      },
      {
        hostId: id("Hexley"),
        title: "Weeknight scrim",
        kind: "SCRIM",
        mode: "MP",
        opponent: "Low Orbit",
        format: "Best of 5",
        slots: 5,
        startsAt: evening(-4, 19),
        ourScore: 3,
        theirScore: 1,
      },
      {
        hostId: id("Kurogane"),
        title: "Control night",
        kind: "SCRIM",
        mode: "MP",
        opponent: "Cold Harbor",
        format: "Best of 5",
        slots: 5,
        startsAt: evening(-9, 20),
        ourScore: 2,
        theirScore: 3,
      },
      {
        hostId: id("Yurei"),
        title: "Squad league, week two",
        kind: "TOURNAMENT",
        mode: "BR",
        opponent: "Glass Compass",
        format: "Points over 6 matches",
        slots: 4,
        startsAt: evening(-13, 19),
        ourScore: 62,
        theirScore: 48,
      },
    ])
    .returning({ id: scrims.id });

  const lineups: string[][] = [
    ["Hexley", "Kurogane", "vantaa", "OniZuka"],
    ["Dredge", "Yurei", "Kestrel", "Ashfall", "Tombstone"],
    ["Kurogane", "Hexley", "vantaa"],
    ["LowTide", "Muramasa", "Sable"],
    ["Hexley", "Kurogane", "vantaa", "reqz", "Sable"],
    ["Kurogane", "Hexley", "OniZuka", "reqz", "vantaa"],
    ["Yurei", "Dredge", "Kestrel", "Tombstone"],
  ];
  await tx
    .insert(scrimRsvps)
    .values(
      lineups.flatMap((names, i) =>
        names.map((n) => ({ scrimId: booked[i].id, userId: id(n) })),
      ),
    );

  const settled = (
    challenger: string,
    opponent: string,
    rules: string,
    map: string,
    stake: number,
    score: [number, number],
    daysAgo: number,
    message: string | null = null,
  ) => ({
    challengerId: id(challenger),
    opponentId: id(opponent),
    rules,
    map,
    stake,
    message,
    status: "SETTLED" as const,
    challengerScore: score[0],
    opponentScore: score[1],
    winnerId: id(score[0] > score[1] ? challenger : opponent),
    reportedById: id(challenger),
    createdAt: new Date(now - (daysAgo + 1) * DAY),
    settledAt: new Date(now - daysAgo * DAY),
  });

  await tx.insert(duels).values([
    {
      challengerId: id("Muramasa"),
      opponentId: id("Yurei"),
      rules: "Snipers only",
      map: "Killhouse",
      stake: 50,
      message: "You've had the sniper crown long enough.",
      status: "ACCEPTED" as const,
      createdAt: new Date(now - 8 * HOUR),
    },
    {
      challengerId: id("LowTide"),
      opponentId: id("reqz"),
      rules: "SMGs only",
      map: "Shipment",
      stake: 10,
      message: "Teach me.",
      status: "PENDING" as const,
      createdAt: new Date(now - 20 * HOUR),
    },
    settled("Kurogane", "reqz", "SMGs only", "Shipment", 50, [20, 14], 2, "Your map. My rules."),
    settled("Yurei", "Muramasa", "Snipers only", "Crossfire", 25, [10, 8], 5),
    settled("Tombstone", "Dredge", "BR kill race", "Rebirth Island", 25, [11, 9], 9),
    settled("OniZuka", "Sable", "Any weapon", "Raid", 25, [16, 20], 12),
    settled("Kestrel", "Yurei", "Snipers only", "Nuketown", 10, [6, 10], 18),
  ]);
}
