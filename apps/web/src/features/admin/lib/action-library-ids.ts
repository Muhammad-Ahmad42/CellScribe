export const ADD_ID = "action-library-add";

export const addIdFor = (cardKey: string) => `action-library-add-${cardKey}`;

export const cardHeadingId = (cardKey: string) =>
  `action-library-card-${cardKey}`;

export const titleId = (actionId: string) => `library-action-title-${actionId}`;

export const editId = (actionId: string) => `library-action-edit-${actionId}`;

export const retireId = (actionId: string) =>
  `library-action-retire-${actionId}`;

export const EMPTY_ADD_ID = "action-library-empty-add";

export const FORM_ID = "library-action-form";

export const CAUSE_FIELD_ID = "library-action-cause";

export const ADD_HINT_ID = "library-action-add-hint";

export const parameterId = (index: number) => `library-action-hint-${index}`;

export function focusFirstInvalidField(frames = 10): void {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLElement>(
      `#${FORM_ID} [aria-invalid="true"]`,
    );
    if (field) field.focus();
    else if (frames > 1) focusFirstInvalidField(frames - 1);
  });
}
// The element IDs J13 moves focus to (J13 §12): the openers, a card's heading, a row's title and buttons, the form's first error.
