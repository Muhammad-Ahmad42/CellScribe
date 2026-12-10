"use client";

import { useMemo } from "react";

import type { SettingsMenuGroup } from "@/components/layout/settings-menu";
import { type NavId, SETTINGS_GROUPS } from "@/config/navigation";
import { useFrameScope } from "@/lib/frame";
import {
  accessFor,
  type NavigationAccess,
  paramsFor,
  settingsGroups,
  tryHrefFor,
  useNavigationAccess,
} from "@/lib/navigation";
import {
  type Me,
  type SessionScope,
  useMe,
  useSessionScope,
} from "@/lib/session";

import type { FrameWords } from "./frame-words";

interface MenuInput {
  me: Me | null;
  frameScope: SessionScope | null;
  pageScope: SessionScope | null;
  frameAccess: NavigationAccess;
}

function organisationScopeOf({
  me,
  frameScope,
  pageScope,
}: MenuInput): SessionScope | null {
  if (pageScope && "organisationId" in pageScope) return pageScope;
  if (frameScope && "workspaceId" in frameScope) return null;
  const held = me?.organisations.find(({ is_admin }) => is_admin);
  return held ? { organisationId: held.id } : null;
}

export function settingsMenuGroups(
  input: MenuInput,
  words: FrameWords,
  currentId: NavId | null,
): SettingsMenuGroup[] {
  const { me, frameScope } = input;
  const ownScope = organisationScopeOf(input);
  const fromFrame = settingsGroups(input.frameAccess);
  const fromOwn = ownScope ? settingsGroups(accessFor(me, ownScope)) : [];
  const params = {
    ...paramsFor(me, frameScope),
    ...(ownScope ? paramsFor(me, ownScope) : {}),
  };
  return SETTINGS_GROUPS.flatMap((group) => {
    const source = group === "organisation" && ownScope ? fromOwn : fromFrame;
    const found = source.find((each) => each.group === group);
    const entries = (found?.entries ?? []).flatMap((entry) => {
      const href = tryHrefFor(entry.id, params, entry.settings?.search);
      const label = words.pages[entry.id];
      if (!href || !label) return [];
      return [{ id: entry.id, label, href, current: entry.id === currentId }];
    });
    if (!entries.length) return [];
    return [{ id: group, title: words.groups[group], entries }];
  });
}

export function useSettingsMenu(
  words: FrameWords,
  currentId: NavId | null,
): SettingsMenuGroup[] {
  const me = useMe();
  const frameScope = useFrameScope();
  const pageScope = useSessionScope();
  const frameAccess = useNavigationAccess(frameScope);
  return useMemo(
    () =>
      settingsMenuGroups(
        { me, frameScope, pageScope, frameAccess },
        words,
        currentId,
      ),
    [me, frameScope, pageScope, frameAccess, words, currentId],
  );
}
// The settings menu's groups (C1 §4.4): workspace and account from the frame; the organisation from the path, else the one administered.
