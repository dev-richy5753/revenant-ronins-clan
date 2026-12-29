/**
 * Call of Duty: Mobile reference data used by forms, validation and the field
 * manual. Checked December 2026. Sources are linked from /intel.
 */

export type Mode = "MP" | "BR";
export type Tier = "T1" | "T2" | "TRIAL";
export type Role = "leader" | "officer" | "member";
export type MatchKind = "RANKED" | "SCRIM" | "TOURNAMENT";
export type ScrimKind = "SCRIM" | "TOURNAMENT" | "PRACTICE" | "TRYOUT";
export type DuelStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REPORTED"
  | "SETTLED"
  | "DECLINED";

export const MODE_NAME: Record<Mode, string> = {
  MP: "Multiplayer",
  BR: "Battle Royale",
};

export const TIER_NAME: Record<Tier, string> = {
  T1: "T1",
  T2: "T2",
  TRIAL: "Trial",
};

export const TIERS: Tier[] = ["T1", "T2", "TRIAL"];
export const ROLES: Role[] = ["leader", "officer", "member"];

export const ROLE_NAME: Record<Role, string> = {
  leader: "Leader",
  officer: "Officer",
  member: "Member",
};

export const SND = "Search & Destroy";

export const MP_MODES = [
  "Hardpoint",
  SND,
  "Control",
  "Domination",
  "Team Deathmatch",
  "Kill Confirmed",
] as const;

export const BR_MODES = ["Solo", "Duo", "Squad"] as const;

export const MP_MAPS = [
  "Summit",
  "Hacienda",
  "Combine",
  "Takeoff",
  "Arsenal",
  "Tunisia",
  "Firing Range",
  "Coastal",
  "Slums",
  "Meltdown",
  "Raid",
  "Standoff",
  "Crossroads Strike",
  "Apocalypse",
  "Crash",
  "Crossfire",
  "Express",
  "Highrise",
  "Hijacked",
  "Killhouse",
  "Kurohana Metropolis",
  "Nuketown",
  "Rust",
  "Scrapyard",
  "Shipment",
  "Shoot House",
  "Terminal",
  "Vacant",
] as const;

export const BR_MAPS = [
  "Isolated",
  "Blackout",
  "Krai",
  "Rebirth Island",
  "Verdansk",
] as const;

export const gameModesFor = (mode: Mode): readonly string[] =>
  mode === "MP" ? MP_MODES : BR_MODES;

export const mapsFor = (mode: Mode): readonly string[] =>
  mode === "MP" ? MP_MAPS : BR_MAPS;

export const MATCH_KINDS: { value: MatchKind; label: string }[] = [
  { value: "RANKED", label: "Ranked" },
  { value: "SCRIM", label: "Scrim" },
  { value: "TOURNAMENT", label: "Tournament" },
];

export const SCRIM_KINDS: { value: ScrimKind; label: string }[] = [
  { value: "SCRIM", label: "Scrim" },
  { value: "TOURNAMENT", label: "Tournament" },
  { value: "PRACTICE", label: "Practice" },
  { value: "TRYOUT", label: "Tryout" },
];

export const PLAY_ROLES: Record<Mode, readonly string[]> = {
  MP: ["Slayer", "Objective", "Anchor", "Support", "Flex", "Shot-caller"],
  BR: ["Fragger", "Sniper", "Scout", "Medic", "Driver", "Shot-caller"],
};

export const CODM_RANKS = [
  { name: "Rookie", from: 0 },
  { name: "Veteran", from: 1001 },
  { name: "Elite", from: 2001 },
  { name: "Pro", from: 3001 },
  { name: "Master", from: 4501 },
  { name: "Grandmaster", from: 6001 },
  { name: "Legendary", from: 8001 },
] as const;

/* ------------------------------------------------------------- Gunsmith */

export type WeaponClass =
  | "AR"
  | "SMG"
  | "SNIPER"
  | "LMG"
  | "SHOTGUN"
  | "MARKSMAN"
  | "PISTOL";

