import type { RecipientListPage } from "../schemas/choices-schema";

export interface ListsReadOptions {
  signal?: AbortSignal;
}

export interface RecipientListsService {
  listForReports(
    workspaceId: string,
    options?: ListsReadOptions,
  ): Promise<RecipientListPage>;
}
// The recipient lists service: the lists a report may go to (listRecipientLists with purpose=reports; O10 §6).
