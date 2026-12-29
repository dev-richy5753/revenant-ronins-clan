import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cache } from "react";
import { db } from "@/db";
import {
  clan,
  announcements,
  duels,
  loadoutSalutes,
  loadouts,
  matches,
  scrimRsvps,
  scrims,
  users,
} from "@/db/schema";
import { STATUSES, type MemberStatus, type Mode, type Tier, type WeaponClass } from "./codm";
import type { CrestSpec, Motif, Ring } from "./crest";
import { displayName } from "./format";

/** The public face of a member, small enough to pass to client components. */
export type Fighter = {
  id: number;
  username: string;
  name: string;
  tier: Tier;
  main: Mode;
  playRole: string | null;
  crest: CrestSpec;
  isSample: boolean;
};

const fighterColumns = {
  id: users.id,
  username: users.username,
  ign: users.ign,
  tier: users.tier,
  main: users.main,
  playRole: users.playRole,
  crestMotif: users.crestMotif,
  crestRing: users.crestRing,
  crestCount: users.crestCount,
  isSample: users.isSample,
};

type FighterRow = {
  id: number;
  username: string;
  ign: string | null;
  tier: Tier;
  main: Mode;
  playRole: string | null;
  crestMotif: Motif;
  crestRing: Ring;
  crestCount: number;
  isSample: boolean;
};

export const toFighter = (r: FighterRow): Fighter => ({
  id: r.id,
  username: r.username,
  name: displayName(r),
  tier: r.tier,
  main: r.main,
  playRole: r.playRole,
  crest: { motif: r.crestMotif, ring: r.crestRing, count: r.crestCount },
  isSample: r.isSample,
});

/* ----------------------------------------------------------- Leaderboard */

export type Span = "week" | "season" | "all";
export type SortKey = "rr" | "kd" | "win" | "kills";
/** W: win or 1st. T: Battle Royale top ten. L: everything else. */
export type FormMark = "W" | "T" | "L";

export type Standing = Fighter & {
  rank: number;
  /** A place pinned by an administrator, ahead of rating. */
  override: number | null;
  /** Points added or taken away by hand. */
  adjust: number;
  /** Places gained (+) or lost (-) over the last week. Null when new. */
  move: number | null;
  rr: number;
  played: number;
  wins: number;
  winRate: number;
  kills: number;
  deaths: number;
  assists: number;
  kd: number;
  form: FormMark[];
  qualified: boolean;
};

/** Ratio boards need a few games on record, or one lucky match tops them. */
export const MIN_MATCHES = 5;
const DAY = 86_400_000;

export function seasonStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

const spanStart = (span: Span) =>
  span === "week"
    ? new Date(Date.now() - 7 * DAY)
    : span === "season"
      ? seasonStart()
      : new Date(0);

type RawStanding = {
  id: number;
  rank_override: number | null;
  rr_adjust: number;
  username: string;
  ign: string | null;
  tier: Tier;
  main: Mode;
  play_role: string | null;
  crest_motif: Motif;
  crest_ring: Ring;
  crest_count: number;
  is_sample: boolean;
  rr: number;
  played: number;
  wins: number;
  kills: number;
  deaths: number;
  assists: number;
  form: FormMark[];
};

