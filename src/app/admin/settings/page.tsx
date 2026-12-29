import type { Metadata } from "next";
import { AdminPasswordPanel } from "@/components/admin/misc";
import { AdminShell } from "@/components/admin/shell";
import { Panel } from "@/components/admin/ui";
import { CutLink } from "@/components/cut";
import { requireAdmin } from "@/lib/admin-auth";
import { getClanNumbers } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const admin = await requireAdmin("/admin/settings");
  const numbers = await getClanNumbers();
  return (
    <AdminShell
      admin={admin}
      title="Settings"
      intro={<p>Keep the administrator account safe. Nothing here changes what members see.</p>}
    >
      <AdminPasswordPanel username={admin.username} />
      <Panel title="How this panel is secured" note="Worth reading once.">
        <ul className="list-inside space-y-2 text-ash">
          <li>
            Administrator accounts live in their own table, separate from member accounts, with
            their own sessions and their own cookie.
          </li>
          <li>
            Passwords are stored as salted scrypt hashes. The plain password exists only in the{" "}
            <code>ADMIN_PASSWORD</code> environment variable at first start, never in the code a
            browser downloads.
          </li>
          <li>
            Every route under <code>/api/admin</code> checks the administrator session on the server
            before it runs. A member — or a visitor — gets 401, whatever they send.
          </li>
          <li>
            Repeated failed sign-ins are rate limited, and changing the password ends every other
            administrator session.
          </li>
          <li>
            Member powers are separate: the clan leader still manages tiers and ranks from{" "}
            <CutLink href="/command" className="link">
              Command
            </CutLink>
            .
          </li>
        </ul>
        <dl className="num mt-6 grid grid-cols-2 gap-4 border-t border-seam pt-5 sm:grid-cols-4">
          {[
            ["Members", numbers.total],
            ["On T1", numbers.t1],
            ["Matches", numbers.matchesThisSeason],
            ["Record", `${numbers.wins}–${numbers.losses}`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-ash">{label}</dt>
              <dd className="font-display text-2xl text-white">{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </AdminShell>
  );
}
