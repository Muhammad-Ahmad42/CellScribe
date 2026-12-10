import { Fragment, type HTMLAttributes, type ReactNode } from "react";

import type { Glyph } from "@/components/ui/icons";
import { Divider } from "@/components/ui/divider";
import { tv, type VariantProps } from "@/lib/styling/variants";

import { NavGroup } from "./nav-group";
import { NavItem, type LinkComponent } from "./nav-item";
import { RailHomeLink, type RailHome } from "./rail-home-link";

export type RailEntry = {
  id: string;
  label: string;
  href: string;
  icon: Glyph;
  current?: boolean;
  count?: string;
  countLabel?: string;
  pill?: ReactNode;
};

export type { RailHome };

export type RenderRailItem = (entry: RailEntry, item: ReactNode) => ReactNode;

const rail = tv({
  slots: {
    root: "relative isolate flex max-w-rail grow basis-rail flex-col gap-rail-items border-e border-rail-edge bg-rail-panel px-4 pt-rail-top pb-4 text-rail-text-strong panel-backdrop",
    group: "",
    divider: "mx-3 my-rail-divider",
  },
  variants: {
    compact: {
      true: {
        root: "w-rail-icon shrink-0 grow-0 basis-auto items-center gap-rail-icon-gap px-0 py-3",
        group: "items-center gap-rail-icon-gap",
      },
    },
  },
});

type RailProps = Omit<HTMLAttributes<HTMLElement>, "children"> &
  VariantProps<typeof rail> & {
    label: string;
    home?: RailHome;
    head?: ReactNode;
    art?: ReactNode;
    groups: readonly (readonly RailEntry[])[];
    foot?: readonly RailEntry[];
    link?: LinkComponent;
    renderItem?: RenderRailItem;
  };

type ItemsOptions = Pick<RailProps, "link" | "compact" | "renderItem">;

function items(
  entries: readonly RailEntry[],
  { link, compact, renderItem }: ItemsOptions,
) {
  return entries.map((entry) => {
    const { id, ...shown } = entry;
    const item = <NavItem link={link} compact={compact} {...shown} />;
    return <Fragment key={id}>{renderItem?.(entry, item) ?? item}</Fragment>;
  });
}

export function Rail({
  label,
  home,
  head,
  art,
  groups,
  foot,
  link,
  compact,
  renderItem,
  className,
  ...rest
}: RailProps) {
  const styles = rail({ compact });
  const shown = groups.filter((group) => group.length > 0);
  const options = { link, compact, renderItem };
  return (
    <nav aria-label={label} className={styles.root({ className })} {...rest}>
      {art}
      {head ??
        (home ? (
          <RailHomeLink home={home} link={link} compact={compact} />
        ) : null)}
      {shown.map((group, index) => (
        <Fragment key={group[0]?.id ?? index}>
          {index > 0 && !compact ? (
            <Divider tone="rail" className={styles.divider()} />
          ) : null}
          <NavGroup className={styles.group()}>
            {items(group, options)}
          </NavGroup>
        </Fragment>
      ))}
      {foot && foot.length > 0 ? (
        <NavGroup className={styles.group({ className: "mt-auto" })}>
          {items(foot, options)}
        </NavGroup>
      ) : null}
    </nav>
  );
}
// The rail (cs-rail): art behind it, the logo row or a head, groups split by dividers, the foot, and the icon form.
