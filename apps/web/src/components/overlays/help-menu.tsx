"use client";

import { type KeyboardEvent, useId, useRef, useState } from "react";

import { IconButton } from "@/components/ui/icon-button";
import { circleHelpGlyph } from "@/components/ui/icons";
import { usePublicSettings } from "@/lib/session";

import type { HelpMenuWords } from "./help-menu-words";
import { HelpSupportLinks } from "./help-support-links";
import { Popover } from "./popover";
import { useHelpAccess } from "./use-help-access";

export type HelpMenuProps = {
  words: HelpMenuWords;
  defaultOpen?: boolean;
};

const SEPARATOR = "mx-menu-pad my-1 h-hairline shrink-0 bg-glass-line";

function tabsPastEnd(event: KeyboardEvent<HTMLDivElement>): boolean {
  if (event.key !== "Tab" || event.shiftKey) return false;
  const stops = event.currentTarget.querySelectorAll<HTMLElement>("a[href]");
  const last = stops.item(stops.length - 1) ?? event.currentTarget;
  return stops.length === 0 || event.target === last;
}

export function HelpMenu({ words, defaultOpen = false }: HelpMenuProps) {
  const [open, setOpen] = useState(defaultOpen);
  const heading = useRef<HTMLHeadingElement>(null);
  const ids = { page: useId(), support: useId() };
  const { entry, member, serviceHealthHref } = useHelpAccess();
  const { supportUrl, statusUrl } = usePublicSettings();
  const page = entry ? words.pages[entry.id] : undefined;
  const line = !member
    ? words.lines.noMembership
    : serviceHealthHref
      ? words.lines.admin
      : words.lines.member;
  return (
    <Popover
      trigger={
        <IconButton
          icon={circleHelpGlyph}
          iconSize="lg"
          label={words.trigger}
        />
      }
      label={words.heading}
      align="end"
      wide
      open={open}
      onOpenChange={setOpen}
      onKeyDown={(event) => {
        if (!tabsPastEnd(event)) return;
        event.preventDefault();
        setOpen(false);
      }}
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        heading.current?.focus();
      }}
      className="max-w-(--radix-popover-content-available-width) overflow-y-auto"
    >
      <h2
        ref={heading}
        tabIndex={-1}
        className="ps-menu-item-pad pe-1 pt-1 pb-2 text-card-heading outline-none"
      >
        {words.heading}
      </h2>
      {page ? (
        <>
          <section
            aria-labelledby={ids.page}
            className="flex flex-col gap-stack-text px-menu-item-pad pb-2"
          >
            <h3 id={ids.page} className="text-body font-medium">
              {page.title}
            </h3>
            <p className="text-secondary text-text-muted">{page.text}</p>
          </section>
          <span aria-hidden="true" className={SEPARATOR} />
        </>
      ) : null}
      <section aria-labelledby={ids.support} className="flex flex-col">
        <h3
          id={ids.support}
          className="px-menu-item-pad pt-2 pb-1 text-label text-text-muted"
        >
          {words.support}
        </h3>
        <p className="px-menu-item-pad pb-1 text-secondary">{line}</p>
        <HelpSupportLinks
          words={words}
          serviceHealthHref={member ? serviceHealthHref : null}
          supportUrl={supportUrl}
          statusUrl={statusUrl}
          onLeave={() => setOpen(false)}
        />
      </section>
    </Popover>
  );
}
// O4 (Navigation board look): the help button opens a popover with this page's help, how to reach support, and J21 for workspace admins.
