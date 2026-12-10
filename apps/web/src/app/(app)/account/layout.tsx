import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { SettingsLayout } from "@/components/layout/settings-layout";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

import { readFrame } from "../_frame/read-frame";

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { words, slots, counts } = await readFrame();
  return (
    <StoreRegistryProvider scope="account">
      <AppShell words={words} slots={slots} counts={counts}>
        <SettingsLayout words={words}>{children}</SettingsLayout>
      </AppShell>
    </StoreRegistryProvider>
  );
}
// The account layout (C1 §4.5, P53): a registry, the last workspace's frame and counts with Settings current, and the settings menu.
