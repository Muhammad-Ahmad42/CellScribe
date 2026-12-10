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
  usePathname: () => `/org/${ORGANISATION.id}/licence`,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const BODY = "Licence body";

function gate(me: Me) {
  const fake = fakeSession(me);
  return render(
    <SessionProvider service={fake.service}>
      <RouteGate
        id="organisation.licence"
        page="Licence"
        words={testAccessWords()}
      >
        <p>{BODY}</p>
      </RouteGate>
    </SessionProvider>,
  );
}

describe("J19 Licence route", () => {
  it("J19 is not found with the flag off", async () => {
    gate(meFixtures.setupAdmin);
    expect(
      await screen.findByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    expect(screen.queryByText(BODY)).toBeNull();
  });

  it("J19 opens for an organisation admin", async () => {
    gate(meFixtures.orgAdmin);
    expect(await screen.findByText(BODY)).toBeVisible();
  });

  it("J19 shows access denied without the capability", async () => {
    gate(meFixtures.managerV1);
    expect(
      await screen.findByRole("heading", {
        name: /can't open this page|not found/i,
      }),
    ).toBeVisible();
    expect(screen.queryByText(BODY)).toBeNull();
  });
});
// Unit tests of J19's route guard (J19 §13, AC 1 and 2): A9 with the flag off, the page for an admin, A8 without the capability.
