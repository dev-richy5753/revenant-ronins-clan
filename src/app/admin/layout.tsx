import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

/**
 * Each admin page checks the administrator session itself, so an unsigned-in
 * visitor is shown the login rather than an empty shell.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
