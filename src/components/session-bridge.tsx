"use client";

import { useLayoutEffect } from "react";
import { installSessionBridge } from "@/lib/client";

/** Keeps same-origin fetches wired with fallback session headers in iframes. */
export function SessionBridge() {
  useLayoutEffect(() => {
    installSessionBridge();
  }, []);
  return null;
}
