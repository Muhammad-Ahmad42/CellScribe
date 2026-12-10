export function replaceDocument(href: string): void {
  window.location.replace(href);
}
// Leaves for a page by a full load in place of this one (sign-out to A1), so the router cache and memory are dropped.
