import type { Metadata } from "next";
import { ContentPanel } from "@/components/admin/content";
import { AdminShell } from "@/components/admin/shell";
import { requireAdmin } from "@/lib/admin-auth";
import {
  getAdminMembers,
  getAnnouncements,
  getClan,
  getModerationQueue,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Content" };

export default async function AdminContentPage() {
  const admin = await requireAdmin("/admin/content");
  const [clan, { members }, announcements, queue] = await Promise.all([
    getClan(),
    getAdminMembers({ membership: "in" }),
    getAnnouncements(40),
    getModerationQueue(8),
  ]);
  if (!clan) return null;
  return (
    <AdminShell
      admin={admin}
      title="Content"
      intro={
        <p>
          Landing page text, featured players, the hero picture, displayed statistics, clan details,
          announcements, and moderation of anything members have posted.
        </p>
      }
    >
      <ContentPanel
        clan={clan}
        members={members.map((m) => ({
          id: m.id,
          name: m.name,
          username: m.username,
          tier: m.tier,
          main: m.main,
          crest: m.crest,
        }))}
        announcements={announcements}
        queue={{
          matches: queue.recentMatches.map((m) => ({
            id: m.id,
            what: m.what,
            who: m.who,
            username: m.username,
            detail: m.detail,
            at: m.at,
          })),
          loadouts: queue.recentLoadouts.map((l) => ({
            id: l.id,
            what: l.what,
            who: l.who,
            username: l.username,
            detail: l.detail,
            at: l.at,
          })),
          scrims: queue.recentScrims.map((s) => ({
            id: s.id,
            what: s.what,
            who: s.who,
            username: s.username,
            at: s.at,
          })),
          duels: queue.recentDuels.map((d) => ({
            id: d.id,
            what: d.what,
            who: d.who,
            username: d.username,
            detail: d.detail,
            at: d.at,
          })),
        }}
      />
    </AdminShell>
  );
}
