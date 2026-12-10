import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { withoutSecrets } from "@/lib/store";

import {
  renderIntegrations,
  resetIntegrations,
  withIntegrations,
  withIntegrationsVariant,
} from "../mocks/integrations-test-kit";
import {
  connectIntegration,
  createIntegrationsStore,
} from "../store/integrations-store";

vi.mock("next/navigation", () => ({
  usePathname: () => "/w/sample/settings/integrations",
  useParams: () => ({}),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const SECRET = "s3cr3t-typed-value";
const FRESH = "Confirm it's you first.";

beforeEach(() => withIntegrations());
afterEach(() => {
  cleanup();
  resetIntegrations();
});

const card = (name: string) => screen.findByRole("region", { name });
const later = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

async function createKey() {
  const user = userEvent.setup();
  renderIntegrations();
  await card("API keys");
  await user.click(screen.getByRole("button", { name: "Create a key" }));
  await user.type(screen.getByRole("textbox", { name: "Key name" }), "Planner");
  await user.click(screen.getByRole("checkbox", { name: "Read issues" }));
  await user.type(screen.getByLabelText("Expires on"), later(30));
  await user.click(screen.getByRole("button", { name: "Create key" }));
}

describe("J15 security fixes", () => {
  it("J15 tells the person to revoke a key whose value was already shown", async () => {
    withIntegrationsVariant("apiKeysCreateReplayed");
    await createKey();
    const message =
      "That key was already shown once. Revoke it and create another.";
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByText("Key created · Planner")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Revoke" })).toBeInTheDocument();
  });

  it("J15 asks for a fresh two-step check on Create key and keeps the input", async () => {
    withIntegrationsVariant("apiKeysMfaRequired");
    await createKey();
    expect(await screen.findByText(FRESH)).toBeVisible();
    expect(screen.getByRole("button", { name: "Verify again" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Key name" })).toHaveValue(
      "Planner",
    );
  });

  it("J15 asks for a fresh two-step check on Connect and masks the secret", async () => {
    withIntegrationsVariant("integrationsMfaRequired");
    const user = userEvent.setup();
    renderIntegrations();
    await card("Ticketing");
    await user.click(
      screen.getByRole("button", { name: "Connect a ticketing tool" }),
    );
    await user.click(screen.getByRole("combobox", { name: "Kind" }));
    await user.click(await screen.findByRole("option", { name: "ServiceNow" }));
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Backup");
    await user.type(
      screen.getByRole("textbox", { name: "Instance address" }),
      "https://backup.example.test",
    );
    await user.type(screen.getByRole("textbox", { name: "Client ID" }), "abc");
    const secret = screen.getByLabelText("Client secret");
    expect(secret).toHaveAttribute("type", "password");
    expect(secret).toHaveAttribute("autocomplete", "new-password");
    await user.type(secret, SECRET);
    await user.click(screen.getByRole("button", { name: "Connect" }));
    expect(await screen.findByText(FRESH)).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Backup");
  });

  it("J15 keeps no secret in the write key or the store after a failed connect", async () => {
    const body = { secret: SECRET, name: "Backup" };
    const keyed = JSON.stringify(await withoutSecrets(body));
    expect(keyed).not.toContain(SECRET);
    expect(keyed).toContain("Backup");
    const again = JSON.stringify(await withoutSecrets({ ...body }));
    expect(again).toBe(keyed);
    const down = async () => {
      throw new Error("down");
    };
    const service = { list: down, connect: down } as never;
    const store = createIntegrationsStore("ws", service);
    const request = { kind: "servicenow", name: "Backup", secret: SECRET };
    const outcome = await connectIntegration(
      store,
      "ws",
      request as never,
      service,
    );
    expect(outcome.ok).toBe(false);
    expect(JSON.stringify(store.getState().resource)).not.toContain(SECRET);
  });
});
// J15's security fixes (review 3.8 S1, S2, S3, S10): a replayed key, the fresh two-step check, and no secret kept after a failed write.
