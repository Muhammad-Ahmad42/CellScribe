import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setMockControls } from "@/lib/mock/controls";
import { holdReferenceMorning } from "@/lib/reads/mocks/page-test-kit";

import { LIST_IDS } from "../mocks/recipient-list-admin.fixtures";
import { CHANGE_IDS } from "../mocks/recipient-list-change.fixtures";
import {
  renderLists,
  resetLists,
  testListWords,
  withListVariant,
} from "../mocks/recipient-list-test-kit";

const words = testListWords();

beforeEach(() => holdReferenceMorning());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  resetLists();
});

async function openEdit(listId: string = LIST_IDS.transport) {
  const user = userEvent.setup();
  renderLists(`?list=${listId}`);
  const drawer = await screen.findByRole("dialog");
  await user.click(
    await within(drawer).findByRole("button", { name: words.drawer.edit }),
  );
  return {
    user,
    form: within(await screen.findByRole("dialog", { name: /^Edit / })),
  };
}

const send = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: words.form.send }));

describe("J11 Recipient lists form", () => {
  it("J11 checks the list form", async () => {
    const { user, form } = await openEdit();
    const sendButton = form.getByRole("button", { name: words.form.send });
    expect(sendButton).toHaveAccessibleDescription(words.form.nothingChanged);
    await user.click(form.getByRole("button", { name: words.form.addAddress }));
    await user.type(
      form.getByRole("textbox", { name: "Address 1" }),
      "transport.noc@operator.example",
    );
    await send(user);
    expect(
      await form.findByText(words.problems.addressTaken),
    ).toBeInTheDocument();
    await user.clear(form.getByRole("textbox", { name: "Address 1" }));
    await user.type(
      form.getByRole("textbox", { name: "Address 1" }),
      "not-an-address",
    );
    await send(user);
    expect(
      await form.findByText(words.problems.addressInvalid),
    ).toBeInTheDocument();
    await user.click(form.getByRole("button", { name: "Remove row 1" }));
    await user.click(
      form.getByRole("button", {
        name: "Remove transport.noc@operator.example",
      }),
    );
    await user.click(
      form.getByRole("button", {
        name: "Remove transport.lead@operator.example",
      }),
    );
    expect(form.getAllByText(words.form.willRemove)).toHaveLength(2);
    expect(form.getByText("0 to add · 2 to remove")).toBeInTheDocument();
    await send(user);
    expect(await form.findByText(words.problems.noAddress)).toBeInTheDocument();
  });

  it("J11 sends a list change for approval", async () => {
    const { user, form } = await openEdit();
    await user.click(form.getByRole("button", { name: words.form.addAddress }));
    await user.type(
      form.getByRole("textbox", { name: "Address 1" }),
      "ops@operator.example",
    );
    await send(user);
    expect(
      await screen.findByText("Change sent for approval · Transport team"),
    ).toBeInTheDocument();
    const drawer = within(
      await screen.findByRole("dialog", { name: "Transport team" }),
    );
    expect(await drawer.findByText(words.change.pill)).toBeInTheDocument();
  });

  it("J11 handles a failed change or decision", async () => {
    withListVariant("recipientListChanged");
    const { user, form } = await openEdit();
    await user.click(form.getByRole("button", { name: words.form.addAddress }));
    await user.type(
      form.getByRole("textbox", { name: "Address 1" }),
      "ops@operator.example",
    );
    await send(user);
    expect(
      await screen.findByText(words.banners.changedLead),
    ).toBeInTheDocument();
    expect(form.getByRole("textbox", { name: "Address 1" })).toHaveValue(
      "ops@operator.example",
    );
    withListVariant("recipientListChangeWaiting");
    await send(user);
    expect(
      await screen.findByText(words.banners.waitingLead),
    ).toBeInTheDocument();
    withListVariant("recipientListSendTimeout");
    await send(user);
    expect(
      await screen.findByText(words.banners.sendTimeout),
    ).toBeInTheDocument();
  });

  it("J11 refuses a name already taken", async () => {
    const user = userEvent.setup();
    renderLists();
    await user.click(await screen.findByRole("button", { name: words.create }));
    const form = within(
      await screen.findByRole("dialog", { name: words.form.createHead }),
    );
    await user.type(
      form.getByRole("textbox", { name: words.form.name }),
      "Transport team",
    );
    await user.type(
      form.getByRole("textbox", { name: "Address 1" }),
      "a@operator.example",
    );
    await send(user);
    expect(await form.findByText(words.problems.nameTaken)).toBeInTheDocument();
  });

  it("J11 withdraws its own change with no confirmation", async () => {
    withListVariant("recipientListOwnChange");
    const user = userEvent.setup();
    renderLists(`?list=${LIST_IDS.optimisation}`);
    const drawer = within(
      await screen.findByRole("dialog", { name: "Optimisation team" }),
    );
    await user.click(
      await drawer.findByRole("button", { name: words.change.withdraw }),
    );
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(
      await screen.findByText("Change withdrawn · Optimisation team"),
    ).toBeInTheDocument();
  });

  it("J11 shows its empty and error states", async () => {
    setMockControls({ scenario: "empty" });
    renderLists();
    expect(await screen.findByText(words.empty.title)).toBeInTheDocument();
    cleanup();
    setMockControls({ scenario: "error" });
    renderLists();
    expect(await screen.findByText(words.errorTitle)).toBeInTheDocument();
    cleanup();
    setMockControls({ scenario: "default" });
    renderLists("?list=019a0000-0000-7000-8000-000000000000");
    expect(
      await screen.findByText(words.drawer.listNotFound),
    ).toBeInTheDocument();
    cleanup();
    renderLists(`?change=${CHANGE_IDS.rejected}`);
    expect(
      await screen.findByText(
        "Rejected by you at 10:05: The address is wrong. The list is unchanged.",
      ),
    ).toBeInTheDocument();
  });
});
// Unit tests for J11's form and failures (J11 §6, §8, §13): the rules, a sent change, 412 and 409s, withdraw, empty, error, not found.
