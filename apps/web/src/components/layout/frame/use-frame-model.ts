"use client";

import { usePathname } from "next/navigation";
import { useMemo } from "react";

import { useFrameScope, useFrameWorkspace } from "@/lib/frame";
import { useNavigationAccess } from "@/lib/navigation";
import { useMe, useSessionStatus } from "@/lib/session";

import { type FrameModel, frameModel } from "./frame-model";
import type { FrameWords } from "./frame-words";

export function useFrameModel(words: FrameWords): FrameModel {
  const me = useMe();
  const { status } = useSessionStatus();
  const pathname = usePathname() ?? "";
  const workspace = useFrameWorkspace();
  const frameScope = useFrameScope();
  const frameAccess = useNavigationAccess(frameScope);
  const pageAccess = useNavigationAccess();
  return useMemo(
    () =>
      frameModel({
        me,
        status,
        pathname,
        words,
        workspace,
        frameScope,
        frameAccess,
        pageAccess,
      }),
    [
      me,
      status,
      pathname,
      words,
      workspace,
      frameScope,
      frameAccess,
      pageAccess,
    ],
  );
}
// Reads the session, the address and the frame's workspace, and gives the frame its model, kept while nothing it reads changes.
