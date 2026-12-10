"use client";

import { useForm } from "react-hook-form";

import type { FilterName } from "../lib/filters-words";
import {
  EMPTY_DRAFT,
  type IssueFiltersDraft,
} from "../schemas/issue-filters-schema";

const fieldSelector = (name: FilterName | null) =>
  name
    ? `[data-filter-field="${name}"] :is(input, button)`
    : "[data-filter-field] :is(input, button)";

export function focusFilterField(event: Event, name: FilterName | null) {
  event.preventDefault();
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(fieldSelector(name))?.focus(),
  );
}

export function useFiltersDraft(
  filters: IssueFiltersDraft,
  onApply: (draft: IssueFiltersDraft) => void,
) {
  const form = useForm<IssueFiltersDraft>({ defaultValues: filters });
  const submit = form.handleSubmit((draft) => onApply(draft));
  return {
    control: form.control,
    submit: () => void submit(),
    clear: () =>
      form.reset({ ...EMPTY_DRAFT, period: form.getValues("period") }),
  };
}
// O15's draft (O15 §7): the filters held in React Hook Form until Apply, Clear all emptying it, and focus on the opening field.
