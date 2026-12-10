export const RECIPIENT_LIST_VARIANTS = [
  "recipientListOwnChange",
  "recipientListNoOtherAdmin",
  "recipientListChangeWaiting",
  "recipientListChanged",
  "recipientListSendFails",
  "recipientListSendTimeout",
  "recipientListAlreadyDecided",
  "recipientListDecisionFails",
  "recipientListDrawerFails",
  "recipientListMany",
] as const;

export type RecipientListVariant = (typeof RECIPIENT_LIST_VARIANTS)[number];
// The variants the scenario switcher lists for J11 under Reports: your own or an unapprovable change, refused sends and decisions.
