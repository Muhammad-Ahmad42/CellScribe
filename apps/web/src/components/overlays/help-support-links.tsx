"use client";

import Link from "next/link";

import { Icon } from "@/components/ui/icon";
import { chevronRightGlyph, externalLinkGlyph } from "@/components/ui/icons";

import type { HelpMenuWords } from "./help-menu-words";
import { menuItemStyles } from "./menu-panel";

type HelpSupportLinksProps = {
  words: HelpMenuWords;
  serviceHealthHref: string | null;
  supportUrl: string | null;
  statusUrl: string | null;
  onLeave: () => void;
};

function external(href: string, label: string, newTab: string) {
  const mail = href.startsWith("mailto:");
  return (
    <li className="flex">
      <a
        href={href}
        {...(mail
          ? {}
          : {
              target: "_blank",
              rel: "noopener noreferrer",
              "aria-label": `${label}${newTab}`,
            })}
        className={menuItemStyles()}
      >
        {label}
        <Icon glyph={externalLinkGlyph} className="ms-auto text-text-muted" />
      </a>
    </li>
  );
}

export function HelpSupportLinks({
  words,
  serviceHealthHref,
  supportUrl,
  statusUrl,
  onLeave,
}: HelpSupportLinksProps) {
  if (!serviceHealthHref && !supportUrl && !statusUrl) return null;
  return (
    <ul className="flex flex-col gap-menu-stack">
      {serviceHealthHref ? (
        <li className="flex">
          <Link
            href={serviceHealthHref}
            className={menuItemStyles()}
            onClick={onLeave}
          >
            {words.serviceHealth}
            <Icon
              glyph={chevronRightGlyph}
              className="ms-auto text-text-muted"
            />
          </Link>
        </li>
      ) : null}
      {supportUrl
        ? external(supportUrl, words.contactSupport, words.newTab)
        : null}
      {statusUrl
        ? external(statusUrl, words.serviceStatus, words.newTab)
        : null}
    </ul>
  );
}
// O4's support links: J21 when allowed, and the deployment's contact and status pages, in a new tab except a mailto contact.
