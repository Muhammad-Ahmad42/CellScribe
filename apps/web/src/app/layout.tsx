import type { Metadata } from "next";
import { headers } from "next/headers";
import { getMessages, getTranslations } from "next-intl/server";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import type { ReactNode } from "react";

import { DemoDataBadge } from "@/components/feedback/demo-data-badge";
import { ToasterHost } from "@/components/feedback/toaster-host";
import { AmbientBackground } from "@/components/media/ambient-background";
import { SessionEndingGate } from "@/components/overlays/session-ending-gate";
import { sessionEndingWords } from "@/components/overlays/session-ending-words";
import { UnsavedGate } from "@/components/overlays/unsaved-gate";
import { unsavedWords } from "@/components/overlays/unsaved-words";
import { servesMockData } from "@/config/data-source";
import { MotionProvider } from "@/lib/motion/motion-provider";
import { StyleNonce } from "@/lib/security/style-nonce";
import { PublicSettingsProvider } from "@/lib/session/public-settings-provider";
import { SessionProvider } from "@/lib/session/session-provider";
import { DEFAULT_THEME, GROUND, GROUND_HEADER } from "@/lib/theme/appearance";
import { AppearanceProvider } from "@/lib/theme/appearance-provider";
import { ToastProvider } from "@/lib/toasts";
import { fontVariables } from "@/styles/fonts";
import "@/styles/globals.css";

import { DevLoader } from "./dev-loader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CellScribe",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const ground =
    requestHeaders.get(GROUND_HEADER) === "none" ? undefined : GROUND;
  const mock = servesMockData();
  const shell = await getTranslations("shell");
  const states = await getTranslations("states");
  const devWords = mock ? (await getMessages()).dev : undefined;
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      data-ground={ground}
      className={fontVariables}
      suppressHydrationWarning
    >
      <body>
        <StyleNonce nonce={nonce} />
        <AppearanceProvider nonce={nonce}>
          <MotionProvider nonce={nonce}>
            <SessionProvider>
              <PublicSettingsProvider>
                <ToastProvider>
                  {ground ? <AmbientBackground /> : null}
                  <UnsavedGate words={unsavedWords((key) => states.raw(key))}>
                    <div className="relative">
                      <NuqsAdapter>{children}</NuqsAdapter>
                    </div>
                    <SessionEndingGate
                      words={sessionEndingWords(
                        (key) => shell.raw(key),
                        (key) => states.raw(key),
                      )}
                    />
                  </UnsavedGate>
                  <ToasterHost
                    label={states("toasts.label")}
                    regionLabel={String(states.raw("toasts.region"))}
                  />
                  {mock ? <DevLoader words={devWords} /> : null}
                </ToastProvider>
              </PublicSettingsProvider>
            </SessionProvider>
          </MotionProvider>
        </AppearanceProvider>
        {mock ? <DemoDataBadge label={shell("demoData")} /> : null}
      </body>
    </html>
  );
}
// Root layout: html, theme, ground and fonts; appearance, motion, session, public settings and toast providers; O14; the badge and toolbar.
