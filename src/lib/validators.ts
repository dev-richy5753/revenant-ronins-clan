import { z } from "zod";
import {
  BR_MAPS,
  BR_MODES,
  CODM_RANKS,
  DUEL_MAPS,
  DUEL_RULES,
  DUEL_STAKES,
  MAX_ATTACHMENTS,
  MP_MAPS,
  MP_MODES,
  SLOTS,
  WEAPON_CLASSES,
  type Slot,
  type WeaponClass,
} from "./codm";
import { MOTIFS, MOTIF_KEYS, RING_KEYS } from "./crest";

const oneOf = <T extends string>(values: readonly T[], message: string) =>
  z.string().refine((v): v is T => (values as readonly string[]).includes(v), message);

/** Trims, and turns an empty string into null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .nullish()
    .transform((v) => (v ? v : null));

const count = (max: number, label: string) =>
  z
    .number({ error: `Enter ${label}.` })
    .int("Whole numbers only.")
    .min(0, "Can't be negative.")
    .max(max, `That's over ${max}. Check the number.`);

const mode = z.enum(["MP", "BR"], { error: "Pick a mode." });

/* -------------------------------------------------------------- Accounts */

export const username = z
  .string()
  .trim()
  .min(3, "At least 3 characters.")
  .max(16, "16 characters at most.")
  .regex(/^[A-Za-z0-9_]+$/, "Letters, numbers and underscores only.");

const password = z
  .string()
  .min(5, "At least 5 characters.")
  .max(200, "That's too long.");

export const crest = z
  .object({
    motif: oneOf(MOTIF_KEYS, "Pick a motif."),
    ring: oneOf(RING_KEYS, "Pick a ring."),
    count: z.number().int(),
  })
  .refine(
    (c) => c.count >= MOTIFS[c.motif].min && c.count <= MOTIFS[c.motif].max,
    { message: "That motif can't repeat that many times.", path: ["count"] },
  );

export const registerInput = z.object({ username, password, main: mode, crest });

export const loginInput = z.object({
  username: z.string().trim().min(1, "Enter your username."),
  password: z.string().min(1, "Enter your password."),
});

export const profileInput = z.object({
  ign: optionalText(24),
  main: mode,
  playRole: optionalText(24),
  codmRank: oneOf(
    CODM_RANKS.map((r) => r.name),
    "Pick a rank.",
  ).nullable(),
  weapon: optionalText(32),
  codmUid: optionalText(24).refine((v) => !v || /^\d{5,24}$/.test(v), {
    message: "A UID is all numbers. Copy it from your in-game profile.",
  }),
  bio: optionalText(240),
  crest,
});

export const passwordInput = z.object({
  current: z.string().min(1, "Enter your current password."),
  next: password,
});

export const deleteAccountInput = z.object({
  password: z.string().min(1, "Enter your password to confirm."),
});

/* --------------------------------------------------------------- Matches */

export const matchInput = z
  .object({
    mode,
    gameMode: z.string(),
    map: z.string(),
    kind: z.enum(["RANKED", "SCRIM", "TOURNAMENT"], { error: "Pick a match type." }),
    won: z.boolean(),
    placement: z
      .number()
      .int("Whole numbers only.")
      .min(1, "Placement starts at 1.")
      .max(100, "100 is the lowest placement.")
      .nullable(),
    kills: count(200, "your kills"),
    deaths: count(200, "your deaths"),
    assists: count(200, "your assists"),
    mvp: z.boolean(),
    notes: optionalText(280),
    playedAt: z.iso.datetime({ offset: true, error: "Pick when you played." }),
  })
  .superRefine((m, ctx) => {
    const modes: readonly string[] = m.mode === "MP" ? MP_MODES : BR_MODES;
    const maps: readonly string[] = m.mode === "MP" ? MP_MAPS : BR_MAPS;
    const fail = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (!modes.includes(m.gameMode)) fail("gameMode", "Pick a game mode.");
    if (!maps.includes(m.map)) fail("map", "Pick a map.");
    if (m.mode === "BR" && m.placement === null) fail("placement", "Enter your placement.");
    if (new Date(m.playedAt).getTime() > Date.now() + 10 * 60_000) {
      fail("playedAt", "That's in the future.");
    }
  });

export type MatchInput = z.infer<typeof matchInput>;

/* -------------------------------------------------------------- Loadouts */

const classValues = WEAPON_CLASSES.map((c) => c.value) as WeaponClass[];
const slotValues = SLOTS.map((s) => s.slot) as Slot[];

