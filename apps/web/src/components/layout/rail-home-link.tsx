import { Logo } from "@/components/ui/logo";
import { TOUCH_TARGET } from "@/components/ui/touch-target";
import { tv } from "@/lib/styling/variants";

import type { LinkComponent } from "./nav-item";

export type RailHome = { href: string; label: string; wordmark: string };

const homeLink = tv({
  base: `${TOUCH_TARGET} relative mb-rail-logo-after flex h-rail-logo items-center gap-rail-wordmark px-2 text-rail-text-strong no-underline focus-visible:focus-ring`,
  variants: { compact: { true: "mb-2 h-auto px-0" } },
});

type RailHomeLinkProps = {
  home: RailHome;
  link?: LinkComponent;
  compact?: boolean;
};

export function RailHomeLink({ home, link, compact }: RailHomeLinkProps) {
  const Anchor = link ?? "a";
  return (
    <Anchor
      href={home.href}
      aria-label={home.label}
      className={homeLink({ compact })}
    >
      <Logo size={compact ? "sm" : "bare"} />
      {compact ? null : <span className="text-wordmark">{home.wordmark}</span>}
    </Anchor>
  );
}
// The rail's logo row (C1, P243): the bare emerald bars and the wordmark, linking to the start page; the icon rail shows the tile alone.
