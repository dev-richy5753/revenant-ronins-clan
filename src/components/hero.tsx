"use client";

import Image from "next/image";
import type { RefObject } from "react";
import { useEffect, useRef, type ReactNode } from "react";
import { REVEAL_EVENT } from "./boot-loader";
import { prefersStill, seamFor } from "./cut";

/** Where the drawn katana runs inside the artwork, as fractions of its box. */
const BLADE = { x1: 0.235, y1: 0.8, x2: 0.985, y2: 0.4 };

type Speck = { x: number; y: number; size: number; vx: number; vy: number; alpha: number; phase: number };

/**
 * White above the blade, black below it. The figure and the lettering are drawn
 * with `difference`, so they turn from ink into neon wherever the line falls.
 * At rest the line lies along the katana. Moving the pointer swings it.
 */
export function Hero({
  left,
  right,
  image = "/art/hero.webp",
}: {
  left: ReactNode;
  right: ReactNode;
  image?: string;
}) {
  const root = useRef<HTMLElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const seam = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const halo = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLImageElement>(null) as RefObject<HTMLImageElement>;
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const art = figure.current;
    const sheet = canvas.current;
    if (!el || !art || !light.current || !seam.current || !sheet) return;
    const ctx = sheet.getContext("2d");
    const still = prefersStill();

    let width = 0;
    let height = 0;
    let rest = { x: 0, y: 0, angle: 0 };
    let specks: Speck[] = [];
    let frame = 0;
    let visible = true;
    let started = 0;
    const booted = Boolean(document.documentElement.dataset.booted);
    const target = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    const gust = { x: 0, y: 0 };

    const measure = () => {
      width = el.offsetWidth;
      height = el.offsetHeight;
      // offsetLeft ignores the centring transform, so take it off by hand.
      const left = art.offsetLeft - art.offsetWidth / 2;
      const p1 = { x: left + art.offsetWidth * BLADE.x1, y: art.offsetTop + art.offsetHeight * BLADE.y1 };
      const p2 = { x: left + art.offsetWidth * BLADE.x2, y: art.offsetTop + art.offsetHeight * BLADE.y2 };
      rest = {
        x: (p1.x + p2.x) / 2,
        y: (p1.y + p2.y) / 2,
        angle: Math.atan2(p2.y - p1.y, p2.x - p1.x),
      };
      if (word.current && halo.current?.firstElementChild instanceof HTMLElement) {
        const from = el.getBoundingClientRect();
        const to = word.current.getBoundingClientRect();
        halo.current.firstElementChild.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px)`;
      }
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      sheet.width = Math.round(width * ratio);
      sheet.height = Math.round(height * ratio);
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
      const wanted = still ? 0 : Math.round(Math.min(90, (width * height) / 14000));
      specks = Array.from({ length: wanted }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 0.8 + Math.random() * 2.4,
        vx: 0.1 + Math.random() * 0.35,
        vy: -0.12 - Math.random() * 0.4,
        alpha: 0.35 + Math.random() * 0.65,
        phase: Math.random() * 6.28,
      }));
    };

    const draw = (now: number) => {
      if (!light.current || !seam.current) return;
      const age = started ? (now - started) / 1150 : 0;
      const t = still ? 1 : Math.min(1, Math.max(0, age));
      const intro = 1 - Math.pow(1 - t, 4);

      eased.x += (target.x - eased.x) * 0.055;
      eased.y += (target.y - eased.y) * 0.055;
      const scroll = Math.min(1, Math.max(0, window.scrollY / height));

      // Come in along the loader's cut, then turn onto the katana.
      const from = seamFor(width, height).angle;
      const angle = from + (rest.angle - from) * intro + eased.y * 0.09;
      const x = width / 2 + (rest.x - width / 2) * intro;
      const y = height / 2 + (rest.y - height / 2) * intro;
      const dir = { x: Math.cos(angle), y: Math.sin(angle) };
      const away = { x: dir.y, y: -dir.x };
      const idle = still ? 0 : Math.sin(now * 0.0007) * width * 0.004;
      const shift = -eased.x * width * 0.13 + idle + scroll * (width + height) * 0.62;
      const cx = x + away.x * shift;
      const cy = y + away.y * shift;
      const reach = (width + height) * 2;
      const point = (along: number, off: number) =>
        `${(cx + dir.x * along + away.x * off).toFixed(1)}px ${(cy + dir.y * along + away.y * off).toFixed(1)}px`;
      light.current.style.clipPath = `polygon(${point(-reach, 0)}, ${point(reach, 0)}, ${point(reach, reach)}, ${point(-reach, reach)})`;
      if (halo.current) {
        halo.current.style.clipPath = `polygon(${point(-reach, 0)}, ${point(reach, 0)}, ${point(reach, -reach)}, ${point(-reach, -reach)})`;
        halo.current.style.opacity = "1";
      }
      seam.current.style.transform = `translate(${cx}px, ${cy}px) rotate(${angle}rad)`;
      seam.current.style.opacity = "1";

      if (ctx && specks.length) {
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = "#fff";
        gust.x *= 0.94;
        gust.y *= 0.94;
        for (const s of specks) {
          s.x += s.vx + gust.x * s.size * 0.4 + Math.sin(now * 0.001 + s.phase) * 0.18;
          s.y += s.vy + gust.y * s.size * 0.4;
          if (s.x > width + 6) s.x = -6;
          if (s.x < -6) s.x = width + 6;
          if (s.y < -6) s.y = height + 6;
          if (s.y > height + 6) s.y = -6;
          ctx.globalAlpha = s.alpha;
          ctx.fillRect(s.x, s.y, s.size, s.size);
        }
      }
    };

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let drawn = 0;
    const loop = (now: number) => {
      const settled = started > 0 && now - started > 1300;
      if (!coarse || !settled || now - drawn > 30) {
        draw(now);
        drawn = now;
      }
      frame = visible ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!started) started = performance.now();
    };

    measure();
    if (still) {
      draw(0);
    } else {
      frame = requestAnimationFrame(loop);
    }
    if (booted) start();
    else window.addEventListener(REVEAL_EVENT, start, { once: true });
    // If the loader never reports in, don't hold the hero back.
    const fallback = window.setTimeout(start, 9000);

    const onMove = (event: PointerEvent) => {
      const nextX = (event.clientX / window.innerWidth - 0.5) * 2;
      const nextY = (event.clientY / window.innerHeight - 0.5) * 2;
      gust.x = Math.max(-7, Math.min(7, gust.x + (nextX - target.x) * 9));
      gust.y = Math.max(-7, Math.min(7, gust.y + (nextY - target.y) * 9));
      target.x = nextX;
      target.y = nextY;
    };
    const onLeave = () => {
      target.x = 0;
      target.y = 0;
    };
    if (!still) {
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
    }

    const resize = new ResizeObserver(() => {
      measure();
      if (still) draw(0);
    });
    resize.observe(el);
    resize.observe(art);
    if (word.current) resize.observe(word.current);
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && !still) frame = requestAnimationFrame(loop);
    });
    watch.observe(el);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(fallback);
      window.removeEventListener(REVEAL_EVENT, start);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      resize.disconnect();
      watch.disconnect();
    };
  }, []);

  return (
    <section ref={root} className="hero">
      <div ref={light} className="hero-light" />
      <div className="hero-mix">
        {image.startsWith("data:") ? (
          // An administrator's own picture: sizes are unknown, so it scales to fit.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={figure as unknown as React.RefObject<HTMLImageElement>}
            src={image}
            alt=""
            className="hero-figure object-contain"
          />
        ) : (
        <Image
          ref={figure}
          src={image}
          alt="A masked ronin in a straw hat and tactical armour, katana drawn"
          width={1248}
          height={1888}
          priority
          sizes="(max-aspect-ratio: 1/1) 80vw, 50vw"
          className="hero-figure"
        />
        )}
        <h1>
          <span className="sr-only">Revenant Ronins</span>
          <span
            aria-hidden="true"
            className="gutter absolute top-4 left-0 font-display text-[12.9vw] leading-[0.95] wide:top-[2.4vw] wide:text-[min(12.6vw,27vh)]"
          >
            REVENANT
          </span>
        </h1>
        <div className="gutter absolute top-1/2 left-0 hidden -translate-y-[38%] wide:block">
          {left}
        </div>
        <div className="gutter absolute inset-x-0 bottom-[5.6rem] flex flex-col gap-4 nav:bottom-8 wide:bottom-[2vw] wide:items-end wide:gap-[3.4vh]">
          <span
            ref={word}
            aria-hidden="true"
            className="self-end font-display text-[12.9vw] leading-[0.95] wide:order-2 wide:text-[min(12.6vw,27vh)]"
          >
            RONINS
          </span>
          <div className="wide:order-1 wide:max-w-[22rem] wide:text-right">{right}</div>
        </div>
      </div>
      {/* The neon around RONINS. It sits outside the blend, because Safari mixes a
          blended text shadow into the letters, and only on the dark side. */}
      <div ref={halo} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0">
        <span className="absolute top-0 left-0 font-display text-[12.9vw] leading-[0.95] text-transparent [text-shadow:0_0_0.14em_rgb(255_255_255/.5),0_0_0.55em_rgb(255_255_255/.34)] will-change-transform wide:text-[min(12.6vw,27vh)]">
          RONINS
        </span>
      </div>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full mix-blend-difference"
      />
      <div ref={seam} aria-hidden="true" className="hero-seam pointer-events-none" />
    </section>
  );
}
