import type {
  OrganisationDetailsValues,
  OrganisationField,
} from "../schemas/organisation-details-schema";
import type { Organisation } from "../schemas/organisation-schema";
import {
  type OrganisationStore,
  saveOrganisation,
} from "../store/organisation-store";
import { applyFailure, type Banner } from "./apply-failure";
import { changesOf, FIELD_ORDER } from "./organisation-form-lib";
import type { OrganisationWords } from "./organisation-words";
import { failureOf } from "./write-failure";

export interface SaveContext {
  organisationId: string;
  organisation: Organisation;
  store: OrganisationStore;
  words: OrganisationWords;
  rateLimited: string;
  setBusy(busy: boolean): void;
  setBanner(banner: Banner | null): void;
  toast(message: string): void;
  setError(field: OrganisationField, message: string): void;
  focus(field: OrganisationField): void;
  finish(): Promise<void>;
}

const asField = (name: string): OrganisationField | null =>
  FIELD_ORDER.find((field) => field === name) ?? null;

export async function runSave(
  context: SaveContext,
  values: OrganisationDetailsValues,
): Promise<void> {
  const { organisationId, organisation, store, words } = context;
  context.setBanner(null);
  const update = changesOf(values, organisation);
  context.setBusy(true);
  if (Object.keys(update).length === 0) return context.finish();
  const outcome = await saveOrganisation(store, organisationId, update);
  if (outcome.ok) return context.finish();
  context.setBusy(false);
  if (outcome.error.status === 412) void store.getState().refresh();
  const failure = failureOf(outcome.error, {
    failed: words.saveFailed,
    timeout: words.timeout,
    conflict: words.conflict,
    rateLimited: context.rateLimited,
  });
  applyFailure(failure, {
    banner: context.setBanner,
    toast: context.toast,
    field(pointer, message) {
      const field = asField(pointer);
      if (field) context.setError(field, message);
      return field;
    },
    focus: context.focus,
  });
}
// B2's save without React (B2 §7): no write when nothing changed, else PATCH with If-Match, then the answer or the failure shown.
