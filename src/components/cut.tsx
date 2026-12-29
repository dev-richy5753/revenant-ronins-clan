"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSessionToken, isGuestSession } from "@/lib/client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";

/**
 * The cut. Leaving a page draws a blade across it, and the page you were on
 * falls apart in two halves to show the next one underneath.
 */

export const prefersStill = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where the blade crosses the screen. Steeper on wide screens. */
export function seamFor(width: number, height: number) {
  const tall = height > width;
  const left = tall ? 0.64 : 0.8;
  const right = tall ? 0.36 : 0.2;
  const angle = Math.atan2((right - left) * height, width);
  return {
    angle,
    top: `polygon(0 0, 100% 0, 100% ${right * 100}%, 0 ${left * 100}%)`,
    bottom: `polygon(0 ${left * 100}%, 100% ${right * 100}%, 100% 100%, 0 100%)`,
    /** Unit vectors along the blade, and away from it towards the top left. */
    along: { x: Math.cos(angle), y: Math.sin(angle) },
    away: { x: Math.sin(angle), y: -Math.cos(angle) },
    length: Math.hypot(width, height) * 1.15,
  };
}

export function bladeLine(angle: number, length: number) {
  const line = document.createElement("div");
  line.className = "blade-line";
  line.style.width = `${length}px`;
  line.style.transform = `translate(-50%, -50%) rotate(${angle}rad)`;
  return line;
}

type Stage = {
  root: HTMLElement;
  halves: [HTMLElement, HTMLElement];
  line: HTMLElement;
  seam: ReturnType<typeof seamFor>;
  struck: Promise<unknown>;
  timeout: number;
};

/** cloneNode skips anything the visitor changed: typed text and canvases. */
function carryState(from: HTMLElement, to: HTMLElement) {
  const live = from.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "input, textarea, select",
  );
  const copies = to.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "input, textarea, select",
  );
  live.forEach((field, i) => {
    if (field.type !== "file") copies[i].value = field.value;
  });
  const canvases = to.querySelectorAll("canvas");
  from.querySelectorAll("canvas").forEach((canvas, i) => {
    if (canvas.width && canvas.height) {
      canvases[i].getContext("2d")?.drawImage(canvas, 0, 0);
    }
  });
}

function strike(): Stage | null {
  const page = document.getElementById("page");
  if (!page) return null;
  const seam = seamFor(window.innerWidth, window.innerHeight);
  const box = page.getBoundingClientRect();

  const root = document.createElement("div");
  root.className = "cut-root";
  root.setAttribute("aria-hidden", "true");
  root.inert = true;

  const makeHalf = (clip: string) => {
    const half = document.createElement("div");
    half.className = "cut-half";
    half.style.clipPath = clip;
    const copy = page.cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    copy.style.cssText = `position:absolute;left:0;top:${box.top}px;width:${box.width}px`;
    carryState(page, copy);
    half.append(copy, bladeLine(seam.angle, seam.length));
    return half;
  };
  const top = makeHalf(seam.top);
  const bottom = makeHalf(seam.bottom);
  const line = bladeLine(seam.angle, seam.length);
  root.append(top, bottom, line);
  document.body.append(root);

  // Rims stay dark until the blade has passed.
  const rims = root.querySelectorAll<HTMLElement>(".cut-half > .blade-line");
  rims.forEach((rim) => (rim.style.opacity = "0"));

  const base = line.style.transform;
  const struck = line
    .animate(
      [
        { transform: `${base} translateX(-100%)`, opacity: 1 },
        { transform: base, opacity: 1 },
      ],
      { duration: 190, easing: "cubic-bezier(.6,0,.9,.5)" },
    )
    .finished.then(() => {
      rims.forEach((rim) => (rim.style.opacity = "1"));
      // The slip: for a moment the page is cut and doesn't know it yet.
      const slip = Math.min(18, window.innerWidth * 0.012);
      const { along } = seam;
      top.style.transform = `translate(${-along.x * slip}px, ${-along.y * slip}px)`;
      bottom.style.transform = `translate(${along.x * slip}px, ${along.y * slip}px)`;
      line.style.animation = "hum 0.7s ease-in-out infinite";
      return new Promise((r) => setTimeout(r, 110));
    });

  return { root, halves: [top, bottom], line, seam, struck, timeout: 0 };
}

async function fallApart(stage: Stage) {
  window.clearTimeout(stage.timeout);
  try {
    await stage.struck;
    const { along, away } = stage.seam;
    const far = Math.max(window.innerHeight, window.innerWidth * 0.55);
    const slide = far * 0.22;
    const options: KeyframeAnimationOptions = {
      duration: 680,
      easing: "cubic-bezier(.62,.02,.16,1)",
      fill: "forwards",
    };
    stage.line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" });
    const [top, bottom] = stage.halves;
    await Promise.all([
      top.animate(
        {
          transform: `translate(${away.x * far - along.x * slide}px, ${away.y * far - along.y * slide}px) rotate(-3deg)`,
        },
        options,
      ).finished,
      bottom.animate(
        {
          transform: `translate(${-away.x * far + along.x * slide}px, ${-away.y * far + along.y * slide}px) rotate(3deg)`,
        },
        options,
      ).finished,
    ]);
  } finally {
    stage.root.remove();
  }
}

