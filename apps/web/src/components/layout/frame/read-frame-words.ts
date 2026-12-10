import { getLocale, getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { navEntry, SETTINGS_ORDER } from "@/config/navigation";
import * as z from "@/lib/zod";

import {
  type FrameWords,
  frameMessagesSchema,
  pluralWords,
} from "./frame-words";

const messagesSchema = z.object({ shell: frameMessagesSchema });

type Translate = Awaited<ReturnType<typeof getTranslations<"shell">>>;

function settingsPages(shell: Translate) {
  return Object.fromEntries(
    SETTINGS_ORDER.map((id) => [id, shell(navEntry(id).title)]),
  );
}

export async function readFrameWords(): Promise<FrameWords> {
  const { shell: raw } = messagesSchema.parse(await getMessages());
  const shell = await getTranslations("shell");
  const locale = await getLocale();
  return {
    ...raw.frame,
    locale,
    areas: raw.titles.areas,
    groups: raw.titles.settings,
    pages: settingsPages(shell),
    counts: raw.counts,
    announce: {
      approvals: pluralWords(
        (count) => shell("counts.approvals.announce", { count }),
        locale,
      ),
      unread: pluralWords(
        (count) => shell("counts.notifications.announce", { count }),
        locale,
      ),
    },
    access: await readAccessWords(),
  };
}
// Reads the frame's words on the server, checked by Zod: its own, the counts, the area and settings titles and A8's error lines.
