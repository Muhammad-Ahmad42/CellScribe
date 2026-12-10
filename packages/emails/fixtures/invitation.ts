import type { InvitationEmailProps } from "../emails/invitation.tsx";

const northRegion = { name: "North region", timeZone: "Asia/Riyadh" };
const longText = "radio performance and optimisation team for the long coastal corridor sites on bands n78 and n41, covering every district";
const longName = (start: string): string => `${start} ${longText}`.slice(0, 120);

const invited: InvitationEmailProps = {
  variant: "invited",
  recipientEmail: "sara.nasser@example.com",
  inviterName: "Layla Haddad",
  workspace: northRegion,
  organisationName: "Sample Telecom",
  role: "Engineer",
  expiresAt: "2026-11-25T05:40:00Z",
  lifetimeDays: 7,
  link: "https://app.cellscribe.example/invitations/inv-new",
};

export const invitationFixtures = {
  invited,
  existingAccount: {
    ...invited,
    recipientEmail: "muhammad.aziz@example.com",
    workspace: { name: "South region", timeZone: "Asia/Riyadh" },
    role: "Viewer",
    link: "https://app.cellscribe.example/invitations/inv-existing",
  },
  sentAgain: { ...invited, variant: "sent_again" },
  firstOrgAdmin: {
    ...invited,
    variant: "first_org_admin",
    recipientEmail: "layla.haddad@example.com",
    inviterName: null,
    workspace: null,
    role: null,
  },
  longNames: {
    ...invited,
    workspace: { name: longName("North region"), timeZone: "Asia/Riyadh" },
    organisationName: longName("Sample Telecom"),
  },
} satisfies Record<string, InvitationEmailProps>;
// M1 invitation fixtures: invited, existing account, sent again, first organisation admin and long names.