async function rawStandings(mode: Mode | null, from: Date, until: Date) {
  const byMode = mode ? sql`and mode = ${mode}` : sql``;
  const range = sql`and played_at >= ${from.toISOString()}::timestamptz and played_at < ${until.toISOString()}::timestamptz`;
  // Duel stakes only move the combined board: a 1v1 belongs to neither mode.
  const duelPoints = mode
    ? sql`0`
    : sql`coalesce((
        select sum(case when d.winner_id = u.id then d.stake else -d.stake end)
        from duels d
        where d.status = 'SETTLED'
          and (d.challenger_id = u.id or d.opponent_id = u.id)
          and d.settled_at >= ${from.toISOString()}::timestamptz
          and d.settled_at < ${until.toISOString()}::timestamptz
      ), 0)`;

  const result = await db.execute<RawStanding>(sql`
    select
      u.id, u.username, u.ign, u.tier, u.main, u.play_role,
      u.crest_motif, u.crest_ring, u.crest_count, u.is_sample,
      u.rank_override, u.rr_adjust,
      greatest(0, m.points + ${duelPoints} + u.rr_adjust)::int as rr,
      m.played, m.wins, m.kills, m.deaths, m.assists,
      coalesce(f.form, '{}') as form
    from users u
    join lateral (
      select
        coalesce(sum(points), 0)::int as points,
        count(*)::int as played,
        (count(*) filter (where won))::int as wins,
        coalesce(sum(kills), 0)::int as kills,
        coalesce(sum(deaths), 0)::int as deaths,
        coalesce(sum(assists), 0)::int as assists
      from matches
      where user_id = u.id ${byMode} ${range}
    ) m on m.played > 0 or u.rr_adjust <> 0
    left join lateral (
      select array_agg(recent.mark order by recent.played_at desc) as form
      from (
        select played_at,
          case
            when won then 'W'
            when mode = 'BR' and placement <= 10 then 'T'
            else 'L'
          end as mark
        from matches
        where user_id = u.id ${byMode} ${range}
        order by played_at desc
        limit 5
      ) recent
    ) f on true
    where u.status = 'ACTIVE' and u.is_member
  `);
  return result.rows;
}

function rankRows(rows: RawStanding[], sort: SortKey) {
  const kd = (r: RawStanding) => r.kills / Math.max(1, r.deaths);
  const win = (r: RawStanding) => r.wins / Math.max(1, r.played);
  const needsGames = sort === "kd" || sort === "win";
  const value = (r: RawStanding) =>
    sort === "kd" ? kd(r) : sort === "win" ? win(r) : sort === "kills" ? r.kills : r.rr;
  const qualified = (r: RawStanding) => !needsGames || r.played >= MIN_MATCHES;

  const pinned = (r: RawStanding) => r.rank_override ?? Number.MAX_SAFE_INTEGER;
  return [...rows].sort(
    (a, b) =>
      pinned(a) - pinned(b) ||
      Number(qualified(b)) - Number(qualified(a)) ||
      value(b) - value(a) ||
      b.rr - a.rr ||
      a.id - b.id,
  );
}

export async function getStandings(options: {
  mode?: Mode | null;
  span?: Span;
  sort?: SortKey;
}): Promise<Standing[]> {
  const mode = options.mode ?? null;
  const span = options.span ?? "season";
  const sort = options.sort ?? "rr";
  const now = new Date(Date.now() + DAY);
  const weekAgo = new Date(Date.now() - 7 * DAY);
  const from = spanStart(span);

  const [current, before] = await Promise.all([
    rawStandings(mode, from, now),
    // "This week" has no earlier version of itself to compare against.
    span === "week" || weekAgo <= from
      ? Promise.resolve([])
      : rawStandings(mode, from, weekAgo),
  ]);

  const previous = new Map(rankRows(before, sort).map((r, i) => [r.id, i + 1]));
  const needsGames = sort === "kd" || sort === "win";

  return rankRows(current, sort).map((r, i) => {
    const was = previous.get(r.id);
    return {
      id: r.id,
      username: r.username,
      name: displayName(r),
      tier: r.tier,
      main: r.main,
      playRole: r.play_role,
      crest: { motif: r.crest_motif, ring: r.crest_ring, count: r.crest_count },
      isSample: r.is_sample,
      override: r.rank_override,
      adjust: r.rr_adjust,
      rank: i + 1,
      move: was === undefined ? null : was - (i + 1),
      rr: r.rr,
      played: r.played,
      wins: r.wins,
      winRate: r.wins / Math.max(1, r.played),
      kills: r.kills,
      deaths: r.deaths,
      assists: r.assists,
      kd: r.kills / Math.max(1, r.deaths),
      form: r.form,
      qualified: !needsGames || r.played >= MIN_MATCHES,
    };
  });
}

