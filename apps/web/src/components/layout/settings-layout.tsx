"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { entryForPath } from "@/lib/navigation";

import type { FrameWords } from "./frame/frame-words";
import { useSettingsMenu } from "./frame/use-settings-menu";
import { SettingsMenu } from "./settings-menu";

type SettingsLayoutProps = { words: FrameWords; children: ReactNode };

export function SettingsLayout({ words, children }: SettingsLayoutProps) {
  const entry = entryForPath(usePathname() ?? "");
  const current = entry?.settings ? entry.id : null;
  const groups = useSettingsMenu(words, current);
  if (!current || groups.length === 0) return children;
  const menu = {
    label: words.areas.settings,
    groups,
    currentLabel: words.pages[current],
    link: Link,
  };
  return (
    <div className="flex flex-col gap-page-region laptop:flex-row laptop:items-start">
      <SettingsMenu
        {...menu}
        form="column"
        className="hidden laptop:sticky laptop:top-topbar-app laptop:flex laptop:max-h-side-view laptop:overflow-y-auto"
      />
      <SettingsMenu {...menu} form="disclosure" className="laptop:hidden" />
      <div className="flex min-w-0 flex-1 flex-col gap-page-region">
        {children}
      </div>
    </div>
  );
}
// A settings page's layout (C1 §4.4, P71): the settings menu first, then the page's column; side by side from 1024, stacked below.
