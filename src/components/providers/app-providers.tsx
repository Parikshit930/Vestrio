"use client";

import * as React from "react";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { PwaProvider } from "@/components/providers/pwa-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            className:
              "!rounded-xl !border !border-[var(--border)] !bg-[var(--surface)] !text-[var(--fg)] !shadow-lg",
          }}
        />
        <PwaProvider />
      </MotionConfig>
    </ThemeProvider>
  );
}
