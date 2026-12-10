import type { RailHome } from "@/components/layout/rail";
import type { AreaId, RailGroup, RailIcon } from "@/config/navigation";
import {
  type AreaItem,
  bottomBarItems,
  currentArea,
  type NavigationAccess,
  paramsFor,
  railItems,
  sheetItems,
  START_PATH,
  startHrefOf,
  tryHrefFor,
} from "@/lib/navigation";
import type {
  Me,
  MeWorkspace,
  SessionScope,
  SessionStatus,
} from "@/lib/session";

import { type FrameWords, initialsOf } from "./frame-words";

export type FrameStatus = "loading" | "ready" | "error";

export interface FrameItem {
  area: AreaId;
  label: string;
  href: string;
  icon: RailIcon;
  group: RailGroup;
  current: boolean;
}

export interface FrameModel {
  status: FrameStatus;
  home: RailHome;
  items: readonly FrameItem[];
  bottomBar: readonly FrameItem[];
  more: readonly FrameItem[];
  areaLabel: string | null;
  switcher: { name: string } | null;
  initials: string | null;
}

export interface FrameInput {
  me: Me | null;
  status: SessionStatus;
  pathname: string;
  words: FrameWords;
  workspace: MeWorkspace | null;
  frameScope: SessionScope | null;
  frameAccess: NavigationAccess;
  pageAccess: NavigationAccess;
}

function frameStatus({ me, status }: FrameInput): FrameStatus {
  if (status === "error") return "error";
  return status === "ready" && me ? "ready" : "loading";
}

function homeOf({ workspace, words }: FrameInput): RailHome {
  const href = workspace ? startHrefOf(workspace) : START_PATH;
  return { href, label: words.home, wordmark: words.wordmark };
}

function switcherOf({ me, workspace, frameScope }: FrameInput) {
  if (workspace) return { name: workspace.name };
  const organisationId =
    frameScope && "organisationId" in frameScope
      ? frameScope.organisationId
      : null;
  const organisation = me?.organisations.find(
    ({ id }) => id === organisationId,
  );
  return organisation ? { name: organisation.name } : null;
}

function itemsOf(input: FrameInput, current: AreaId | null) {
  const params = paramsFor(input.me, input.frameScope);
  return (list: readonly AreaItem[]): FrameItem[] =>
    list.flatMap(({ area, target, rail }) => {
      const search = target.settings?.search;
      const href = tryHrefFor(target.id, params, search);
      if (!href) return [];
      const label = input.words.areas[area];
      const { icon, group } = rail;
      return [{ area, label, href, icon, group, current: area === current }];
    });
}

export function frameModel(input: FrameInput): FrameModel {
  const status = frameStatus(input);
  const ready = status === "ready";
  const area = ready ? currentArea(input.pathname, input.pageAccess) : null;
  const toItems = itemsOf(input, area);
  const access = input.frameAccess;
  return {
    status,
    home: homeOf(input),
    items: ready ? toItems(railItems(access)) : [],
    bottomBar: ready ? toItems(bottomBarItems(access)) : [],
    more: ready ? toItems(sheetItems(access, "more")) : [],
    areaLabel: area ? input.words.areas[area] : null,
    switcher: ready ? switcherOf(input) : null,
    initials: input.me ? initialsOf(input.me.user.display_name) : null,
  };
}
// What the frame draws (C1 §4, §10): its status, the logo's start page, the areas in rail, bottom bar and More order, and the current one.