/** Season board, or all-time when a new season hasn't filled up yet. */
export async function getHeadlineStandings() {
  const season = await getStandings({ span: "season" });
  if (season.length >= 3) return { rows: season, span: "season" as const };
  return { rows: await getStandings({ span: "all" }), span: "all" as const };
}

/** Winner of each finished month, newest first. */
export async function getChampions(limit = 6) {
  const result = await db.execute<{
    season: string;
    user_id: number;
    rr: number;
  }>(sql`
    with totals as (
      select date_trunc('month', played_at at time zone 'UTC') as season,
             user_id, sum(points)::int as rr
      from matches
      where played_at < ${seasonStart().toISOString()}::timestamptz
      group by 1, 2
    )
    select distinct on (season) to_char(season, 'YYYY-MM-DD') as season, user_id, rr
    from totals
    where rr > 0
    order by season desc, rr desc, user_id
    limit ${limit}
  `);
  if (result.rows.length === 0) return [];
  const people = await db
    .select(fighterColumns)
    .from(users)
    .where(inArray(users.id, result.rows.map((r) => r.user_id)));
  const byId = new Map(people.map((p) => [p.id, toFighter(p)]));
  return result.rows.flatMap((r) => {
    const fighter = byId.get(r.user_id);
    return fighter ? [{ season: new Date(`${r.season}T00:00:00Z`), rr: r.rr, fighter }] : [];
  });
}

/* ---------------------------------------------------------------- Clan */

export const getClan = cache(async () => {
  const [row] = await db.select().from(clan).limit(1);
  return row ?? null;
});

export const getClanNumbers = cache(async () => {
  const [[people], [played], record] = await Promise.all([
    db
      .select({
        total: count(),
        t1: sql<number>`(count(*) filter (where ${users.tier} = 'T1'))::int`,
        mp: sql<number>`(count(*) filter (where ${users.main} = 'MP'))::int`,
        br: sql<number>`(count(*) filter (where ${users.main} = 'BR'))::int`,
        samples: sql<number>`(count(*) filter (where ${users.isSample}))::int`,
      })
      .from(users)
      .where(and(eq(users.isMember, true), eq(users.status, "ACTIVE"))),
    db
      .select({ season: count() })
      .from(matches)
      .where(gte(matches.playedAt, seasonStart())),
    db
      .select({ ours: scrims.ourScore, theirs: scrims.theirScore })
      .from(scrims)
      .where(and(isNotNull(scrims.ourScore), isNotNull(scrims.theirScore))),
  ]);
  const wins = record.filter((r) => (r.ours ?? 0) > (r.theirs ?? 0)).length;
  const losses = record.filter((r) => (r.ours ?? 0) < (r.theirs ?? 0)).length;
  return { ...people, matchesThisSeason: played.season, wins, losses };
});

/* --------------------------------------------------------------- Roster */

export async function getRoster() {
  const rows = await db
    .select({
      ...fighterColumns,
      bio: users.bio,
      weapon: users.weapon,
      codmRank: users.codmRank,
      role: users.role,
      createdAt: users.createdAt,
      // Written as raw "users.id": in a one-table select Drizzle drops the table
      // name, and a bare "id" inside these subqueries would mean matches.id.
      rr: sql<number>`greatest(0,
        coalesce((select sum(m.points) from matches m where m.user_id = users.id), 0)
        + coalesce((select sum(case when d.winner_id = users.id then d.stake else -d.stake end)
            from duels d where d.status = 'SETTLED'
            and (d.challenger_id = users.id or d.opponent_id = users.id)), 0)
      )::int`,
    })
    .from(users)
    .where(and(eq(users.isMember, true), eq(users.status, "ACTIVE")))
    .orderBy(asc(users.id));
  return rows
    .map((r) => ({
      ...toFighter(r),
      bio: r.bio,
      weapon: r.weapon,
      codmRank: r.codmRank,
      role: r.role,
      createdAt: r.createdAt,
      rr: r.rr,
    }))
    .sort((a, b) => b.rr - a.rr);
}

