"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

type Toast = { id: number; text: string };
const ToastContext = createContext<(text: string) => void>(() => undefined);

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef(0);

  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), text });
    timer.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 nav:bottom-8"
      >
        {toast ? (
          <p
            key={toast.id}
            className="bg-white py-3 pr-8 pl-5 font-semibold text-black shadow-[0_0_40px_rgb(255_255_255/.35)]"
            style={{ animation: "toast-in .4s var(--ease-blade) both" }}
          >
            {toast.text}
          </p>
        ) : null}
      </div>
    </ToastContext>
  );
}
