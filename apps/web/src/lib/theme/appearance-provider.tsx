"use client";

import { ThemeProvider } from "next-themes";
import { useState, type ReactNode } from "react";

import { DEFAULT_THEME, THEME_STORAGE_KEY, THEMES } from "./appearance";

type AppearanceProviderProps = { nonce?: string; children: ReactNode };

export function AppearanceProvider({
  nonce,
  children,
}: AppearanceProviderProps) {
  const [documentNonce] = useState(nonce);
  return (
    <ThemeProvider
      attribute="data-theme"
      themes={[...THEMES]}
      defaultTheme={DEFAULT_THEME}
      enableSystem={false}
      enableColorScheme={false}
      storageKey={THEME_STORAGE_KEY}
      disableTransitionOnChange
      nonce={documentNonce}
    >
      {children}
    </ThemeProvider>
  );
}
// Sets data-theme before first paint from the stored appearance, keeping the document's first nonce for next-themes.
