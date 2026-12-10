import { pathsV1WorkspacesWsManagerWorkloadGetParametersQuerySortValues as SORT_VALUES } from "@cellscribe/contracts";

export const DEFAULT_SORT = "-longest_wait";

export const SORTS = SORT_VALUES;
// H2's sorts (H2 §7): the contract's twelve values, a leading minus for high to low; the default is the longest wait.
