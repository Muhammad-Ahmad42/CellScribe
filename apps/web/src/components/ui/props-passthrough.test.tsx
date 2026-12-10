import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Avatar } from "./avatar";
import { CardHead } from "./card-head";
import { ChipChoiceGroup } from "./chip-choice-group";
import { Confidence } from "./confidence";
import { Divider } from "./divider";
import { Field } from "./field";
import { Kbd } from "./kbd";
import { PasswordRules } from "./password-rules";
import { Pill } from "./pill";
import { Progress } from "./progress";
import { Tag } from "./tag";
import { VisuallyHidden } from "./visually-hidden";

const extra = {
  "data-testid": "root",
  "data-demo": "hover",
  className: "extra-x",
};

function expectRoot(...defaults: string[]) {
  const root = screen.getByTestId("root");
  expect(root).toHaveAttribute("data-demo", "hover");
  expect(root).toHaveClass("extra-x", ...defaults);
}

describe("kit parts pass props to their root", () => {
  it("CardHead", () => {
    render(<CardHead title="Title" {...extra} />);
    expectRoot("flex", "justify-between");
  });
  it("Divider", () => {
    render(<Divider {...extra} />);
    expectRoot("bg-border", "h-hairline");
  });
  it("Pill", () => {
    render(<Pill {...extra}>Ok</Pill>);
    expectRoot("rounded-full", "bg-(--pill-tint)");
  });
  it("Tag", () => {
    render(<Tag {...extra}>New</Tag>);
    expectRoot("h-tag", "bg-surface-3");
  });
  it("Kbd", () => {
    render(<Kbd {...extra}>K</Kbd>);
    expectRoot("h-kbd", "bg-surface-1");
  });
  it("Avatar", () => {
    render(<Avatar initials="AB" {...extra} />);
    expectRoot("size-avatar", "bg-primary");
  });
  it("Confidence", () => {
    render(
      <Confidence value={50} {...extra}>
        High
      </Confidence>,
    );
    expectRoot("inline-flex", "whitespace-nowrap");
  });
  it("VisuallyHidden", () => {
    render(<VisuallyHidden {...extra}>Hidden</VisuallyHidden>);
    expectRoot("sr-only");
  });
  it("Field", () => {
    render(
      <Field label="Name" {...extra}>
        {(control) => <input {...control} />}
      </Field>,
    );
    expectRoot("flex", "flex-col");
  });
  it("Progress", () => {
    render(<Progress value={40} label="Load" {...extra} />);
    expectRoot("h-meter", "bg-surface-3");
  });
  it("ChipChoiceGroup", () => {
    render(
      <ChipChoiceGroup
        label="Reason"
        options={[{ value: "a", label: "A" }]}
        value="a"
        onValueChange={() => undefined}
        {...extra}
      />,
    );
    expectRoot("flex", "flex-wrap");
  });
  it("PasswordRules", () => {
    render(
      <PasswordRules
        rules={[{ id: "r", label: "Rule", status: "met" }]}
        statusWords={{ unmet: "no", met: "yes", failed: "bad" }}
        allMetMessage="Done"
        {...extra}
      />,
    );
    expectRoot("flex", "flex-col");
  });
});
// Tests that the kit's small parts pass a caller's attributes and class to their root and keep their own classes.
