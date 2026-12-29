import type { ExtractTablesWithRelations } from "drizzle-orm";
import { and, eq, ne } from "drizzle-orm";
import type { NodePgQueryResultHKT } from "drizzle-orm/node-postgres";
import type { PgTransaction } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { adminRoute } from "@/lib/admin-http";
import { record } from "@/lib/admin-log";
import { ApiError, readBody, readId } from "@/lib/http";
import { adminActionInput, adminMemberInput } from "@/lib/validators";

type P = { id: string };

async function member(id: number) {
  const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!row) throw new ApiError(404, "That member isn't here.");
  return row;
}

/** The pool, or a transaction running inside it. */
type Writer =
  | typeof db
  | PgTransaction<
      NodePgQueryResultHKT,
      Record<string, never>,
      ExtractTablesWithRelations<Record<string, never>>
    >;

/** Hands the clan over without ever leaving it leaderless. */
async function setRole(tx: Writer, targetId: number, role: "leader" | "officer" | "member") {
  if (role === "leader") {
    await tx
      .update(users)
      .set({ role: "officer" })
      .where(and(eq(users.role, "leader"), ne(users.id, targetId), eq(users.isSample, false)));
  } else {
    const [other] = await tx
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.role, "leader"), eq(users.isSample, false), ne(users.id, targetId)))
      .limit(1);
    if (!other) {
      throw new ApiError(409, "The clan needs a leader. Promote someone else to leader first.");
    }
  }
  await tx.update(users).set({ role }).where(eq(users.id, targetId));
}

export const PATCH = adminRoute<P>(async ({ req, params, admin }) => {
  const target = await member(readId(params.id));
  const input = await readBody(req, adminMemberInput);
  const changes: string[] = [];

  if (input.username && input.username.toLowerCase() !== target.usernameKey) {
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.usernameKey, input.username.toLowerCase()))
      .limit(1);
    if (taken) throw new ApiError(409, "That username is taken.", { username: "Taken." });
    changes.push(`username ${target.username} → ${input.username}`);
  }
  if (input.email !== undefined && input.email !== target.email) {
    if (input.email) {
      const [dupe] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.email, input.email), ne(users.id, target.id)))
        .limit(1);
      if (dupe) throw new ApiError(409, "That email belongs to another member.", { email: "In use." });
    }
    changes.push(`email → ${input.email ?? "none"}`);
  }
  for (const key of ["ign", "main", "tier", "playRole", "codmRank", "weapon", "codmUid", "bio", "adminNote", "avatar"] as const) {
    if (input[key] !== undefined && input[key] !== target[key]) changes.push(key);
  }
  if (input.role && input.role !== target.role) changes.push(`rank → ${input.role}`);

  await db.transaction(async (tx) => {
    const { role, username, ...rest } = input;
    await tx
      .update(users)
      .set({
        ...rest,
        ...(username ? { username, usernameKey: username.toLowerCase() } : {}),
      })
      .where(eq(users.id, target.id));
    if (role && role !== target.role) await setRole(tx, target.id, role);
    await record(
      tx,
      admin,
      "Edited member",
      input.username ?? target.username,
      changes.join(", ").slice(0, 240) || "no changes",
    );
  });
});

