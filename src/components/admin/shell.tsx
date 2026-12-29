"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { CurrentAdmin } from "@/lib/admin-auth";
import { clearSessionToken, messageOf, send } from "@/lib/client";
import { CutLink, useCut } from "../cut";
import { Emblem } from "../emblem";
import { Icon } from "../icon";
import { useToast } from "../toast";

export const ADMIN_LINKS = [
  { href: "/admin/overview", label: "Overview" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/leaderboard", label: "Leaderboard" },
  { href: "/admin/points", label: "Points" },
  { href: "/admin/scrims", label: "Scrims" },
  { href: "/admin/content", label: "Content" },
  { href: "/admin/activity", label: "Activity" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminShell({
  admin,
  title,
  intro,
  children,
}: {
  admin: CurrentAdmin;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  const path = usePathname();
  const go = useCut();
  const toast = useToast();

  const signOut = async () => {
    try {
      await send("/api/admin/session", "DELETE");
      clearSessionToken("admin");
      toast("Signed out of the admin panel.");
      go("/");
    } catch (error) {
      toast(messageOf(error));
    }
  };

  return (
    <div className="mx-auto flex max-w-[110rem] flex-col gap-8 px-4 pt-8 pb-28 md:flex-row md:gap-10 md:px-6 md:pb-16">
      <aside className="md:w-[15.5rem] md:shrink-0">
        <div className="md:sticky md:top-24">
          <p className="flex items-center gap-2 text-white">
            <Emblem size={26} />
            <span className="font-display text-sm leading-none">Admin panel</span>
          </p>
          <p className="mt-1.5 text-xs text-ash">
            Signed in as <span className="font-bold text-white">{admin.username}</span>
            {admin.role === "owner" ? " · owner" : ""}
          </p>
          <nav aria-label="Admin" className="mt-5">
            <ul className="flex gap-1.5 overflow-x-auto pb-1 md:block md:space-y-1 md:overflow-visible md:pb-0">
              {ADMIN_LINKS.map((link) => {
                const active = path === link.href || path.startsWith(`${link.href}/`);
                return (
                  <li key={link.href} className="shrink-0 md:block">
                    <CutLink
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex items-center gap-2.5 border px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                        active
                          ? "glow-box border-white bg-white text-black"
                          : "border-seam text-ash hover:border-white hover:text-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-[3px] bg-current ${active ? "opacity-0" : "opacity-0"}`}
                      />
                      {link.label}
                    </CutLink>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-5 flex gap-2">
            <CutLink href="/" className="btn btn-sm flex-1">
              View site
            </CutLink>
            <button type="button" onClick={signOut} className="btn btn-sm" aria-label="Sign out">
              <Icon name="out" size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="border-b border-white pb-5">
          <h1 className="cut-title text-[clamp(1.9rem,4.6vw,3.2rem)]">
            <span className="sr-only">{title}</span>
            <span aria-hidden="true" className="half-a">
              {title}
            </span>
            <span aria-hidden="true" className="half-b">
              {title}
            </span>
            <span aria-hidden="true" className="blade" />
          </h1>
          {intro ? <div className="mt-4 max-w-[70ch] text-ash">{intro}</div> : null}
        </header>
        <div className="mt-7 space-y-7">{children}</div>
      </div>
    </div>
  );
}
