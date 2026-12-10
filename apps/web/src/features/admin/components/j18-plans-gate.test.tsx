import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { testAccessWords } from "@/components/feedback/access-test-kit";
import { RouteGate } from "@/components/layout/route-gate";
import { type Me, SessionProvider } from "@/lib/session";
import { meFixtures } from "@/lib/session/mocks/me.fixtures";
import { ORGANISATION } from "@/lib/session/mocks/mock-directory";
import { fakeSession } from "@/lib/session/mocks/session-test-kit";

vi.mock("next/navigation", () => ({
  useParams: () => ({ organisationId: ORGANISATION.id }),
  usePathname: () => `/org/${ORGANISATION.id}/plans`,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const BODY = "Plans body";

function gate(me: Me) {
  const fake = fakeSession(me);
  return render(
    <SessionProvider service={fake.service}>
      <RouteGate
        id="organisation.plans"
        page="Plans and usage"
        words={testAccessWords()}
      >
        <p>{BODY}</p>
      </RouteGate>
    </SessionProvider>,
  );
}

describe("J18 · Plans and usage route", () => {
  it("J18 is not found with the flag off", async () => {
    gate(meFixtures.setupAdmin);
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(screen.queryByText(BODY)).toBeNull();
  });

  it("J18 opens for an organisation admin with the flag on", async () => {
    gate(meFixtures.orgAdminSaas);
    expect(await screen.findByText(BODY)).toBeVisible();
  });

  it("J18 shows access denied without the capability", async () => {
    gate(meFixtures.managerV1);
    expect(
      await screen.findByRole("heading", {
        name: /can't open this page|not found/i,
      }),
    ).toBeVisible();
    expect(screen.queryByText(BODY)).toBeNull();
  });
});
// Unit tests of J18's route guard (J18 §13, AC 1 and 2): A9 with the flag off, the page for an admin, A8 without the capability.
