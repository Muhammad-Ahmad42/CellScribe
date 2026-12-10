"use client";

import type { ReactNode } from "react";

import {
  FrameCountsProvider,
  FrameScope,
  PageNavigationProvider,
} from "@/lib/frame";

import { FrameBody } from "./frame/frame-body";
import type { TopBarSlots } from "./frame/frame-top-bar";
import type { FrameWords } from "./frame/frame-words";

export type AppShellSlots = TopBarSlots;

type AppShellProps = {
  words: FrameWords;
  slots?: AppShellSlots;
  counts?: ReactNode;
  children: ReactNode;
};

export function AppShell({
  words,
  slots = {},
  counts,
  children,
}: AppShellProps) {
  return (
    <FrameCountsProvider>
      <PageNavigationProvider>
        <FrameScope>{counts}</FrameScope>
        <FrameBody words={words} slots={slots}>
          {children}
        </FrameBody>
      </PageNavigationProvider>
    </FrameCountsProvider>
  );
}
// The app frame C1: the counts the features fill, in the frame's workspace, and the frame around the page, with O1 to O4 in slots.