export const WEAPON_CLASSES: {
  value: WeaponClass;
  label: string;
  weapons: string[];
}[] = [
  {
    value: "AR",
    label: "Assault rifle",
    weapons: [
      "AK117",
      "AK-47",
      "BP50",
      "CR-56 AMAX",
      "DR-H",
      "EM2",
      "FR .556",
      "Grau 5.56",
      "ICR-1",
      "Kilo 141",
      "Krig 6",
      "LAG 53",
      "M13",
      "M4",
      "Oden",
      "Type 19",
    ],
  },
  {
    value: "SMG",
    label: "SMG",
    weapons: [
      "CBR4",
      "CX-9",
      "Fennec",
      "KSP 45",
      "MAC-10",
      "MX9",
      "OTs 9",
      "PDW-57",
      "PP19 Bizon",
      "QQ9",
      "QXR",
      "Switchblade X9",
      "USS 9",
      "VMP",
    ],
  },
  {
    value: "SNIPER",
    label: "Sniper",
    weapons: [
      "Arctic .50",
      "DL Q33",
      "HDR",
      "Koshka",
      "Locus",
      "LW3-Tundra",
      "Outlaw",
      "Rytec AMR",
      "SVD",
      "ZRG 20mm",
    ],
  },
  {
    value: "LMG",
    label: "LMG",
    weapons: [
      "Bruen MK9",
      "Chopper",
      "Hades",
      "Holger 26",
      "M4LMG",
      "MG42",
      "PKM",
      "RAAL MG",
      "RPD",
      "S36",
      "UL736",
    ],
  },
  {
    value: "SHOTGUN",
    label: "Shotgun",
    weapons: [
      "Argus",
      "BY15",
      "Echo",
      "HS0405",
      "HS2126",
      "JAK-12",
      "KRM-262",
      "R9-0",
      "Striker",
    ],
  },
  {
    value: "MARKSMAN",
    label: "Marksman",
    weapons: ["Kilo Bolt-Action", "LM-S", "MK2", "SKS", "SP-R 208", "Type 63"],
  },
  {
    value: "PISTOL",
    label: "Pistol",
    weapons: [".50 GS", "Dobvra", "J358", "L-CAR 9", "MW11", "Renetti"],
  },
];

export const weaponClassLabel = (value: string) =>
  WEAPON_CLASSES.find((c) => c.value === value)?.label ?? value;

export type Slot =
  | "Muzzle"
  | "Barrel"
  | "Optic"
  | "Stock"
  | "Perk"
  | "Laser"
  | "Underbarrel"
  | "Ammunition"
  | "Rear Grip";

export const MAX_ATTACHMENTS = 5;

export const SLOTS: { slot: Slot; does: string; options: string[] }[] = [
  {
    slot: "Muzzle",
    does: "Silences shots or steadies recoil",
    options: [
      "Monolithic Suppressor",
      "OWC Light Suppressor",
      "Tactical Suppressor",
      "OWC Light Compensator",
      "MIP Light Flash Guard",
    ],
  },
  {
    slot: "Barrel",
    does: "Range and recoil control",
    options: [
      "MIP Light Barrel (Short)",
      "MIP Extended Light Barrel",
      "OWC Marksman",
      "OWC Ranger",
      "RTC Heavy Long Barrel",
    ],
  },
  {
    slot: "Optic",
    does: "Red dots, holos and scopes",
    options: [
      "Red Dot Sight 1",
      "Holographic Sight",
      "Classic Red Dot Sight",
      "3x Tactical Scope 1",
      "4.0x Flip Scope",
    ],
  },
  {
    slot: "Stock",
    does: "Mobility against stability",
    options: [
      "No Stock",
      "MIP Strike Stock",
      "OWC Skeleton Stock",
      "RTC Steady Stock",
      "YKM Combat Stock",
    ],
  },
  {
    slot: "Perk",
    does: "Reload speed, penetration, damage effects",
    options: ["Sleight of Hand", "FMJ", "Wounding", "Long Shot", "Disable"],
  },
  {
    slot: "Laser",
    does: "Aim-down-sight speed and hip fire",
    options: [
      "OWC Laser - Tactical",
      "MIP Laser 5mW",
      "RTC Laser 1mW",
      "Aim Assist Laser",
    ],
  },
  {
    slot: "Underbarrel",
    does: "Recoil control or movement",
    options: [
      "Merc Foregrip",
      "Operator Foregrip",
      "Ranger Foregrip",
      "Strike Foregrip",
      "Tactical Foregrip A",
    ],
  },
  {
    slot: "Ammunition",
    does: "Bigger or faster magazines",
    options: [
      "Extended Mag A",
      "Extended Mag B",
      "Large Extended Mag B",
      "Fast Reload Mag",
    ],
  },
  {
    slot: "Rear Grip",
    does: "Sprint-to-fire and accuracy",
    options: [
      "Granulated Grip Tape",
      "Rubberized Grip Tape",
      "Stippled Grip Tape",
    ],
  },
];

