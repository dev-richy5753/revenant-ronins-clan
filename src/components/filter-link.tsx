import Link from "next/link";
import type { ReactNode } from "react";

/** One option in a row of URL filters. Stays on the page, so no cut. */
export function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      replace
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`choice whitespace-nowrap ${active ? "relative z-10" : ""}`}
    >
      {children}
    </Link>
  );
}
