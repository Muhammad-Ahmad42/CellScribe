import { parseAsUuid } from "./uuid-query";

export const COMPLAINTS_QUERY = { complaint: parseAsUuid };

export const COMPLAINTS_PAGE_SIZE = 50;
// F8's one choice in the address (F8 §1): ?complaint= names the complaint the view shows, and the list's page size.
