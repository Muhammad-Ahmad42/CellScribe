import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { SettingsLayout } from "@/components/layout/settings-layout";
import { SessionScopeProvider } from "@/lib/session";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

import { readFrame } from "../../_frame/read-frame";

type OrganisationLayoutProps = {
  children: ReactNode;
  params: Promise<{ organisationId: string }>;
};

export default async function OrganisationLayout({
  children,
  params,
}: OrganisationLayoutProps) {
  const { organisationId } = await params;
  const { words, slots, counts } = await readFrame();
  return (
    <SessionScopeProvider scope={{ organisationId }}>
      <StoreRegistryProvider scope={`organisation:${organisationId}`}>
        <AppShell words={words} slots={slots} counts={counts}>
          <SettingsLayout words={words}>{children}</SettingsLayout>
        </AppShell>
      </StoreRegistryProvider>
    </SessionScopeProvider>
  );
}
// The organisation layout (C1 §4.5, P53): its scope and registry, the last workspace's frame and counts with Settings current, the menu.
