import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import type {
  AdminRole,
  DuelStatus,
  MatchKind,
  MemberStatus,
  Mode,
  Role,
  ScrimKind,
  ScrimStatus,
  Slot,
  Tier,
  WeaponClass,
} from "../lib/codm";
import type { Motif, Ring } from "../lib/crest";

export type Attachment = { slot: Slot; name: string };

/** Landing page statistics the administrator can override by hand. */
export type StatsOverride = {
  total?: number | null;
  t1?: number | null;
  mp?: number | null;
  br?: number | null;
  wins?: number | null;
  losses?: number | null;
};

const stamp = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 16 }).notNull(),
  /** Lower-cased username, so "Kage" and "kage" are the same account. */
  usernameKey: varchar("username_key", { length: 16 }).notNull().unique(),
  /** Null for sample fighters, which nobody can sign in to. */
  passwordHash: text("password_hash"),
  email: varchar("email", { length: 160 }).unique(),
  ign: varchar("ign", { length: 24 }),
  role: varchar("role", { length: 10 }).$type<Role>().notNull().default("member"),
  tier: varchar("tier", { length: 6 }).$type<Tier>().notNull().default("TRIAL"),
  main: varchar("main", { length: 2 }).$type<Mode>().notNull().default("MP"),
  playRole: varchar("play_role", { length: 24 }),
  codmRank: varchar("codm_rank", { length: 16 }),
  weapon: varchar("weapon", { length: 32 }),
  codmUid: varchar("codm_uid", { length: 24 }),
  bio: varchar("bio", { length: 240 }),
  /** Small square portrait, stored as a data URL. */
  avatar: text("avatar"),
  crestMotif: varchar("crest_motif", { length: 12 }).$type<Motif>().notNull(),
  crestRing: varchar("crest_ring", { length: 12 }).$type<Ring>().notNull(),
  crestCount: integer("crest_count").notNull(),
  isSample: boolean("is_sample").notNull().default(false),
  /** PENDING until the clan approves it. BANNED can't sign in at all. */
  status: varchar("status", { length: 10 }).$type<MemberStatus>().notNull().default("ACTIVE"),
  /** False once kicked: the account stays, the membership doesn't. */
  isMember: boolean("is_member").notNull().default(true),
  /** Points an administrator added or took away by hand. */
  rrAdjust: integer("rr_adjust").notNull().default(0),
  /** Pins a fighter to a place on the leaderboard, ahead of their rating. */
  rankOverride: integer("rank_override"),
  adminNote: varchar("admin_note", { length: 240 }),
  createdAt: stamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 of the cookie token. The raw token is never stored. */
    id: text("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    isGuest: boolean("is_guest").notNull().default(false),
    expiresAt: stamp("expires_at").notNull(),
    createdAt: stamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 24 }).notNull(),
  usernameKey: varchar("username_key", { length: 24 }).notNull().unique(),
  /** Also accepted at the admin door, so one address works everywhere. */
  email: varchar("email", { length: 160 }),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 10 }).$type<AdminRole>().notNull().default("admin"),
  createdAt: stamp("created_at").notNull().defaultNow(),
  lastSeenAt: stamp("last_seen_at"),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: text("id").primaryKey(),
    adminId: integer("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    isGuest: boolean("is_guest").notNull().default(false),
    expiresAt: stamp("expires_at").notNull(),
    createdAt: stamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("admin_sessions_admin_idx").on(t.adminId)],
);

export const activityLog = pgTable(
  "activity_log",
  {
    id: serial("id").primaryKey(),
    adminName: varchar("admin_name", { length: 24 }).notNull(),
    action: varchar("action", { length: 40 }).notNull(),
    target: varchar("target", { length: 80 }),
    detail: varchar("detail", { length: 240 }),
    createdAt: stamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("activity_created_idx").on(t.createdAt)],
);

export const announcements = pgTable(
  "announcements",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 80 }).notNull(),
    body: varchar("body", { length: 600 }).notNull(),
    pinned: boolean("pinned").notNull().default(false),
    createdBy: varchar("created_by", { length: 24 }),
    publishedAt: stamp("published_at").notNull().defaultNow(),
  },
  (t) => [index("announcements_published_idx").on(t.publishedAt)],
);

export const matches = pgTable(
  "matches",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: varchar("mode", { length: 2 }).$type<Mode>().notNull(),
    gameMode: varchar("game_mode", { length: 24 }).notNull(),
    map: varchar("map", { length: 32 }).notNull(),
    kind: varchar("kind", { length: 12 }).$type<MatchKind>().notNull(),
    won: boolean("won").notNull(),
    /** Battle Royale only. */
    placement: integer("placement"),
    kills: integer("kills").notNull(),
    deaths: integer("deaths").notNull(),
    assists: integer("assists").notNull(),
    mvp: boolean("mvp").notNull().default(false),
    /** RR earned, computed on the server when the match is saved. */
    points: integer("points").notNull(),
    notes: varchar("notes", { length: 280 }),
    playedAt: stamp("played_at").notNull(),
    createdAt: stamp("created_at").notNull().defaultNow(),
    updatedAt: stamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("matches_user_played_idx").on(t.userId, t.playedAt),
    index("matches_played_idx").on(t.playedAt),
  ],
);

