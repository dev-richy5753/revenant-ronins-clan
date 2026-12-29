"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { clearSessionToken, messageOf, send } from "@/lib/client";
import type { Role } from "@/lib/codm";
import type { Fighter } from "@/lib/queries";
import { Crest } from "./crest";
import { CutLink, useCut } from "./cut";
import { Emblem } from "./emblem";
import { Icon } from "./icon";
import { useToast } from "./toast";

type NavLink = { href: string; label: string; admin?: boolean };

const LINKS: NavLink[] = [
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/roster", label: "Roster" },
  { href: "/matches", label: "Matches" },
  { href: "/duels", label: "Duels" },
  { href: "/scrims", label: "Scrims" },
  { href: "/loadouts", label: "Loadouts" },
  { href: "/intel", label: "Intel" },
  { href: "/clan", label: "Clan" },
  { href: "/admin", label: "Admin", admin: true },
];

export type NavUser = Fighter & { role: Role };

const isActive = (path: string, href: string) =>
  href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

export function Nav({ user }: { user: NavUser | null }) {
  const path = usePathname();
  const search = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  // Remounting the search panel on each open gives it a clean slate.
  const [searchRun, setSearchRun] = useState(0);

  const openSearch = useCallback(() => {
    menu.current?.close();
    setSearchRun((n) => n + 1);
    search.current?.showModal();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.closest?.(
        "input, textarea, select, [contenteditable]",
      );
      const slash = event.key === "/" && !typing;
      const command = event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey);
      if ((slash || command) && !search.current?.open) {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-seam bg-black">
        <div className="gutter flex h-16 items-center gap-2 sm:gap-4">
          <CutLink
            href="/"
            className="flex items-center gap-2.5 text-white"
            aria-label="Revenant Ronins, home"
          >
            <Emblem size={30} />
            <span className="font-display text-[0.95rem] leading-none whitespace-nowrap max-[22rem]:text-[0.75rem]">
              Revenant Ronins
            </span>
          </CutLink>

          <nav aria-label="Main" className="ml-auto hidden nav:block">
            <ul className="flex items-center">
              {LINKS.map((link) => {
                const active = isActive(path, link.href);
                return (
                  <li key={link.href}>
                    <CutLink
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-1.5 px-[clamp(.45rem,.85vw,.85rem)] py-2 text-[0.92rem] font-semibold transition-colors ${
                        link.admin
                          ? "ml-1 border border-[#5c5c5c] text-white transition-[border-color,box-shadow,color] duration-300 hover:border-white hover:shadow-[0_0_18px_rgb(255_255_255/.35)]"
                          : active
                            ? "glow text-white"
                            : "text-ash hover:text-white"
                      }`}
                    >
                      {link.admin ? <span aria-hidden="true" className="text-[0.7em]">◆</span> : null}
                      {link.label}
                      {link.admin ? null : (
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-[clamp(.45rem,.85vw,.85rem)] bottom-0.5 h-[2px] origin-left -rotate-2 bg-white transition-transform duration-300 ease-strike ${
                            active ? "glow-box scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                          }`}
                        />
                      )}
                    </CutLink>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-2 nav:ml-2">
            <button
              type="button"
              onClick={openSearch}
              className="grid size-11 place-items-center text-ash transition-colors hover:text-white"
              aria-label="Search"
              title="Search ( / )"
            >
              <Icon name="search" />
            </button>
            {user ? (
              <>
                <CutLink href="/matches/new" className="btn btn-lit btn-sm hidden nav:inline-flex">
                  Log match
                </CutLink>
                <CutLink
                  href="/hq"
                  className="grid size-11 place-items-center text-white transition-transform duration-300 hover:rotate-45"
                  aria-label={`Your HQ, signed in as ${user.name}`}
                  title="Your HQ"
                >
                  <Crest crest={user.crest} size={36} />
                </CutLink>
              </>
            ) : (
              <>
                <CutLink
                  href="/login"
                  className="hidden px-2 py-2 text-[0.92rem] font-semibold whitespace-nowrap text-ash hover:text-white sm:block"
                >
                  Sign in
                </CutLink>
                <CutLink href="/join" className="btn btn-lit btn-sm whitespace-nowrap">
                  Join
                </CutLink>
              </>
            )}
          </div>
        </div>
      </header>

      <MobileBar
        path={path}
        signedIn={Boolean(user)}
        onMenu={() => {
          menu.current?.showModal();
          // Land on the menu itself, so the close button isn't lit up on arrival.
          menu.current?.focus();
        }}
      />
      <MenuDialog dialog={menu} path={path} user={user} />
      <SearchDialog dialog={search} run={searchRun} />
    </>
  );
}

function MobileBar({
  path,
  signedIn,
  onMenu,
}: {
  path: string;
  signedIn: boolean;
  onMenu: () => void;
}) {
  const item = (href: string, label: string, icon: "chart" | "swords" | "out") => {
    const active = isActive(path, href);
    return (
      <CutLink
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold ${
          active ? "glow text-white" : "text-ash"
        }`}
      >
        <Icon name={icon} size={21} />
        {label}
      </CutLink>
    );
  };
  return (
    <nav
      aria-label="Quick"
      className="fixed inset-x-0 bottom-0 z-50 flex h-[4.25rem] border-t border-seam bg-black pb-[env(safe-area-inset-bottom)] nav:hidden"
    >
      <CutLink
        href={signedIn ? "/hq" : "/"}
        aria-current={isActive(path, signedIn ? "/hq" : "/") ? "page" : undefined}
        className={`flex flex-1 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold ${
          isActive(path, signedIn ? "/hq" : "/") ? "glow text-white" : "text-ash"
        }`}
      >
        <Emblem size={22} />
        {signedIn ? "HQ" : "Home"}
      </CutLink>
      {item("/leaderboard", "Ranks", "chart")}
      <CutLink
        href="/matches/new"
        className="glow-box relative -top-3.5 grid size-16 shrink-0 place-items-center self-start bg-white text-black [clip-path:polygon(18%_0,100%_0,82%_100%,0_100%)]"
        aria-label="Log a match"
      >
        <Icon name="plus" size={26} />
      </CutLink>
      {item("/duels", "Duels", "swords")}
      <button
        type="button"
        onClick={onMenu}
        className="flex flex-1 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold text-ash"
      >
        <Icon name="menu" size={21} />
        Menu
      </button>
    </nav>
  );
}

function MenuDialog({
  dialog,
  path,
  user,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  path: string;
  user: NavUser | null;
}) {
  const close = () => dialog.current?.close();
  const go = useCut();
  const toast = useToast();

  const signOut = async () => {
    close();
    try {
      await send("/api/auth/logout", "POST");
      clearSessionToken("user");
      toast("Signed out.");
      go("/");
    } catch (error) {
      toast(messageOf(error));
    }
  };

  const links = user
    ? [...LINKS, { href: "/settings", label: "Settings" }]
    : [...LINKS, { href: "/login", label: "Sign in" }];

  return (
    <dialog
      ref={dialog}
      aria-label="Menu"
      tabIndex={-1}
      className="group m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-black outline-none"
    >
      <div className="gutter flex h-16 items-center justify-between border-b border-seam">
        <span className="flex items-center gap-2.5 text-white">
          <Emblem size={30} />
          <span className="font-display text-[0.95rem] leading-none">Revenant Ronins</span>
        </span>
        <button
          type="button"
          onClick={close}
          className="grid size-11 place-items-center text-white"
          aria-label="Close menu"
        >
          <Icon name="close" />
        </button>
      </div>
      <ul className="gutter py-5">
        {links.map((link, i) => (
          <li
            key={link.href}
            className="group-open:animate-[slide-in_.5s_var(--ease-strike)_backwards]"
            style={{ animationDelay: `${i * 35}ms` }}
          >
            <CutLink
              href={link.href}
              onClick={close}
              aria-current={isActive(path, link.href) ? "page" : undefined}
              className={`flex items-center gap-3 border-b border-seam py-2.5 font-display text-[clamp(1.5rem,6.4vh,2.4rem)] leading-tight ${
                isActive(path, link.href) ? "glow text-white" : "text-ash"
              }`}
            >
              {link.admin ? (
                <span aria-hidden="true" className="text-[0.5em] text-white">
                  ◆
                </span>
              ) : null}
              {link.label}
            </CutLink>
          </li>
        ))}
      </ul>
      {user ? (
        <div className="gutter pb-10">
          <button type="button" onClick={signOut} className="btn w-full">
            <Icon name="out" size={18} />
            Sign out
          </button>
        </div>
      ) : null}
    </dialog>
  );
}

function SearchDialog({
  dialog,
  run,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  run: number;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    // showModal() sets [open] synchronously; observe it so SearchPanel only
    // mounts (and focuses) while the dialog is actually open.
    const observer = new MutationObserver(() => setOpen(el.open));
    observer.observe(el, { attributes: true, attributeFilter: ["open"] });
    return () => {
      observer.disconnect();
    };
  }, [dialog]);
  return (
    <dialog
      ref={dialog}
      aria-label="Search"
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close();
      }}
      className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-2rem))] border border-white bg-black shadow-[0_0_60px_rgb(255_255_255/.22)] backdrop:bg-black/80"
    >
      {open ? <SearchPanel key={run} close={() => dialog.current?.close()} /> : null}
    </dialog>
  );
}

const PAGES: NavLink[] = [
  ...LINKS,
  { href: "/matches/new", label: "Log a match" },
  { href: "/loadouts/new", label: "Post a loadout" },
  { href: "/scrims/new", label: "Call a scrim" },
  { href: "/duels/new", label: "Challenge someone" },
  { href: "/hq", label: "Your HQ" },
  { href: "/settings", label: "Settings" },
];

function SearchPanel({ close }: { close: () => void }) {
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<{ term: string; fighters: Fighter[] }>({
    term: "",
    fighters: [],
  });
  const go = useCut();
  const query = term.trim();

  useEffect(() => {
    if (!query) return;
    let current = true;
    const timer = setTimeout(() => {
      send<{ fighters: Fighter[] }>(`/api/search?q=${encodeURIComponent(query)}`, "GET")
        .then((r) => {
          if (current) setFound({ term: query, fighters: r.fighters });
        })
        .catch(() => undefined);
    }, 140);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);

  const fighters = query ? found.fighters : [];
  const pages = PAGES.filter((p) => p.label.toLowerCase().includes(query.toLowerCase()));
  const results = [
    ...fighters.map((f) => ({ href: `/players/${f.username}`, label: f.name, fighter: f })),
    ...pages.map((p) => ({ ...p, fighter: null })),
  ];
  const settled = !query || found.term === query;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (results[0]) {
          close();
          go(results[0].href);
        }
      }}
    >
      <label className="flex items-center gap-3 border-b border-seam px-4 text-white">
        <Icon name="search" />
        <span className="sr-only">Search fighters and pages</span>
        <input
          autoFocus
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Find a fighter or a page"
          autoComplete="off"
          className="h-14 w-full bg-transparent text-lg outline-none placeholder:text-[#858585]"
        />
      </label>
      <ul className="max-h-[52vh] overflow-y-auto py-2">
        {results.map((result, i) => (
          <li key={result.href}>
            <CutLink
              href={result.href}
              onClick={close}
              className={`flex items-center gap-3 px-4 py-2.5 font-semibold hover:bg-white hover:text-black hover:[--crest-bg:#fff] focus-visible:bg-white focus-visible:text-black ${
                i === 0 && query ? "bg-iron text-white" : ""
              }`}
            >
              {result.fighter ? (
                <Crest crest={result.fighter.crest} size={28} />
              ) : (
                <Icon name="arrow" size={18} className="mx-[5px]" />
              )}
              {result.label}
              {result.fighter ? (
                <span className="ml-auto text-sm font-normal opacity-70">
                  {result.fighter.main} main
                </span>
              ) : null}
            </CutLink>
          </li>
        ))}
        {results.length === 0 && settled ? (
          <li className="px-4 py-6 text-ash">Nobody and nothing by that name.</li>
        ) : null}
      </ul>
    </form>
  );
}