/* ---------------------------------------------------------------- Duels */

export const DUEL_RULES = [
  { value: "Any weapon", note: "Bring what you like. First to 20." },
  { value: "Snipers only", note: "Bolt actions, no secondaries. First to 10." },
  { value: "Pistols only", note: "Sidearms and nerves. First to 15." },
  { value: "SMGs only", note: "Close quarters. First to 20." },
  { value: "BR kill race", note: "One Battle Royale match. Most kills wins." },
] as const;

export const DUEL_MAPS = [
  "Killhouse",
  "Shipment",
  "Rust",
  "Nuketown",
  "Crossfire",
  "Raid",
  "Isolated",
  "Rebirth Island",
  "Verdansk",
] as const;

export const DUEL_STAKES = [10, 25, 50, 100] as const;

/* --------------------------------------------------------- Field manual */

export const WORLDS_2026 = {
  order: ["Hardpoint", SND, "Control", "Hardpoint", SND],
  modes: [
    {
      name: "Hardpoint",
      rule: "First to 250",
      brief:
        "One rotating hill. Hold it alone to score. Teams win this on rotations: leave early, set the next hill, and let the other side run into you.",
      maps: ["Summit", "Hacienda", "Combine", "Takeoff", "Arsenal"],
    },
    {
      name: SND,
      rule: "First to 9 rounds",
      brief:
        "One life a round. Plant, defuse, or wipe them. First blood swings the round, so trade every death and never peek alone twice.",
      maps: ["Tunisia", "Firing Range", "Coastal", "Slums", "Meltdown"],
    },
    {
      name: "Control",
      rule: "First to 3 rounds",
      brief:
        "Attack two zones with a shared pool of lives. Spend lives to take ground, then stop spending them.",
      maps: ["Raid", "Standoff", "Crossroads Strike"],
    },
  ],
  roleCaps: [
    { role: "Assault rifle", cap: 3 },
    { role: "SMG", cap: 3 },
    { role: "LMG", cap: 1 },
    { role: "Shotgun", cap: 1 },
    { role: "Sniper", cap: 1 },
    { role: "Marksman", cap: 1 },
  ],
};

export const BR_MAP_NOTES = [
  {
    name: "Isolated",
    added: "Launch, 2019",
    size: "Large. 100 players, vehicles.",
    brief:
      "The original. Long rotations and open ground, so a car and a sniper cover most mistakes.",
  },
  {
    name: "Blackout",
    added: "September 2021",
    size: "Large. 100 players, vehicles.",
    brief:
      "The Black Ops 4 map, carried over. Nuketown and Hijacked are in it, and so is everyone who likes a hot drop.",
  },
  {
    name: "Krai",
    added: "November 2024",
    size: "Mid-size valley.",
    brief:
      "Everyone gets one redeploy. The keycard contract opens a bunker of high-tier loot and tells the lobby where you are.",
  },
  {
    name: "Rebirth Island",
    added: "April 2026",
    size: "Compact. No vehicles.",
    brief:
      "Replaced Alcatraz. You keep redeploying while a squadmate is alive, so staying alive is the job.",
  },
  {
    name: "Verdansk",
    added: "November 2026",
    size: "More than 15 named locations.",
    brief:
      "Superstore, Airport, Storage Town, Dam. Playable with classes or without, and you drop by parachute instead of wingsuit.",
  },
];

/* ---------------------------------------------------------------- Admin */

export type MemberStatus = "ACTIVE" | "PENDING" | "SUSPENDED" | "BANNED";

export const STATUSES: MemberStatus[] = ["ACTIVE", "PENDING", "SUSPENDED", "BANNED"];

export const STATUS_NAME: Record<MemberStatus, string> = {
  ACTIVE: "Active",
  PENDING: "Awaiting approval",
  SUSPENDED: "Suspended",
  BANNED: "Banned",
};

export type AdminRole = "owner" | "admin";

export type ScrimStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

export const SCRIM_STATUSES: ScrimStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED"];

export const SCRIM_STATUS_NAME: Record<ScrimStatus, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** Things an administrator can remove from the public site. */
export type ModerationTarget = "match" | "loadout" | "scrim" | "duel" | "announcement";

export const MODERATION_TARGETS: ModerationTarget[] = [
  "match",
  "loadout",
  "scrim",
  "duel",
  "announcement",
];
