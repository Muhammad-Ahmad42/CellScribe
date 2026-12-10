import type { PluralForms } from "./workspace-choices";

export interface WorkspaceSwitcherWords {
  trigger: string;
  menuLabel: string;
  sheetTitle: string;
  optionName: string;
  currentOption: string;
  roleDetail: string;
  allWorkspaces: string;
  note: string;
  search: {
    label: string;
    placeholder: string;
    noMatch: string;
    shown: PluralForms;
  };
  empty: {
    title: string;
    admin: string;
    member: string;
    manage: string;
  };
}

export type ReadWord = (key: string) => string;

export function workspaceSwitcherWords(read: ReadWord): WorkspaceSwitcherWords {
  return {
    trigger: read("switcher.trigger"),
    menuLabel: read("switcher.menuLabel"),
    sheetTitle: read("switcher.sheetTitle"),
    optionName: read("switcher.optionName"),
    currentOption: read("switcher.currentOption"),
    roleDetail: read("switcher.roleDetail"),
    allWorkspaces: read("switcher.allWorkspaces"),
    note: read("switcher.note"),
    search: {
      label: read("switcher.search.label"),
      placeholder: read("switcher.search.placeholder"),
      noMatch: read("switcher.search.noMatch"),
      shown: {
        one: read("switcher.search.shownOne"),
        other: read("switcher.search.shownOther"),
      },
    },
    empty: {
      title: read("switcher.empty.title"),
      admin: read("switcher.empty.admin"),
      member: read("switcher.empty.member"),
      manage: read("switcher.empty.manage"),
    },
  };
}
// O1's words: the shape the layout passes, built from the workspaces namespace by a raw reader so placeholders stay for the client.
