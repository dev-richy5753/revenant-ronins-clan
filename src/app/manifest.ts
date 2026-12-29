import type { MetadataRoute } from "next";

/** Lets members add the clan to their home screen, next to the game. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Revenant Ronins",
    short_name: "Ronins",
    description: "Leaderboard, duels and scrims for the Revenant Ronins.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
