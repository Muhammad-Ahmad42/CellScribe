import { parseAsUuid } from "./uuid-query";

export const QUARANTINE_QUERY = { email: parseAsUuid };
// F7's one query value in the address (F7 §1): ?email=<id> selects a held email, and nothing in it is read as anything else.
