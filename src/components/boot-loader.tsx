"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { bladeLine, prefersStill, seamFor } from "./cut";
import { EMBLEM } from "./emblem";

/** Fired as the loader splits, so the page underneath can start moving. */
export const REVEAL_EVENT = "rr:reveal";
export const BOOT_KEY = "rr-booted";

const WORDS = ["REVENANT", "RONINS"];
/** Uneven on purpose: real tubes never strike in order. */
const DELAYS = [0.5, 0.18, 0.74, 0.36, 0.92, 0.26, 0.62, 0.44, 0.7, 0.32, 0.86, 0.54, 0.22, 0.66];

function Scene() {
  let letter = 0;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3vmin]">
      <svg
        viewBox="0 0 64 64"
        className="w-[22vmin] overflow-visible"
        fill="none"
        stroke="#fff"
        strokeWidth="0.9"
        style={{ filter: "drop-shadow(0 0 5px rgb(255 255 255 / .75))" }}
      >
        <path d={EMBLEM.hat} pathLength={1} className="boot-stroke" />
        <path
          d={EMBLEM.mask}
          pathLength={1}
          className="boot-stroke"
          style={{ animationDelay: ".35s" }}
        />
        <g fill="#fff" className="boot-letter" style={{ animationDelay: ".85s" }}>
          <path d={EMBLEM.eyeLeft} />
          <path d={EMBLEM.eyeRight} />
        </g>
      </svg>
      <div className="text-center font-display text-[12.6vw] leading-[0.92] wide:text-[min(12vw,25vh)]">
        {WORDS.map((word) => (
          <div key={word}>
            {Array.from(word).map((char, i) => (
              <span
                key={i}
                className="boot-letter tube"
                style={{ animationDelay: `${DELAYS[letter++ % DELAYS.length]}s` }}
              >
                {char}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * First visit only. The blade crossing the screen is the progress bar: when it
 * reaches the far side, everything is loaded and the screen comes apart.
 */
export function BootLoader() {
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  // The inline script in the layout normally handles this before first paint.
  // When React has to rebuild <html> itself (some 404s), this catches it.
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem(BOOT_KEY)) document.documentElement.dataset.booted = "1";
    } catch {
      // Private mode. The loader plays.
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const el = root.current;
    const a = top.current;
    const b = bottom.current;
    if (!el || !a || !b || html.dataset.booted) return;

    const finish = () => {
      html.style.overflow = "";
      html.dataset.booted = "1";
      try {
        sessionStorage.setItem(BOOT_KEY, "1");
      } catch {
        // Private mode: the loader just plays again next time.
      }
    };

    if (prefersStill()) {
      finish();
      window.dispatchEvent(new Event(REVEAL_EVENT));
      return;
    }

    // Locked from here, not from CSS: if this never runs, the page still scrolls.
    html.style.overflow = "hidden";
    const seam = seamFor(window.innerWidth, window.innerHeight);
    a.style.clipPath = seam.top;
    b.style.clipPath = seam.bottom;
    const line = bladeLine(seam.angle, seam.length);
    const base = line.style.transform;
    line.style.transform = `${base} translateX(-100%)`;
    el.append(line);

    let ready = false;
    let skipped = false;
    let progress = 0;
    let last = performance.now();
    let frame = 0;
    let cancelled = false;

    const pageLoaded =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((r) => window.addEventListener("load", () => r(), { once: true }));
    const patience = new Promise<void>((r) => setTimeout(r, 5000));
    void Promise.race([Promise.all([document.fonts.ready, pageLoaded]), patience]).then(() => {
      ready = true;
    });

    const split = async () => {
      const { along, away } = seam;
      flash.current?.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0 }], {
        duration: 260,
      });
      const slip = Math.min(24, window.innerWidth * 0.016);
      a.style.transform = `translate(${-along.x * slip}px, ${-along.y * slip}px)`;
      b.style.transform = `translate(${along.x * slip}px, ${along.y * slip}px)`;
      a.append(bladeLine(seam.angle, seam.length));
      b.append(bladeLine(seam.angle, seam.length));
      line.remove();
      // Someone who skipped has seen enough. Get out of the way faster.
      await new Promise((r) => setTimeout(r, skipped ? 70 : 300));
      if (cancelled) return;
      window.dispatchEvent(new Event(REVEAL_EVENT));
      const far = Math.max(window.innerHeight, window.innerWidth * 0.55);
      const slide = far * 0.25;
      const options: KeyframeAnimationOptions = {
        duration: skipped ? 480 : 950,
        easing: "cubic-bezier(.7,0,.14,1)",
        fill: "forwards",
      };
      await Promise.all([
        a.animate(
          {
            transform: `translate(${away.x * far - along.x * slide}px, ${away.y * far - along.y * slide}px) rotate(-4deg)`,
          },
          options,
        ).finished,
        b.animate(
          {
            transform: `translate(${-away.x * far + along.x * slide}px, ${-away.y * far + along.y * slide}px) rotate(4deg)`,
          },
          options,
        ).finished,
      ]).catch(() => undefined);
      finish();
    };

    const tick = (now: number) => {
      const step = (now - last) / (skipped ? 140 : 1900);
      last = now;
      progress = Math.min(ready ? 1 : 0.9, progress + step);
      const eased = 1 - Math.pow(1 - progress, 1.6);
      line.style.transform = `${base} translateX(${(eased - 1) * 100}%)`;
      if (counter.current) counter.current.textContent = String(Math.floor(eased * 100));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else void split();
    };
    frame = requestAnimationFrame(tick);

    const skip = () => {
      skipped = true;
    };
    el.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      cancelled = true;
      html.style.overflow = "";
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
      line.remove();
    };
  }, []);

  return (
    <div id="boot" ref={root} aria-hidden="true">
      <div ref={top} className="boot-half">
        <Scene />
      </div>
      <div ref={bottom} className="boot-half">
        <Scene />
        <div className="absolute inset-x-[clamp(1.1rem,3.2vw,3rem)] bottom-6 flex items-end justify-between">
          <p className="flex items-baseline gap-3 text-ash">
            <span
              ref={counter}
              className="num glow min-w-[1.9em] font-display text-5xl leading-none text-white md:text-7xl"
            >
              0
            </span>
            <span>
              Drawing the blade
              <span className="block text-sm opacity-80">Tap to skip</span>
            </span>
          </p>
          <p className="tube font-display text-2xl leading-none whitespace-nowrap md:text-5xl">亡霊浪人</p>
        </div>
      </div>
      <div ref={flash} className="pointer-events-none absolute inset-0 bg-white opacity-0" />
    </div>
  );
}
