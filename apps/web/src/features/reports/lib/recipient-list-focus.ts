export function focusDrawerHeading(event: Event) {
  event.preventDefault();
  const heading = (event.target as HTMLElement).querySelector("h2");
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus();
}

export function focusLater(selector: string) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(selector)?.focus();
  });
}
// J11's focus moves (J11 §7, §12): the drawer opens on its heading, and a closed drawer or a new row hands focus on after a frame.