export type RosterEntry = Awaited<ReturnType<typeof getRoster>>[number];

export async function getUserByName(name: string) {
  const key = name.trim().toLowerCase();
  const [row] = await db
    .select()
    .from(users)
    .where(or(eq(users.usernameKey, key), eq(users.email, key)))
    .limit(1);
  return row ?? null;
}

export async function searchFighters(term: string) {
  const pattern = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await db
    .select(fighterColumns)
    .from(users)
    .where(
      and(
        eq(users.isMember, true),
        eq(users.status, "ACTIVE"),
        or(ilike(users.username, pattern), ilike(users.ign, pattern)),
      ),
    )
    .orderBy(asc(users.usernameKey))
    .limit(8);
  return rows.map(toFighter);
}

export async function getOpponents(exceptId: number) {
  const rows = await db
    .select(fighterColumns)
    .from(users)
    .where(and(eq(users.isMember, true), eq(users.status, "ACTIVE")))
    .orderBy(asc(users.usernameKey));
  return rows.filter((r) => r.id !== exceptId).map(toFighter);
}

/* -------------------------------------------------------- Player profile */

export type Totals = {
  played: number;
  wins: number;
  topTens: number;
  kills: number;
  deaths: number;
  assists: number;
  mvps: number;
  bestKills: number;
  points: number;
};

const emptyTotals = (): Totals => ({
  played: 0,
  wins: 0,
  topTens: 0,
  kills: 0,
  deaths: 0,
  assists: 0,
  mvps: 0,
  bestKills: 0,
  points: 0,
});

export async function getPlayerRecord(userId: number) {
  const [log, settled, saluted, rsvps, champions] = await Promise.all([
    db
      .select()
      .from(matches)
      .where(eq(matches.userId, userId))
      .orderBy(asc(matches.playedAt), asc(matches.id)),
    db
      .select()
      .from(duels)
      .where(
        and(
          eq(duels.status, "SETTLED"),
          or(eq(duels.challengerId, userId), eq(duels.opponentId, userId)),
        ),
      ),
    db
      .select({ salutes: count(loadoutSalutes.userId) })
      .from(loadouts)
      .leftJoin(loadoutSalutes, eq(loadoutSalutes.loadoutId, loadouts.id))
      .where(eq(loadouts.userId, userId))
      .groupBy(loadouts.id),
    db.select({ n: count() }).from(scrimRsvps).where(eq(scrimRsvps.userId, userId)),
    getChampions(24),
  ]);

  const totals: Record<Mode, Totals> = { MP: emptyTotals(), BR: emptyTotals() };
  let streak = 0;
  let bestStreak = 0;
  let flawless = false;

  for (const m of log) {
    const t = totals[m.mode];
    t.played += 1;
    t.kills += m.kills;
    t.deaths += m.deaths;
    t.assists += m.assists;
    t.points += m.points;
    t.bestKills = Math.max(t.bestKills, m.kills);
    if (m.won) t.wins += 1;
    if (m.mvp) t.mvps += 1;
    if (m.mode === "BR" && (m.placement ?? 100) <= 10) t.topTens += 1;
    if (m.mode === "MP") {
      streak = m.won ? streak + 1 : 0;
      bestStreak = Math.max(bestStreak, streak);
      if (m.won && m.deaths === 0 && m.kills > 0) flawless = true;
    }
  }

  const duelWins = settled.filter((d) => d.winnerId === userId).length;
  const duelLosses = settled.length - duelWins;

  // Rating over time: matches and duels, in the order they happened.
  const events = [
    ...log.map((m) => ({ at: m.playedAt, delta: m.points })),
    ...settled.map((d) => ({
      at: d.settledAt ?? d.createdAt,
      delta: d.winnerId === userId ? d.stake : -d.stake,
    })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());
  let running = 0;
  const history = events.map((e) => {
    running += e.delta;
    return { at: e.at.toISOString(), rr: Math.max(0, running) };
  });

  return {
    totals,
    rr: Math.max(0, running),
    history,
    bestStreak,
    flawless,
    duelWins,
    duelLosses,
    topSalutes: saluted.reduce((max, s) => Math.max(max, s.salutes), 0),
    scrimCount: rsvps[0]?.n ?? 0,
    titles: champions.filter((c) => c.fighter.id === userId).length,
  };
}

export type PlayerRecord = Awaited<ReturnType<typeof getPlayerRecord>>;

/* -------------------------------------------------------------- Matches */

export const PAGE_SIZE = 20;

export async function getMatches(options: {
  userId?: number;
  mode?: Mode | null;
  page?: number;
  limit?: number;
}) {
  const limit = options.limit ?? PAGE_SIZE;
  const page = Math.max(1, options.page ?? 1);
  const where = and(
    options.userId ? eq(matches.userId, options.userId) : undefined,
    options.mode ? eq(matches.mode, options.mode) : undefined,
  );
  const [rows, [total]] = await Promise.all([
    db
      .select({ match: matches, player: fighterColumns })
      .from(matches)
      .innerJoin(users, eq(users.id, matches.userId))
      .where(where)
      .orderBy(desc(matches.playedAt), desc(matches.id))
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ n: count() }).from(matches).where(where),
  ]);
  return {
    rows: rows.map((r) => ({ ...r.match, player: toFighter(r.player) })),
    total: total.n,
    page,
    pages: Math.max(1, Math.ceil(total.n / limit)),
  };
}

