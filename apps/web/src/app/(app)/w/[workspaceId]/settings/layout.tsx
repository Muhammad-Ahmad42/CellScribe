import type { ReactNode } from "react";

import { readFrameWords } from "@/components/layout/frame/read-frame-words";
import { SettingsLayout } from "@/components/layout/settings-layout";

export default async function WorkspaceSettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <SettingsLayout words={await readFrameWords()}>{children}</SettingsLayout>
  );
}
// The workspace settings pages' layout (C1 §4.4, P71): the settings menu first, then each page's column.
