export function focusTitle(event: Event) {
  event.preventDefault();
  const title = (event.target as HTMLElement).querySelector("h2");
  if (!title) return;
  title.tabIndex = -1;
  title.focus();
}
// First focus of a dialog that opens on its title (O5 §12, O8 §12): the heading takes it, so the figure or the cause is read first.