export type MatchEntry = Awaited<ReturnType<typeof getMatches>>["rows"][number];

export async function getMatch(id: number) {
  const [row] = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
  return row ?? null;
}

/* ------------------------------------------------------------- Loadouts */

export async function getLoadouts(options: {
  id?: number;
  userId?: number;
  weaponClass?: WeaponClass | null;
  mode?: Mode | null;
  viewerId?: number;
}) {
  const viewer = options.viewerId ?? 0;
  const rows = await db
    .select({
      loadout: loadouts,
      owner: fighterColumns,
      salutes: sql<number>`(select count(*) from loadout_salutes s where s.loadout_id = ${loadouts.id})::int`,
      saluted: sql<boolean>`exists (select 1 from loadout_salutes s where s.loadout_id = ${loadouts.id} and s.user_id = ${viewer})`,
    })
    .from(loadouts)
    .innerJoin(users, eq(users.id, loadouts.userId))
    .where(
      and(
        options.id ? eq(loadouts.id, options.id) : undefined,
        options.userId ? eq(loadouts.userId, options.userId) : undefined,
        options.weaponClass ? eq(loadouts.weaponClass, options.weaponClass) : undefined,
        options.mode ? eq(loadouts.mode, options.mode) : undefined,
      ),
    )
    .orderBy(
      sql`(select count(*) from loadout_salutes s where s.loadout_id = ${loadouts.id}) desc`,
      desc(loadouts.createdAt),
    )
    .limit(100);
  return rows.map((r) => ({
    ...r.loadout,
    owner: toFighter(r.owner),
    salutes: r.salutes,
    saluted: r.saluted,
  }));
}

export type LoadoutEntry = Awaited<ReturnType<typeof getLoadouts>>[number];

/* --------------------------------------------------------------- Scrims */