export const loadouts = pgTable(
  "loadouts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 40 }).notNull(),
    weapon: varchar("weapon", { length: 32 }).notNull(),
    weaponClass: varchar("weapon_class", { length: 10 })
      .$type<WeaponClass>()
      .notNull(),
    mode: varchar("mode", { length: 2 }).$type<Mode>().notNull(),
    attachments: jsonb("attachments").$type<Attachment[]>().notNull(),
    notes: varchar("notes", { length: 400 }),
    createdAt: stamp("created_at").notNull().defaultNow(),
    updatedAt: stamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("loadouts_user_idx").on(t.userId)],
);

export const loadoutSalutes = pgTable(
  "loadout_salutes",
  {
    loadoutId: integer("loadout_id")
      .notNull()
      .references(() => loadouts.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.loadoutId, t.userId] })],
);

export const scrims = pgTable(
  "scrims",
  {
    id: serial("id").primaryKey(),
    hostId: integer("host_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 60 }).notNull(),
    kind: varchar("kind", { length: 12 }).$type<ScrimKind>().notNull(),
    mode: varchar("mode", { length: 2 }).$type<Mode>().notNull(),
    opponent: varchar("opponent", { length: 40 }),
    format: varchar("format", { length: 80 }),
    /** Minutes the block is booked for. */
    duration: integer("duration"),
    /** Room code, server or Discord channel. */
    location: varchar("location", { length: 120 }),
    status: varchar("status", { length: 10 })
      .$type<ScrimStatus>()
      .notNull()
      .default("SCHEDULED"),
    slots: integer("slots").notNull(),
    startsAt: stamp("starts_at").notNull(),
    notes: varchar("notes", { length: 500 }),
    ourScore: integer("our_score"),
    theirScore: integer("their_score"),
    createdAt: stamp("created_at").notNull().defaultNow(),
    updatedAt: stamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("scrims_starts_idx").on(t.startsAt)],
);

export const scrimRsvps = pgTable(
  "scrim_rsvps",
  {
    scrimId: integer("scrim_id")
      .notNull()
      .references(() => scrims.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: stamp("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.scrimId, t.userId] })],
);

export const duels = pgTable(
  "duels",
  {
    id: serial("id").primaryKey(),
    challengerId: integer("challenger_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    opponentId: integer("opponent_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rules: varchar("rules", { length: 24 }).notNull(),
    map: varchar("map", { length: 32 }).notNull(),
    /** RR the loser hands to the winner. */
    stake: integer("stake").notNull(),
    message: varchar("message", { length: 160 }),
    status: varchar("status", { length: 10 })
      .$type<DuelStatus>()
      .notNull()
      .default("PENDING"),
    challengerScore: integer("challenger_score"),
    opponentScore: integer("opponent_score"),
    winnerId: integer("winner_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reportedById: integer("reported_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: stamp("created_at").notNull().defaultNow(),
    settledAt: stamp("settled_at"),
  },
  (t) => [
    index("duels_challenger_idx").on(t.challengerId),
    index("duels_opponent_idx").on(t.opponentId),
  ],
);

/** One row. Its presence also marks the database as already set up. */
export const clan = pgTable("clan", {
  id: integer("id").primaryKey().default(1),
  motto: varchar("motto", { length: 120 }).notNull(),
  about: varchar("about", { length: 900 }).notNull(),
  recruiting: boolean("recruiting").notNull().default(true),
  requirements: varchar("requirements", { length: 900 }).notNull(),
  discordUrl: varchar("discord_url", { length: 200 }),
  /* Landing page content, all optional: empty means use the defaults. */
  intro: varchar("intro", { length: 320 }),
  promoTitle: varchar("promo_title", { length: 80 }),
  promoBody: varchar("promo_body", { length: 400 }),
  promoCta: varchar("promo_cta", { length: 40 }),
  promoHref: varchar("promo_href", { length: 120 }),
  /** Any image path in /public, or a data URL. */
  heroImage: varchar("hero_image", { length: 4000 }),
  /** Usernames in the order they should hang as war banners. */
  featured: jsonb("featured").$type<string[]>(),
  statsOverride: jsonb("stats_override").$type<StatsOverride>(),
  /** Set once the owner account from the environment has been created. */
  ownerSeeded: boolean("owner_seeded").notNull().default(false),
  updatedAt: stamp("updated_at").notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Admin = typeof admins.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type Activity = typeof activityLog.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type Loadout = typeof loadouts.$inferSelect;
export type Scrim = typeof scrims.$inferSelect;
export type Duel = typeof duels.$inferSelect;
export type Clan = typeof clan.$inferSelect;
