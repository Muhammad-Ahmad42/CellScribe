import type { AnchorHTMLAttributes } from "react";

type GalleryLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};

export function GalleryLink({ href, ...rest }: GalleryLinkProps) {
  return <a data-area={href} {...rest} />;
}
// The gallery's link for the kit's link prop: an anchor with no address, so the board navigates nowhere.