export async function getScrims(options: {
  id?: number;
  when?: "upcoming" | "past";
  userId?: number;
  limit?: number;
}) {
  // A scrim stays "upcoming" for two hours after it starts, while it's played.
  const cutoff = new Date(Date.now() - 2 * 3_600_000);
  const live = eq(scrims.status, "SCHEDULED");
  const cancelled = eq(scrims.status, "CANCELLED");
  const rows = await db
    .select({ scrim: scrims, host: fighterColumns })
    .from(scrims)
    .innerJoin(users, eq(users.id, scrims.hostId))
    .where(
      and(
        options.id ? eq(scrims.id, options.id) : undefined,
        options.when === "upcoming"
          ? and(
              ne(scrims.status, "COMPLETED"),
              or(cancelled, and(live, gte(scrims.startsAt, cutoff))),
            )
          : undefined,
        options.when === "past"
          ? and(ne(scrims.status, "CANCELLED"), lt(scrims.startsAt, cutoff))
          : undefined,
        options.userId
          ? sql`exists (select 1 from scrim_rsvps r where r.scrim_id = ${scrims.id} and r.user_id = ${options.userId})`
          : undefined,
      ),
    )
    .orderBy(options.when === "past" ? desc(scrims.startsAt) : asc(scrims.startsAt))
    .limit(options.limit ?? 50);

  const ids = rows.map((r) => r.scrim.id);
  const going = ids.length
    ? await db
        .select({ scrimId: scrimRsvps.scrimId, player: fighterColumns })
        .from(scrimRsvps)
        .innerJoin(users, eq(users.id, scrimRsvps.userId))
        .where(inArray(scrimRsvps.scrimId, ids))
        .orderBy(asc(scrimRsvps.createdAt))
    : [];

  return rows.map((r) => ({
    ...r.scrim,
    host: toFighter(r.host),
    going: going.filter((g) => g.scrimId === r.scrim.id).map((g) => toFighter(g.player)),
  }));
}

export type ScrimEntry = Awaited<ReturnType<typeof getScrims>>[number];

/* ---------------------------------------------------------------- Duels */

export async function getDuels(options: { id?: number; userId?: number; limit?: number }) {
  const challenger = alias(users, "challenger");
  const opponent = alias(users, "opponent");
  const pick = (t: typeof challenger | typeof opponent) => ({
    id: t.id,
    username: t.username,
    ign: t.ign,
    tier: t.tier,
    main: t.main,
    playRole: t.playRole,
    crestMotif: t.crestMotif,
    crestRing: t.crestRing,
    crestCount: t.crestCount,
    isSample: t.isSample,
  });
  const rows = await db
    .select({ duel: duels, challenger: pick(challenger), opponent: pick(opponent) })
    .from(duels)
    .innerJoin(challenger, eq(challenger.id, duels.challengerId))
    .innerJoin(opponent, eq(opponent.id, duels.opponentId))
    .where(
      and(
        options.id ? eq(duels.id, options.id) : undefined,
        options.userId
          ? or(eq(duels.challengerId, options.userId), eq(duels.opponentId, options.userId))
          : undefined,
      ),
    )
    .orderBy(desc(sql`coalesce(${duels.settledAt}, ${duels.createdAt})`), desc(duels.id))
    .limit(options.limit ?? 60);
  return rows.map((r) => ({
    ...r.duel,
    challenger: toFighter(r.challenger as FighterRow),
    opponent: toFighter(r.opponent as FighterRow),
  }));
}

export type DuelEntry = Awaited<ReturnType<typeof getDuels>>[number];

/* ---------------------------------------------------------------- Admin */

export async function getAnnouncements(limit = 6) {
  return db
    .select()
    .from(announcements)
    .orderBy(desc(announcements.pinned), desc(announcements.publishedAt))
    .limit(limit);
}

export type Overview = {
  members: number;
  active: number;
  pending: number;
  suspended: number;
  banned: number;
  kicked: number;
  t1: number;
  mp: number;
  br: number;
  matches: number;
  matchesThisSeason: number;
  scrims: number;
  upcoming: number;
  completed: number;
  cancelled: number;
  loadouts: number;
  duels: number;
  openDuels: number;
  announcements: number;
};

