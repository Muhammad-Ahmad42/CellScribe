import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PasswordRules, type PasswordRule } from "./password-rules";

const statusWords = { unmet: "not met", met: "met", failed: "failed" };

function setup(rules: PasswordRule[]) {
  render(
    <PasswordRules
      id="rules"
      rules={rules}
      statusWords={statusWords}
      allMetMessage="All password rules met"
    />,
  );
}

describe("PasswordRules (P57)", () => {
  it("lists each rule with an icon and a hidden status word", () => {
    setup([
      { id: "a", label: "12 characters", status: "met" },
      { id: "b", label: "Not your email", status: "unmet" },
      { id: "c", label: "Not common", status: "failed" },
    ]);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("12 characters met");
    expect(items[1]).toHaveTextContent("not met");
    expect(items[2]).toHaveTextContent("failed");
    expect(items[0]?.className).toContain("text-success");
    expect(items[2]?.className).toContain("text-critical");
    items.forEach((item) => expect(item.querySelector("svg")).not.toBeNull());
    expect(screen.getByRole("list")).toHaveAttribute("id", "rules");
  });

  it("says nothing until every rule is met", () => {
    setup([{ id: "a", label: "12 characters", status: "unmet" }]);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("announces once when all are met", () => {
    setup([{ id: "a", label: "12 characters", status: "met" }]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "All password rules met",
    );
  });
});
// Unit tests of the password rules: icon plus words per status and the single polite status.
