"use client";

import "@/styles/globals.css";

import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { DEFAULT_THEME } from "@/lib/theme/appearance";
import { storedThemeName } from "@/lib/theme/stored-theme";
import { fontVariables } from "@/styles/fonts";

import states from "../../messages/en/states.json";

const unchanging = () => () => undefined;
const midnight = () => DEFAULT_THEME;

export default function GlobalError() {
  const theme = useSyncExternalStore(unchanging, storedThemeName, midnight);
  return (
    <html lang="en" data-theme={theme} className={fontVariables}>
      <body className="flex min-h-screen items-center justify-center bg-bg p-6 text-text">
        <main className="flex max-w-dialog flex-col items-start gap-3">
          <h1 className="font-semibold">{states.fatal.title}</h1>
          <p className="text-text-muted">{states.fatal.description}</p>
          <Button onClick={() => window.location.reload()}>
            {states.fatal.reload}
          </Button>
        </main>
      </body>
    </html>
  );
}
// The root error page (06 §14): its own html, body, fonts and the stored theme, one heading, one line and a reload button.
