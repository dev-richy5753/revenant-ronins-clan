import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { BootLoader } from "@/components/boot-loader";
import { CutProvider } from "@/components/cut";
import { Footer } from "@/components/footer";
import { InlineScript } from "@/components/inline-script";
import { Nav } from "@/components/nav";
import { SessionBridge } from "@/components/session-bridge";
import { ToastProvider } from "@/components/toast";
import { getCurrentUser } from "@/lib/auth";
import { toFighter } from "@/lib/queries";
import "./globals.css";

const dela = localFont({
  src: "../fonts/dela-latin.woff2",
  variable: "--font-dela",
  weight: "400",
});
/** Just the four characters of the clan's name in Japanese. */
const kanji = localFont({
  src: "../fonts/dela-kanji.woff2",
  variable: "--font-kanji",
  weight: "400",
  preload: false,
  adjustFontFallback: false,
});
const archivo = localFont({
  src: "../fonts/archivo-latin.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

const DESCRIPTION =
  "A Call of Duty: Mobile clan. Multiplayer and Battle Royale mains, T1 players, scrims, duels and one leaderboard.";

/** Links shared to Discord need full URLs, so they're built from the request. */
async function siteUrl() {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const protocol = list.get("x-forwarded-proto")?.split(",")[0].trim() ?? "http";
  const url = `${protocol}://${host}`;
  return URL.canParse(url) ? new URL(url) : new URL("http://localhost:3000");
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: await siteUrl(),
    title: { default: "Revenant Ronins", template: "%s · Revenant Ronins" },
    description: DESCRIPTION,
    openGraph: {
      type: "website",
      siteName: "Revenant Ronins",
      description: DESCRIPTION,
      images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Revenant Ronins" }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html
      lang="en"
      className={`${dela.variable} ${kanji.variable} ${archivo.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Runs before first paint so returning visitors never see the loader. */}
        <InlineScript
          html={
            "try{if(sessionStorage.getItem('rr-booted'))document.documentElement.dataset.booted='1'}catch(e){}"
          }
        />
        <noscript>
          <style>{"#boot{display:none}"}</style>
        </noscript>
      </head>
      <body className="antialiased">
        <SessionBridge />
        <BootLoader />
        <a
          href="#main"
          className="sr-only z-[90] bg-white px-4 py-3 font-bold text-black focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <ToastProvider>
          <CutProvider>
            <Nav user={user ? { ...toFighter(user), role: user.role } : null} />
            <div id="page">
              <main id="main">{children}</main>
              <Footer />
            </div>
          </CutProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
