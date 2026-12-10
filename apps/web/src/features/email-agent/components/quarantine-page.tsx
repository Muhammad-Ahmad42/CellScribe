"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { useZoneClock } from "@/lib/reads";

import { useDesktopPage } from "../hooks/use-desktop-page";
import { useQuarantineScreen } from "../hooks/use-quarantine-screen";
import type { QuarantineWords } from "../lib/quarantine-words";
import { EmailsFailure } from "./emails-failure";
import { HeldDrawer } from "./held-drawer";
import { HeldAside } from "./held-panel";
import { QuarantineBanner } from "./quarantine-banner";
import { QuarantineList } from "./quarantine-list";
import { QuarantineSettingsLink } from "./quarantine-settings-link";

export type QuarantinePageProps = {
  workspaceId: string;
  words: QuarantineWords;
  access: AccessWords;
};

export function QuarantinePage(props: QuarantinePageProps) {
  const { workspaceId, words, access } = props;
  const screen = useQuarantineScreen(workspaceId, words);
  const clock = useZoneClock(workspaceId);
  const wide = useDesktopPage();
  const { query, hold, read, actions } = screen;
  const { error, status } = hold.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId, page: words.title, title: words.error };
    const retry = hold.refresh;
    return (
      <EmailsFailure {...failure} {...{ error, access, onRetry: retry }} />
    );
  }
  const panel = {
    ...{ workspaceId, words, access, clock, read, onAct: screen.act },
    ...{ selected: query.email, loading: status === "loading" },
    ...{ allowedAt: actions.allowedAt, pending: actions.pending },
    onClose: screen.close,
  };
  const link = <QuarantineSettingsLink {...{ workspaceId, words }} />;
  return (
    <>
      <PageHeader title={words.title} description={words.line} actions={link} />
      <QuarantineBanner words={words} />
      <div className="flex flex-wrap items-start gap-page-region">
        <QuarantineList
          {...{ words, access, clock, hold }}
          selected={query.email}
          onSelect={query.select}
        />
        {status === "empty" ? null : wide ? (
          <HeldAside {...panel} />
        ) : (
          <HeldDrawer {...panel} />
        )}
      </div>
    </>
  );
}
// F7 Quarantine (F7 §4): the plain header, the view-only banner, the held emails and the selected one beside them or in a drawer.