export const loadoutInput = z.object({
  name: z.string().trim().min(2, "Name the build.").max(40, "40 characters at most."),
  weapon: z.string().trim().min(1, "Which weapon?").max(32, "32 characters at most."),
  weaponClass: oneOf(classValues, "Pick a weapon class."),
  mode,
  attachments: z
    .array(
      z.object({
        slot: oneOf(slotValues, "Unknown slot."),
        name: z.string().trim().min(1, "Name the attachment.").max(48, "Too long."),
      }),
    )
    .min(1, "Add at least one attachment.")
    .max(MAX_ATTACHMENTS, `Gunsmith allows ${MAX_ATTACHMENTS} attachments.`)
    .refine((list) => new Set(list.map((a) => a.slot)).size === list.length, {
      message: "One attachment per slot.",
    }),
  notes: optionalText(400),
});

/* ---------------------------------------------------------------- Scrims */

export const scrimInput = z
  .object({
    title: z.string().trim().min(3, "Give it a title.").max(60, "60 characters at most."),
    kind: z.enum(["SCRIM", "TOURNAMENT", "PRACTICE", "TRYOUT"], { error: "Pick a type." }),
    mode,
    opponent: optionalText(40),
    format: optionalText(80),
    slots: z
      .number({ error: "How many spots?" })
      .int()
      .min(1, "At least 1 spot.")
      .max(50, "50 spots at most."),
    startsAt: z.iso.datetime({ offset: true, error: "Pick a date and time." }),
    notes: optionalText(500),
    ourScore: count(99, "our score").nullable(),
    theirScore: count(99, "their score").nullable(),
  })
  .refine((s) => (s.ourScore === null) === (s.theirScore === null), {
    message: "Enter both scores, or leave both empty.",
    path: ["ourScore"],
  });

/* ----------------------------------------------------------------- Duels */

export const duelInput = z.object({
  opponentId: z.number({ error: "Pick an opponent." }).int().positive(),
  rules: oneOf(
    DUEL_RULES.map((r) => r.value),
    "Pick the rules.",
  ),
  map: oneOf(DUEL_MAPS, "Pick a map."),
  stake: z
    .number()
    .refine((n) => (DUEL_STAKES as readonly number[]).includes(n), "Pick a stake."),
  message: optionalText(160),
});

export const duelEditInput = duelInput.omit({ opponentId: true });

export const duelAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept") }),
  z.object({ action: z.literal("decline") }),
  z.object({ action: z.literal("confirm") }),
  z.object({ action: z.literal("dispute") }),
  z.object({
    action: z.literal("report"),
    challengerScore: count(200, "the challenger's score"),
    opponentScore: count(200, "the opponent's score"),
  }),
]);

/* --------------------------------------------------------------- Command */

export const memberInput = z.object({
  tier: z.enum(["T1", "T2", "TRIAL"]).optional(),
  role: z.enum(["leader", "officer", "member"]).optional(),
});

export const clanInput = z.object({
  motto: z.string().trim().min(3, "Say something.").max(120, "120 characters at most."),
  about: z.string().trim().min(20, "At least a sentence.").max(900, "900 characters at most."),
  recruiting: z.boolean(),
  requirements: z
    .string()
    .trim()
    .min(3, "List at least one.")
    .max(900, "900 characters at most."),
  discordUrl: optionalText(200).refine((v) => !v || /^https:\/\/\S+$/.test(v), {
    message: "Paste the full link, starting with https://",
  }),
});

/* ---------------------------------------------------------------- Admin */

const avatar = z
  .string()
  .max(400_000, "That picture is too big. Use a small square image.")
  .refine((v) => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v), {
    message: "Use a PNG, JPEG or WebP picture.",
  })
  .nullish()
  .transform((v) => (v ? v : null));

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("That doesn't look like an email address.")
  .max(160, "That's too long.");

export const registerInputV2 = registerInput.extend({
  email: email.nullish().transform((v) => (v ? v : null)),
  confirm: z.string().min(1, "Type the password again."),
  playRole: optionalText(24),
  codmRank: z.string().nullish().transform((v) => (v ? v : null)),
  codmUid: optionalText(24).refine((v) => !v || /^\d{5,24}$/.test(v), {
    message: "A UID is all numbers. Copy it from your in-game profile.",
  }),
  bio: optionalText(240),
}).refine((r) => r.password === r.confirm, {
  message: "Those passwords don't match.",
  path: ["confirm"],
});

export const profileInputV2 = profileInput.extend({ avatar });

