"use client";

import type { Capability } from "@/config/capabilities";

import type { SharedWords } from "../lib/worklist-words";
import { GatedLink } from "./gated-link";

type EpisodeBannerLinkProps = {
  workspaceId: string;
  capability: Capability;
  href: string;
  label: string;
  words: SharedWords;
};

export function EpisodeBannerLink(props: EpisodeBannerLinkProps) {
  const { label, ...rest } = props;
  return (
    <GatedLink
      {...rest}
      kind="tertiary"
      size="sm"
      className="-my-1 ms-1 text-text underline"
    >
      {label}
    </GatedLink>
  );
}
// A D3 banner's link (D3 §7): small and underlined in the banner's text colour; without its capability, disabled with the reason.
