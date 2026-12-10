import { getTranslations } from "next-intl/server";

import type { AppShellSlots } from "@/components/layout/app-shell";
import { readFrameWords } from "@/components/layout/frame/read-frame-words";
import { HelpMenuSlot } from "@/components/overlays/help-menu-slot";
import { helpMenuWords } from "@/components/overlays/help-menu-words";
import {
  NotificationsSlot,
  notificationsWords,
  UnreadFrameCount,
  UserMenuSlot,
  userMenuWords,
} from "@/features/account";
import { ApprovalsFrameCount } from "@/features/approvals";
import {
  WorkspaceSwitcherSlot,
  workspaceSwitcherWords,
} from "@/features/workspaces";

type Reader = Awaited<ReturnType<typeof getTranslations>>;

const raw = (t: Reader) => (key: string) => t.raw(key);

export async function readFrame() {
  const [words, workspaces, account, common, states, shell] = await Promise.all(
    [
      readFrameWords(),
      getTranslations("workspaces"),
      getTranslations("account"),
      getTranslations("common"),
      getTranslations("states"),
      getTranslations("shell"),
    ],
  );
  const switcher = workspaceSwitcherWords((key) => String(workspaces.raw(key)));
  const notifications = notificationsWords(
    raw(account),
    raw(common),
    raw(states),
    raw(shell),
  );
  const failed = words.menuFailed;
  const slots: AppShellSlots = {
    switcher: <WorkspaceSwitcherSlot words={switcher} failed={failed} />,
    help: <HelpMenuSlot words={helpMenuWords(raw(shell))} failed={failed} />,
    notifications: <NotificationsSlot words={notifications} failed={failed} />,
    userMenu: (
      <UserMenuSlot
        words={userMenuWords(raw(account), raw(states))}
        failed={failed}
      />
    ),
  };
  const counts = (
    <>
      <ApprovalsFrameCount />
      <UnreadFrameCount />
    </>
  );
  return { words, slots, counts };
}
// The frame's words, O1 to O4 in its slots and the two counts, read once on the server for the three signed-in layouts (private, unrouted).
