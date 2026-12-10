import {
  FIELD_OF_POINTER,
  toRequest,
  type WorkspaceField,
  type WorkspaceValues,
} from "../schemas/create-workspace-schema";
import type { WorkspaceCreated } from "../schemas/organisation-schema";
import {
  createWorkspace,
  type WorkspaceCreateStore,
} from "../store/workspace-create-store";
import { applyFailure, type Banner } from "./apply-failure";
import { failureOf } from "./write-failure";
import type { WorkspaceFormWords } from "./workspace-form-words";

const MAILBOX_TAKEN = "/problems/mailbox-address-taken";

export interface CreateContext {
  organisationId: string;
  store: WorkspaceCreateStore;
  words: WorkspaceFormWords;
  rateLimited: string;
  setBusy(busy: boolean): void;
  setBanner(banner: Banner | null): void;
  toast(message: string): void;
  setError(field: WorkspaceField, message: string): void;
  focus(field: WorkspaceField): void;
  finish(created: WorkspaceCreated): Promise<void>;
}

export async function runCreate(
  context: CreateContext,
  values: WorkspaceValues,
): Promise<void> {
  const { organisationId, store, words } = context;
  context.setBanner(null);
  context.setBusy(true);
  const outcome = await createWorkspace(
    store,
    organisationId,
    toRequest(values),
  );
  if (outcome.ok && outcome.data) return context.finish(outcome.data);
  context.setBusy(false);
  if (outcome.ok) return;
  const { error } = outcome;
  const shaped =
    error.type === MAILBOX_TAKEN
      ? { ...error, fields: { mailbox_local_part: [words.mailboxTaken] } }
      : error;
  const failure = failureOf(shaped, {
    failed: words.createFailed,
    timeout: words.timeout,
    rateLimited: context.rateLimited,
  });
  applyFailure(failure, {
    banner: context.setBanner,
    toast: context.toast,
    field(pointer, message) {
      const field = FIELD_OF_POINTER[pointer];
      if (field) context.setError(field, message);
      return field ?? null;
    },
    focus: context.focus,
  });
}
// B3's creation without React (B3 §7): POST under its key, busy until it has landed; a taken address under its field, else a banner.