export const adminLoginInput = z.object({
  username: z.string().trim().min(1, "Enter the administrator username."),
  password: z.string().min(1, "Enter the administrator password."),
});

export const adminPasswordInput = z.object({
  current: z.string().min(1, "Enter your current password."),
  next: password,
});

export const adminCreateMemberInput = z.object({
  username,
  email: email.nullish().transform((v) => (v ? v : null)),
  main: mode,
  tier: z.enum(["T1", "T2", "TRIAL"]),
  role: z.enum(["leader", "officer", "member"]),
  status: z.enum(["ACTIVE", "PENDING", "SUSPENDED"]),
  playRole: optionalText(24),
  bio: optionalText(240),
});

export const adminMemberInput = z.object({
  username: username.optional(),
  email: email.nullish().transform((v) => (v ? v : null)).optional(),
  ign: optionalText(24).optional(),
  main: mode.optional(),
  tier: z.enum(["T1", "T2", "TRIAL"]).optional(),
  role: z.enum(["leader", "officer", "member"]).optional(),
  playRole: optionalText(24).optional(),
  codmRank: z.string().nullish().transform((v) => (v ? v : null)).optional(),
  weapon: optionalText(32).optional(),
  codmUid: optionalText(24).optional(),
  bio: optionalText(240).optional(),
  adminNote: optionalText(240).optional(),
  avatar: avatar.optional(),
});

export const adminActionInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve") }),
  z.object({ action: z.literal("reject"), reason: optionalText(160) }),
  z.object({ action: z.literal("suspend"), reason: optionalText(160) }),
  z.object({ action: z.literal("reactivate"), reason: optionalText(160) }),
  z.object({ action: z.literal("kick"), reason: optionalText(160) }),
  z.object({ action: z.literal("reinstate") }),
  z.object({ action: z.literal("ban"), reason: optionalText(160) }),
  z.object({ action: z.literal("unban"), reason: optionalText(160) }),
  z.object({ action: z.literal("promote") }),
  z.object({ action: z.literal("demote") }),
  z.object({
    action: z.literal("points"),
    delta: z.number({ error: "How many points?" }).int().min(-100000).max(100000),
    reason: optionalText(160),
  }),
  z.object({
    action: z.literal("rank"),
    rank: z
      .number({ error: "Which position?" })
      .int()
      .min(1, "Position 1 is the top.")
      .max(999, "That's too far down.")
      .nullable(),
  }),
]);

export const adminLeaderboardInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reset-adjustments") }),
  z.object({ action: z.literal("reset-overrides") }),
]);

export const adminScrimInput = scrimInput.extend({
  duration: z
    .number()
    .int()
    .min(15, "At least 15 minutes.")
    .max(720, "That's over 12 hours.")
    .nullish()
    .transform((v) => v ?? null),
  location: optionalText(120),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED"]).default("SCHEDULED"),
});

export const adminRosterInput = z.object({
  userIds: z.array(z.number().int().positive()).max(50, "That's too many to assign at once."),
});

export const announcementInput = z.object({
  title: z.string().trim().min(3, "Give it a title.").max(80, "80 characters at most."),
  body: z.string().trim().min(3, "Say something.").max(600, "600 characters at most."),
  pinned: z.boolean(),
});

export const adminClanInput = clanInput.extend({
  intro: optionalText(320),
  promoTitle: optionalText(80),
  promoBody: optionalText(400),
  promoCta: optionalText(40),
  promoHref: optionalText(120).refine((v) => !v || /^(\/|https:\/\/)\S+$/.test(v), {
    message: "Use a path like /join, or a full https:// link.",
  }),
  heroImage: z
    .string()
    .max(4000, "That's too long.")
    .nullish()
    .transform((v) => (v ? v : null)),
  featured: z.array(z.string().trim().min(1)).max(12, "Twelve banners at most."),
  statsOverride: z
    .object({
      total: z.number().int().min(0).max(999999).nullish(),
      t1: z.number().int().min(0).max(999999).nullish(),
      mp: z.number().int().min(0).max(999999).nullish(),
      br: z.number().int().min(0).max(999999).nullish(),
      wins: z.number().int().min(0).max(999999).nullish(),
      losses: z.number().int().min(0).max(999999).nullish(),
    })
    .nullish()
    .transform((v) => v ?? null),
});

export const moderateInput = z.object({
  type: z.enum(["match", "loadout", "scrim", "duel", "announcement"]),
  id: z.number().int().positive(),
});

export const adminMatchInput = matchInput.extend({
  userId: z.number({ error: "Whose match is it?" }).int().positive(),
});
