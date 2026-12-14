import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { appError } from "@/lib/errors";

import {
  asAdmin,
  renderAgentSettings,
  resetAgentSettings,
  testAgentSettingsWords,
} from "../mocks/agent-settings-test-kit";
import { agentSettingsService } from "../services";

const words = testAgentSettingsWords().agent;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetAgentSettings();
});

const field = () => screen.findByRole("textbox", { name: words.domainLabel });
const add = () => screen.getByRole("button", { name: words.domainAdd });
const save = () => screen.getByRole("button", { name: "Save changes" });
const list = () => screen.getByRole("list", { name: words.domainsListLabel });

async function typeDomain(text: string) {
  const user = userEvent.setup();
  renderAgentSettings();
  await user.type(await field(), text);
  return user;
}

describe("J10 Company domains on the Agent tab", () => {
  it("J10 shows the saved domains, each with a labelled remove button", async () => {
    asAdmin();
    renderAgentSettings();
    await field();
    expect(within(list()).getByText("operator.example")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove operator.example" }),
    ).toBeInTheDocument();
    expect(screen.getByText(words.domainsLine)).toBeInTheDocument();
  });

  it("J10 adds a domain trimmed and lower-cased", async () => {
    asAdmin();
    const user = await typeDomain("  Transport.Example ");
    await user.click(add());
    expect(within(list()).getByText("transport.example")).toBeInTheDocument();
    expect(await field()).toHaveValue("");
  });

  it("J10 adds a domain with Enter and does not save the form", async () => {
    asAdmin();
    const spy = vi.spyOn(agentSettingsService, "update");
    const user = await typeDomain("core.example{Enter}");
    expect(within(list()).getByText("core.example")).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
    await user.click(save());
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("J10 removes a domain and shows the empty line", async () => {
    asAdmin();
    const user = userEvent.setup();
    renderAgentSettings();
    await field();
    await user.click(
      screen.getByRole("button", { name: "Remove operator.example" }),
    );
    expect(screen.getByText(words.domainsEmpty)).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: words.domainsListLabel })).toBe(
      null,
    );
  });

  it("J10 refuses a text that is not a domain", async () => {
    asAdmin();
    const user = await typeDomain("not a domain");
    await user.click(add());
    expect(screen.getByText(words.domainInvalid)).toBeInTheDocument();
    expect(within(list()).queryByText("not a domain")).toBeNull();
  });

  it("J10 refuses a domain that is already listed", async () => {
    asAdmin();
    const user = await typeDomain("OPERATOR.example");
    await user.click(add());
    expect(screen.getByText(words.domainTwice)).toBeInTheDocument();
  });

  it("J10 refuses a 21st domain", async () => {
    asAdmin();
    const user = userEvent.setup();
    renderAgentSettings();
    const input = await field();
    for (let step = 1; step < 20; step += 1) {
      await user.type(input, `host${step}.example{Enter}`);
    }
    expect(within(list()).getAllByRole("listitem")).toHaveLength(20);
    await user.type(input, "extra.example");
    await user.click(add());
    expect(screen.getByText(words.domainLimit)).toBeInTheDocument();
  });

  it("J10 sends inside_domains only when the list changed", async () => {
    asAdmin();
    const spy = vi.spyOn(agentSettingsService, "update");
    const user = await typeDomain("core.example{Enter}");
    await user.click(save());
    expect(await screen.findByText(words.saved)).toBeInTheDocument();
    const [, body] = spy.mock.calls[0] ?? [];
    expect(body).toEqual({
      inside_domains: ["operator.example", "core.example"],
    });
  });

  it("J10 puts a 422 on its entry under that domain", async () => {
    asAdmin();
    const refused = appError("validation", {
      status: 422,
      type: "/problems/validation",
      fields: { "/inside_domains/1": ["Not a host name."] },
    });
    vi.spyOn(agentSettingsService, "update").mockRejectedValueOnce(refused);
    const user = await typeDomain("core.example{Enter}");
    await user.click(save());
    expect(await screen.findByText(words.domainRefused)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove core.example" }),
    ).toHaveAttribute("aria-invalid", "true");
  });
});
// Unit tests for J10's Company domains (J10 §13): add, remove, lower-casing, the three client errors, the PATCH and the 422.