type Go = (href: string) => void;
const CutContext = createContext<Go>(() => undefined);

/** Navigate with the cut, for after a form saves. */
export const useCut = () => useContext(CutContext);

export function CutProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const stage = useRef<Stage | null>(null);
  const waiting = useRef(false);

  const release = useCallback(() => {
    const current = stage.current;
    stage.current = null;
    if (current) void fallApart(current);
  }, []);

  const go = useCallback<Go>(
    (href) => {
      const url = new URL(href, window.location.href);
      const kind =
        url.pathname === "/admin" || url.pathname.startsWith("/admin/") ? "admin" : "user";
      const guestTok =
        url.origin === window.location.origin && isGuestSession(kind)
          ? getSessionToken(kind)
          : null;
      if (guestTok && !url.searchParams.has("_rg")) {
        url.searchParams.set("_rg", guestTok);
      }
      const dest = `${url.pathname}${url.search}${url.hash}`;
      const samePage = url.pathname === window.location.pathname;
      if (!samePage && !stage.current && !prefersStill()) {
        stage.current = strike();
        // Never leave someone staring at a frozen page.
        if (stage.current) stage.current.timeout = window.setTimeout(release, 8000);
      }
      startTransition(() => router.push(dest));
    },
    [release, router],
  );

  useEffect(() => {
    if (pending) {
      waiting.current = true;
    } else if (waiting.current) {
      waiting.current = false;
      release();
    }
  }, [pending, release]);

  return <CutContext value={go}>{children}</CutContext>;
}

/** A normal link that leaves through the cut. */
export function CutLink({
  href,
  prefetch,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & { href: string }) {
  const go = useCut();
  return (
    <Link
      href={href}
      prefetch={href.startsWith("/admin") ? false : prefetch}
      onNavigate={(event) => {
        event.preventDefault();
        go(href);
      }}
      {...props}
    />
  );
}

/** Deleting something slices it, drops the halves, and closes the gap. */
export async function sliceAway(element: HTMLElement | null) {
  if (!element || prefersStill()) return;
  const box = element.getBoundingClientRect();
  // Long rows are cut across, near the middle. Blocky cards are cut corner to corner.
  const row = box.width > box.height * 2.2;
  const rise = row ? box.height : box.height * 0.56;
  const run = row ? box.height * 0.62 : box.width;
  const at = { x: box.width * (row ? 0.56 : 0.5), y: box.height / 2 };
  const high = `${at.x + run / 2}px ${at.y - rise / 2}px`;
  const low = `${at.x - run / 2}px ${at.y + rise / 2}px`;
  const upper = row
    ? `polygon(0 0, ${high}, ${low}, 0 100%)`
    : `polygon(0 0, 100% 0, ${high}, ${low})`;
  const lower = row
    ? `polygon(${high}, 100% 0, 100% 100%, ${low})`
    : `polygon(${low}, ${high}, 100% 100%, 0 100%)`;

  const piece = (clip: string) => {
    const copy = element.cloneNode(true) as HTMLElement;
    copy.classList.add("cut-piece");
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    copy.style.cssText += `;position:fixed;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;margin:0;z-index:60;pointer-events:none;background-color:#000;clip-path:${clip}`;
    document.body.append(copy);
    return copy;
  };
  const a = piece(upper);
  const b = piece(lower);

  const line = bladeLine(Math.atan2(-rise, run), Math.hypot(rise, run) * (row ? 2.1 : 1.2));
  line.style.position = "fixed";
  line.style.left = `${box.left + at.x}px`;
  line.style.top = `${box.top + at.y}px`;
  line.style.zIndex = "61";
  document.body.append(line);

  element.style.visibility = "hidden";
  const base = line.style.transform;
  try {
    await line.animate(
      [{ transform: `${base} scaleX(0)` }, { transform: base }],
      { duration: 130, easing: "ease-in" },
    ).finished;
    const fall: KeyframeAnimationOptions = {
      duration: 620,
      delay: 50,
      fill: "forwards",
    };
    line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" });
    await Promise.all([
      a.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: "translate(-3px, 5px)", opacity: 1, offset: 0.22, easing: "ease-in" },
          { transform: `translate(-26px, ${row ? 96 : 30}px) rotate(${row ? -4 : -3}deg)`, opacity: 0 },
        ],
        fall,
      ).finished,
      b.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: "translate(3px, -5px)", opacity: 1, offset: 0.22, easing: "ease-in" },
          { transform: "translate(30px, 130px) rotate(5deg)", opacity: 0 },
        ],
        fall,
      ).finished,
    ]);
    const styles = getComputedStyle(element);
    element.style.overflow = "hidden";
    await element.animate(
      [
        {
          height: `${box.height}px`,
          minHeight: "0",
          paddingTop: styles.paddingTop,
          paddingBottom: styles.paddingBottom,
          marginBottom: styles.marginBottom,
        },
        { height: "0", minHeight: "0", paddingTop: "0", paddingBottom: "0", marginBottom: "0" },
      ],
      { duration: 240, easing: "cubic-bezier(.16,1,.3,1)" },
    ).finished;
    element.style.display = "none";
  } finally {
    a.remove();
    b.remove();
    line.remove();
  }
}
