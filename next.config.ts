import type { NextConfig } from "next";

const NO_STORE = [
  {
    key: "Cache-Control",
    value: "private, no-store, max-age=0, must-revalidate",
  },
  {
    key: "Referrer-Policy",
    value: "same-origin",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/admin", headers: NO_STORE },
      { source: "/admin/:path*", headers: NO_STORE },
      { source: "/login", headers: NO_STORE },
      { source: "/join", headers: NO_STORE },
      { source: "/hq", headers: NO_STORE },
      { source: "/settings", headers: NO_STORE },
      { source: "/command", headers: NO_STORE },
      { source: "/api/:path*", headers: NO_STORE },
    ];
  },
};

export default nextConfig;
