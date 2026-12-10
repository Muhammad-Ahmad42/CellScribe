export const SETTINGS_FORM = "data-agent-settings-form";

export function focusFirstInvalid(): void {
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(`[${SETTINGS_FORM}] [aria-invalid="true"]`)
      ?.focus(),
  );
}
// Focus on the first invalid control of a J10 form once its errors show (J10 §12), Selects included, which the form cannot focus.
