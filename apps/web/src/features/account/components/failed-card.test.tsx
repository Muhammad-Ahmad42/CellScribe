import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { failedKindOf } from "../lib/failed-state";
import { renderAuth, words } from "../mocks/auth-test-kit";
import { FailedCard } from "./failed-card";

const REFERENCE = "4bf92f3577b34da6a3ce929d0e0e4736";

const open = (reason?: string, reference?: string) =>
  renderAuth(
    <FailedCard words={words.failed} reason={reason} reference={reference} />,
  );

const cases = [
  ["disabled", words.failed.disabled],
  ["locked", words.failed.locked],
  ["company_sign_in_failed", words.failed.company],
] as const;

describe("A7 sign-in failed", () => {
  it.each(cases)("A7 shows the copy for %s", async (reason, copy) => {
    open(reason);
    expect(
      await screen.findByRole("heading", { name: copy.title }),
    ).toBeVisible();
    expect(screen.getByText(copy.line)).toBeVisible();
    expect(screen.getByRole("link", { name: copy.action })).toHaveAttribute(
      "href",
      "/sign-in",
    );
  });

  it("A7 shows only a well-formed reference", async () => {
    open("locked", REFERENCE);
    expect(await screen.findByLabelText("Reference")).toHaveValue(REFERENCE);
    expect(screen.getByLabelText("Reference")).toHaveAttribute("readonly");
  });

  it.each([
    "4BF92F3577B34DA6A3CE929D0E0E4736",
    "abc",
    `${REFERENCE}0`,
    "<b>x</b>",
  ])("A7 hides a reference that is not well formed: %s", async (bad) => {
    open("locked", bad);
    await screen.findByRole("heading", { name: words.failed.locked.title });
    expect(screen.queryByLabelText("Reference")).toBeNull();
    expect(screen.queryByText(bad)).toBeNull();
  });

  it("A7 treats an unknown or missing reason as a general failure", async () => {
    open("<script>");
    expect(
      await screen.findByRole("heading", { name: words.failed.unknown.title }),
    ).toBeVisible();
    expect(screen.queryByText("<script>")).toBeNull();
  });

  it("A7 reads a company sign-in failure as unknown while single sign-on is off", () => {
    expect(failedKindOf("company_sign_in_failed", false)).toBe("unknown");
    expect(failedKindOf("company_sign_in_failed", true)).toBe("company");
  });
});
// A7's unit tests: the copy for each reason, a well-formed reference only, the general state and the button back to A1.
