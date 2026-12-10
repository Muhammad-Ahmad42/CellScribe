import { screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { vi } from "vitest";

import { InvitePeopleDialog } from "../components/invite-people-dialog";
import type { InvitePeopleProps } from "../hooks/use-invite-people";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { renderInvitations, testWords } from "./invitations-test-kit";

export const ORGANISATION = "019a6e80-1b7c-7f39-a2d4-5e8c1f6b3a92";
export const WAIT = { timeout: 10_000 };

export function inviteProps(
  extra: Partial<InvitePeopleProps> = {},
): InvitePeopleProps {
  return {
    words: testWords.invite,
    organisationId: ORGANISATION,
    workspaceId: NORTH.id,
    onClose: vi.fn(),
    onSent: vi.fn(),
    ...extra,
  };
}

export async function renderDialog(extra: Partial<InvitePeopleProps> = {}) {
  const props = inviteProps(extra);
  const view = renderInvitations(<InvitePeopleDialog {...props} />);
  await screen.findByRole("dialog");
  return { props, ...view };
}

export async function openInvite(extra: Partial<InvitePeopleProps> = {}) {
  const { props, ...view } = await renderDialog(extra);
  await screen.findByRole("checkbox", { name: "North region" }, WAIT);
  return { props, ...view };
}

export const dialog = () => screen.getByRole("dialog");
export const emails = () =>
  within(dialog()).getAllByRole("textbox", { name: "Work email" });
export const send = () =>
  within(dialog()).getByRole("button", { name: /^Send/ });

export async function chooseRole(user: UserEvent, row: number, label: string) {
  const roles = within(dialog()).getAllByRole("combobox");
  const box = roles[row];
  if (box) await user.click(box);
  await user.click(await screen.findByRole("option", { name: label }));
}

export async function fillPerson(
  user: UserEvent,
  row: number,
  person: { email: string; role: string },
) {
  const input = emails()[row];
  if (input) await user.type(input, person.email);
  await chooseRole(user, row, person.role);
}
// What O12's unit tests share: the dialog opened with its providers and options loaded, and the steps that fill a person's row.
