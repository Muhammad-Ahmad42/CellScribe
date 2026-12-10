import { defineChecks } from "./auth-checks";
import { heading, MUHAMMAD } from "./auth-kit";

defineChecks("A2", {
  "new account": {
    path: "/invitations/inv-new",
    ready: (page) => heading(page, "Join North region").waitFor(),
  },
  "existing account": {
    path: "/invitations/inv-existing",
    ready: (page) => heading(page, "Join South region").waitFor(),
  },
  "other address": {
    path: "/invitations/inv-new",
    options: { choices: { variants: { account: "viewerActive" } } },
    ready: (page) => page.getByText(MUHAMMAD).first().waitFor(),
  },
  expired: {
    path: "/invitations/inv-expired",
    ready: (page) => heading(page, "This invitation has expired").waitFor(),
  },
  used: {
    path: "/invitations/inv-used",
    ready: (page) =>
      heading(page, "This invitation was already used").waitFor(),
  },
});
// A2's accessibility and layout (AC10, AC11): axe in both themes in five states, and six widths with no overflow.
