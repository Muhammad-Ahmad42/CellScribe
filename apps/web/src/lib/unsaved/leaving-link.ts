const MODIFIERS = ["metaKey", "ctrlKey", "shiftKey", "altKey"] as const;

export function leavingLink(event: MouseEvent): HTMLAnchorElement | null {
  if (event.button !== 0 || MODIFIERS.some((key) => event[key])) return null;
  if (!(event.target instanceof Element)) return null;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.hasAttribute("download")) return null;
  if (link.target && link.target !== "_self") return null;
  const to = new URL(link.href, window.location.href);
  if (to.origin !== window.location.origin) return null;
  return to.pathname === window.location.pathname ? null : link;
}
// The link whose click would open another page in place of this one, or null: another tab, a download, another site or the same page.
