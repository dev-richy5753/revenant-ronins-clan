import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { AdminShell } from "@/components/admin/shell";
import { StatCard, Panel } from "@/components/admin/ui";
import { CutLink } from "@/components/cut";
import { Icon } from "@/components/icon";
import { LocalTime } from "@/components/time";
import { requireAdmin } from "@/lib/admin-auth";
import { db } from "@/db";
import { activityLog } from "@/db/schema";
import { timeAgo } from "@/lib/format";
import { getAdminMembers, getAdminOverview, getAdminScrims, getAnnouncements } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Overview" };

/** Kept out of the component body so the clock is not read while rendering. */
function stillBooked(list: Awaited<ReturnType<typeof getAdminScrims>>) {
  const cutoff = Date.now() - 7_200_000;
  return list
    .filter((s) => s.status === "SCHEDULED" && s.startsAt.getTime() > cutoff)
    .slice(0, 5);
}

export default async function AdminOverviewPage() {
  const admin = await requireAdmin("/admin/overview");
  const [numbers, activity, pending, scrims, announcements] = await Promise.all([
    getAdminOverview(),
    db.select().from(activityLog).orderBy(desc(activityLog.createdAt), desc(activityLog.id)).limit(9),
    getAdminMembers({ status: "PENDING" }),
    getAdminScrims(),
    getAnnouncements(3),
  ]);
  const upcoming = stillBooked(scrims);

  return (
    <AdminShell
      admin={admin}
      title="Overview"
      intro={
        <p>
          Everything the clan is doing right now. Numbers come straight from the database, so they
          match what members see.
        </p>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard label="Registered members" value={numbers.members} note={`${numbers.t1} on T1`} lit />
        <StatCard label="Active" value={numbers.active} note={`${numbers.mp} MP · ${numbers.br} BR mains`} />
        <StatCard label="Pending registrations" value={numbers.pending} note="Waiting for approval" />
        <StatCard label="Banned" value={numbers.banned} note={`${numbers.kicked} kicked`} />
        <StatCard label="Scrims" value={numbers.scrims} note={`${numbers.upcoming} upcoming`} />
        <StatCard label="Matches logged" value={numbers.matches} note={`${numbers.matchesThisSeason} this season`} />
        <StatCard label="Open duels" value={numbers.openDuels} note={`${numbers.duels} in total`} />
        <StatCard label="Loadouts" value={numbers.loadouts} note={`${numbers.announcements} announcements`} />
      </div>

      <Panel title="Quick actions" note="The things you do most often.">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ["/admin/members?status=PENDING", `Approve registrations${numbers.pending ? ` (${numbers.pending})` : ""}`, "check"],
              ["/admin/leaderboard", "Manage the leaderboard", "chart"],
              ["/admin/scrims", "Book a scrim", "plus"],
              ["/admin/content", "Edit the landing page", "edit"],
              ["/admin/points", "Award points", "salute"],
              ["/admin/members", "Manage members", "gear"],
              ["/admin/activity", "Read the activity log", "arrow"],
              ["/matches/new", "Log a match as a member", "plus"],
            ] as const
          ).map(([href, label, icon]) => (
            <CutLink key={href} href={href} className="btn btn-sm h-full !justify-start">
              <Icon name={icon} size={17} />
              <span className="truncate">{label}</span>
            </CutLink>
          ))}
        </div>
      </Panel>

      <div className="grid gap-7 lg:grid-cols-2">
        <Panel
          title="Pending registrations"
          note={pending.members.length ? "Approve or reject each one." : "Nobody is waiting."}
          action={
            pending.members.length ? (
              <CutLink href="/admin/members?status=PENDING" className="btn btn-sm">
                Review
              </CutLink>
            ) : null
          }
        >
          <ul className="space-y-2">
            {pending.members.slice(0, 6).map((m) => (
              <li key={m.id} className="flex items-center gap-3 border border-seam p-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-white">{m.name}</span>
                  <span className="block truncate text-xs text-ash">
                    @{m.username} · {m.main} main · signed up {timeAgo(m.createdAt)}
                  </span>
                </span>
                <CutLink href="/admin/members?status=PENDING" className="btn btn-sm">
                  Review
                </CutLink>
              </li>
            ))}
            {pending.members.length === 0 ? (
              <li className="py-4 text-ash">The queue is empty.</li>
            ) : null}
          </ul>
        </Panel>

        <Panel
          title="Upcoming events"
          note={upcoming.length ? "Booked scrims and tournaments." : "Nothing on the calendar."}
          action={
            <CutLink href="/admin/scrims" className="btn btn-sm">
              Manage
            </CutLink>
          }
        >
          <ul className="space-y-2">
            {upcoming.map((s) => (
              <li key={s.id} className="flex items-center gap-3 border border-seam p-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-white">{s.title}</span>
                  <span className="block truncate text-xs text-ash">
                    <LocalTime iso={s.startsAt.toISOString()} /> · {s.going.length}/{s.slots} in
                    {s.location ? ` · ${s.location}` : ""}
                  </span>
                </span>
              </li>
            ))}
            {upcoming.length === 0 ? <li className="py-4 text-ash">Nothing booked.</li> : null}
          </ul>
        </Panel>
      </div>

      <Panel
        title="Recent activity"
        note="The newest administrative changes."
        action={
          <CutLink href="/admin/activity" className="btn btn-sm">
            Full log
          </CutLink>
        }
      >
        <ul className="border-t border-seam">
          {activity.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-baseline gap-x-3 border-b border-seam py-2.5">
              <span className="font-bold text-white">{entry.action}</span>
              <span className="text-ash">{entry.target}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-ash">{entry.detail}</span>
              <span className="num text-xs text-ash">
                {entry.adminName} · {timeAgo(entry.createdAt)}
              </span>
            </li>
          ))}
          {activity.length === 0 ? (
            <li className="py-6 text-ash">Nothing yet. Your first change lands here.</li>
          ) : null}
        </ul>
      </Panel>

      {announcements.length ? (
        <Panel
          title="Live announcements"
          action={
            <CutLink href="/admin/content" className="btn btn-sm">
              Edit
            </CutLink>
          }
        >
          <ul className="space-y-2">
            {announcements.map((a) => (
              <li key={a.id} className="border border-seam p-4">
                <p className="font-bold text-white">
                  {a.pinned ? "◆ " : ""}
                  {a.title}
                </p>
                <p className="mt-1">{a.body}</p>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </AdminShell>
  );
}