export async function getAdminOverview(): Promise<Overview> {
  const cutoff = new Date(Date.now() - 2 * 3_600_000);
  const season = seasonStart();
  const [[people], [matchRows], [scrimRows], [extras]] = await Promise.all([
    db
      .select({
        members: sql<number>`(count(*) filter (where is_member and status <> 'BANNED'))::int`,
        active: sql<number>`(count(*) filter (where status = 'ACTIVE' and is_member))::int`,
        pending: sql<number>`(count(*) filter (where status = 'PENDING'))::int`,
        suspended: sql<number>`(count(*) filter (where status = 'SUSPENDED'))::int`,
        banned: sql<number>`(count(*) filter (where status = 'BANNED'))::int`,
        kicked: sql<number>`(count(*) filter (where not is_member and status <> 'BANNED'))::int`,
        t1: sql<number>`(count(*) filter (where tier = 'T1' and is_member))::int`,
        mp: sql<number>`(count(*) filter (where main = 'MP' and is_member))::int`,
        br: sql<number>`(count(*) filter (where main = 'BR' and is_member))::int`,
      })
      .from(users),
    db
      .select({
        total: count(),
        season: sql<number>`(count(*) filter (where played_at >= ${season}))::int`,
      })
      .from(matches),
    db
      .select({
        total: count(),
        upcoming: sql<number>`(count(*) filter (where status = 'SCHEDULED' and starts_at >= ${cutoff}))::int`,
        completed: sql<number>`(count(*) filter (where status = 'COMPLETED'))::int`,
        cancelled: sql<number>`(count(*) filter (where status = 'CANCELLED'))::int`,
      })
      .from(scrims),
    db
      .select({
        loadouts: sql<number>`(select count(*) from loadouts)::int`,
        duels: sql<number>`(select count(*) from duels)::int`,
        openDuels: sql<number>`(select count(*) from duels where status in ('PENDING','ACCEPTED','REPORTED'))::int`,
        announcements: sql<number>`(select count(*) from announcements)::int`,
      })
      .from(users)
      .limit(1),
  ]);
  return {
    ...people,
    matches: matchRows.total,
    matchesThisSeason: matchRows.season,
    scrims: scrimRows.total,
    upcoming: scrimRows.upcoming,
    completed: scrimRows.completed,
    cancelled: scrimRows.cancelled,
    ...extras,
  };
}

/** Recent public content an administrator might need to moderate. */
export async function getModerationQueue(limit = 8) {
  const challenger = alias(users, "challenger_m");
  const opponent = alias(users, "opponent_m");
  const [recentMatches, recentLoadouts, recentScrims, recentDuels] = await Promise.all([
    db
      .select({
        id: matches.id,
        what: matches.map,
        detail: matches.points,
        at: matches.createdAt,
        who: users.ign,
        username: users.username,
      })
      .from(matches)
      .innerJoin(users, eq(users.id, matches.userId))
      .orderBy(desc(matches.createdAt), desc(matches.id))
      .limit(limit),
    db
      .select({
        id: loadouts.id,
        what: loadouts.name,
        detail: loadouts.weapon,
        at: loadouts.createdAt,
        who: users.ign,
        username: users.username,
      })
      .from(loadouts)
      .innerJoin(users, eq(users.id, loadouts.userId))
      .orderBy(desc(loadouts.createdAt), desc(loadouts.id))
      .limit(limit),
    db
      .select({
        id: scrims.id,
        what: scrims.title,
        detail: scrims.opponent,
        at: scrims.createdAt,
        who: users.ign,
        username: users.username,
      })
      .from(scrims)
      .innerJoin(users, eq(users.id, scrims.hostId))
      .orderBy(desc(scrims.createdAt), desc(scrims.id))
      .limit(limit),
    db
      .select({
        id: duels.id,
        what: duels.rules,
        detail: duels.stake,
        at: duels.createdAt,
        who: challenger.username,
        username: opponent.username,
      })
      .from(duels)
      .innerJoin(challenger, eq(challenger.id, duels.challengerId))
      .innerJoin(opponent, eq(opponent.id, duels.opponentId))
      .orderBy(desc(duels.createdAt), desc(duels.id))
      .limit(limit),
  ]);
  return { recentMatches, recentLoadouts, recentScrims, recentDuels };
}