export const POST = adminRoute<P>(async ({ req, params, admin }) => {
  const id = readId(params.id);
  const target = await member(id);
  const input = await readBody(req, adminActionInput);
  const name = target.ign ?? target.username;

  await db.transaction(async (tx) => {
    switch (input.action) {
      case "approve":
        if (target.status !== "PENDING") {
          throw new ApiError(409, `${name} isn't waiting for approval.`);
        }
        await tx.update(users).set({ status: "ACTIVE", isMember: true }).where(eq(users.id, id));
        await record(tx, admin, "Approved registration", name);
        break;
      case "reject":
        if (target.status !== "PENDING") {
          throw new ApiError(409, `${name} isn't a pending registration.`);
        }
        await tx.delete(users).where(eq(users.id, id));
        await record(tx, admin, "Rejected registration", name, input.reason);
        break;
      case "suspend":
        await tx.update(users).set({ status: "SUSPENDED" }).where(eq(users.id, id));
        await record(tx, admin, "Suspended member", name, input.reason);
        break;
      case "reactivate":
        await tx.update(users).set({ status: "ACTIVE" }).where(eq(users.id, id));
        await record(tx, admin, "Reactivated member", name, input.reason);
        break;
      case "kick":
        // Membership goes; the account and its history stay for the record.
        await tx
          .update(users)
          .set({ isMember: false, ...(target.role === "leader" ? { role: "member" as const } : {}) })
          .where(eq(users.id, id));
        if (target.role === "leader") {
          const [next] = await tx
            .select({ id: users.id })
            .from(users)
            .where(and(eq(users.isSample, false), eq(users.isMember, true), eq(users.status, "ACTIVE"), ne(users.id, id)))
            .limit(1);
          if (!next) throw new ApiError(409, "Promote someone else to leader before kicking the leader.");
          await tx.update(users).set({ role: "leader" }).where(eq(users.id, next.id));
        }
        await record(tx, admin, "Kicked member", name, input.reason);
        break;
      case "reinstate":
        await tx
          .update(users)
          .set({ isMember: true, ...(target.status === "BANNED" ? { status: "ACTIVE" as const } : {}) })
          .where(eq(users.id, id));
        await record(tx, admin, "Reinstated member", name);
        break;
      case "ban":
        await tx.update(users).set({ status: "BANNED", isMember: false }).where(eq(users.id, id));
        // Every session dies now, so a reload can't get them back in.
        await tx.delete(sessions).where(eq(sessions.userId, id));
        await record(tx, admin, "Banned member", name, input.reason);
        break;
      case "unban":
        await tx.update(users).set({ status: "ACTIVE", isMember: true }).where(eq(users.id, id));
        await record(tx, admin, "Unbanned member", name, input.reason);
        break;
      case "promote": {
        const next = target.role === "member" ? "officer" : target.role === "officer" ? "leader" : null;
        if (!next) throw new ApiError(409, `${name} is already the leader.`);
        if (target.isSample) throw new ApiError(409, "Sample fighters can't hold a rank.");
        await setRole(tx, id, next);
        await record(tx, admin, "Promoted member", name, `now ${next}`);
        break;
      }
      case "demote": {
        const next = target.role === "leader" ? "officer" : target.role === "officer" ? "member" : null;
        if (!next) throw new ApiError(409, `${name} can't be demoted further.`);
        await setRole(tx, id, next);
        await record(tx, admin, "Demoted member", name, `now ${next}`);
        break;
      }
      case "points": {
        if (input.delta === 0) throw new ApiError(422, "Enter a number of points to add or take.");
        const [updated] = await tx
          .update(users)
          .set({ rrAdjust: target.rrAdjust + input.delta })
          .where(eq(users.id, id))
          .returning({ rrAdjust: users.rrAdjust });
        await record(
          tx,
          admin,
          input.delta > 0 ? "Awarded points" : "Deducted points",
          name,
          `${input.delta > 0 ? "+" : ""}${input.delta} RR (now ${updated.rrAdjust} manual)${input.reason ? `. ${input.reason}` : ""}`,
        );
        break;
      }
      case "rank":
        await tx.update(users).set({ rankOverride: input.rank }).where(eq(users.id, id));
        await record(
          tx,
          admin,
          input.rank === null ? "Unpinned ranking" : "Pinned ranking",
          name,
          input.rank === null ? "back to rating order" : `position ${input.rank}`,
        );
        break;
    }
  });
});

export const DELETE = adminRoute<P>(async ({ params, admin }) => {
  const target = await member(readId(params.id));
  if (target.role === "leader" && !target.isSample) {
    const [other] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.isSample, false), eq(users.isMember, true), ne(users.id, target.id)))
      .limit(1);
    if (!other) {
      throw new ApiError(409, "That's the last leader. Add another member first.");
    }
  }
  await db.transaction(async (tx) => {
    await tx.delete(users).where(eq(users.id, target.id));
    await record(tx, admin, "Deleted member", target.username, "account and all records removed");
  });
});
