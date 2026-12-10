export const OTHER_FIELD_ID = "cause-feedback-other";

const FIELDS = {
  choice: 'input[name="choice"]',
  other: `#${OTHER_FIELD_ID}`,
  note: 'textarea[name="note"]',
} as const;

export function focusCauseField(field: keyof typeof FIELDS): boolean {
  const found = document.querySelector<HTMLElement>(FIELDS[field]);
  found?.focus();
  return found !== null;
}
// Focus on the first field of O8's reject form that refused its value (O8 §8): the first radio, the list or the note.
