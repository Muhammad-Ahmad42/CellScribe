export const SITES_LONG = "sitesLong";
export const SITES_NO_IDENTITY = "sitesNoIdentity";
export const SITES_IMPORT_ERRORS = "sitesImportErrors";
export const SITES_IMPORT_FAILS = "sitesImportFails";
export const SITES_SAVE_CONFLICT = "sitesSaveConflict";
export const SITES_SAVE_FAILS = "sitesSaveFails";
export const SITES_SAVE_RATE_LIMITED = "sitesSaveRateLimited";
export const SITES_MORE_FAILS = "sitesMoreFails";
export const SITES_NEIGHBOURS_FAIL = "sitesNeighboursFail";

export const SITES_VARIANTS: readonly string[] = [
  SITES_LONG,
  SITES_NO_IDENTITY,
  SITES_IMPORT_ERRORS,
  SITES_IMPORT_FAILS,
  SITES_SAVE_CONFLICT,
  SITES_SAVE_FAILS,
  SITES_SAVE_RATE_LIMITED,
  SITES_MORE_FAILS,
  SITES_NEIGHBOURS_FAIL,
];
// J9's switcher variants (J9 §8): 60 cells, no identities, an import with skipped rows or failing, a save refused, and parts failing alone.