export async function getAdminMembers(options: {
  q?: string;
  status?: string;
  membership?: string;
}) {
  const q = options.q?.trim() ?? "";
  const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const where = and(
    q
      ? or(ilike(users.username, pattern), ilike(users.ign, pattern), ilike(users.email, pattern))
      : undefined,
    STATUSES.includes(options.status as MemberStatus)
      ? eq(users.status, options.status as MemberStatus)
      : undefined,
    options.membership === "out" ? eq(users.isMember, false) : undefined,
    options.membership === "in" ? eq(users.isMember, true) : undefined,
  );
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      ign: users.ign,
      email: users.email,
      main: users.main,
      tier: users.tier,
      role: users.role,
      status: users.status,
      isMember: users.isMember,
      isSample: users.isSample,
      playRole: users.playRole,
      codmRank: users.codmRank,
      weapon: users.weapon,
      codmUid: users.codmUid,
      bio: users.bio,
      avatar: users.avatar,
      adminNote: users.adminNote,
      rrAdjust: users.rrAdjust,
      rankOverride: users.rankOverride,
      createdAt: users.createdAt,
      crestMotif: users.crestMotif,
      crestRing: users.crestRing,
      crestCount: users.crestCount,
      rr: sql<number>`greatest(0,
        coalesce((select sum(m.points) from matches m where m.user_id = users.id), 0)
        + coalesce((select sum(case when d.winner_id = users.id then d.stake else -d.stake end)
            from duels d where d.status = 'SETTLED'
            and (d.challenger_id = users.id or d.opponent_id = users.id)), 0)
        + users.rr_adjust)::int`,
      played: sql<number>`(select count(*) from matches m where m.user_id = users.id)::int`,
      wins: sql<number>`(select count(*) from matches m where m.user_id = users.id and m.won)::int`,
      kills: sql<number>`coalesce((select sum(m.kills) from matches m where m.user_id = users.id), 0)::int`,
      deaths: sql<number>`coalesce((select sum(m.deaths) from matches m where m.user_id = users.id), 0)::int`,
    })
    .from(users)
    .where(where)
    .orderBy(asc(users.status), asc(users.usernameKey))
    .limit(400);
  return {
    members: rows.map((r) => ({
      ...r,
      name: r.ign ?? r.username,
      crest: { motif: r.crestMotif, ring: r.crestRing, count: r.crestCount },
      kd: r.kills / Math.max(1, r.deaths),
    })),
  };
}

export type AdminMember = Awaited<ReturnType<typeof getAdminMembers>>["members"][number];

/** Recent matches across the clan, for the points and performance panel. */
export async function getAdminMatchHistory(limit = 40, userId?: number) {
  const rows = await db
    .select({ match: matches, name: users.ign, username: users.username })
    .from(matches)
    .innerJoin(users, eq(users.id, matches.userId))
    .where(userId ? eq(matches.userId, userId) : undefined)
    .orderBy(desc(matches.playedAt), desc(matches.id))
    .limit(limit);
  return rows.map((r) => ({ ...r.match, playerName: r.name ?? r.username }));
}

export type AdminMatchRow = Awaited<ReturnType<typeof getAdminMatchHistory>>[number];

/** Every scrim with its host and booked players, for the admin panel. */
export async function getAdminScrims() {
  const rows = await db
    .select({ scrim: scrims, hostName: users.ign, hostUsername: users.username })
    .from(scrims)
    .innerJoin(users, eq(users.id, scrims.hostId))
    .orderBy(desc(scrims.startsAt))
    .limit(200);
  const ids = rows.map((r) => r.scrim.id);
  const booked = ids.length
    ? await db
        .select({ scrimId: scrimRsvps.scrimId, id: users.id, name: users.ign, username: users.username })
        .from(scrimRsvps)
        .innerJoin(users, eq(users.id, scrimRsvps.userId))
        .where(inArray(scrimRsvps.scrimId, ids))
    : [];
  return rows.map((r) => ({
    ...r.scrim,
    hostName: r.hostName ?? r.hostUsername,
    going: booked
      .filter((b) => b.scrimId === r.scrim.id)
      .map((b) => ({ id: b.id, name: b.name ?? b.username })),
  }));
}

export type AdminScrim = Awaited<ReturnType<typeof getAdminScrims>>[number];
