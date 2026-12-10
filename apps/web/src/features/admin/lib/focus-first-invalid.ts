const FIRST_INVALID = '[role="dialog"] [aria-invalid="true"]';
const FRAMES = 10;

export function focusFirstInvalid(frames = FRAMES): void {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLElement>(FIRST_INVALID);
    if (field) field.focus();
    else if (frames > 1) focusFirstInvalid(frames - 1);
  });
}
// Focuses the open dialog's first field in error once the errors are drawn, waiting up to ten frames for them (O12 §12).
