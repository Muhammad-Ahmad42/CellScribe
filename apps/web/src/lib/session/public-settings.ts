export interface PublicSettings {
  supportUrl: string | null;
  statusUrl: string | null;
  privacyUrl: string | null;
  singleSignOn: boolean;
}

export const NO_PUBLIC_SETTINGS: PublicSettings = {
  supportUrl: null,
  statusUrl: null,
  privacyUrl: null,
  singleSignOn: false,
};
// The public deployment settings' shape (06 Q24, A1 §6, O4 §6), and the form with no address set that shows while they load or fail.
