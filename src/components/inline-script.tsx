"use client";

/**
 * Runs once, while the HTML is still being parsed. In the browser React would
 * warn about a script it can't execute, so there it's marked as plain text.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
