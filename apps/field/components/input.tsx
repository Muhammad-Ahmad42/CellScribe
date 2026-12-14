import type { ComponentProps } from "react";
import { TextInput } from "react-native";

type InputProps = Omit<
  ComponentProps<typeof TextInput>,
  "className" | "style"
> & {
  variant?: "default" | "code";
  invalid?: boolean;
};

const VARIANTS = {
  default: "text-body-mobile",
  code: "font-mono text-page-title tracking-label uppercase",
};

export function Input({
  variant = "default",
  invalid = false,
  editable = true,
  ...rest
}: InputProps) {
  const code = variant === "code";
  return (
    <TextInput
      {...rest}
      editable={editable}
      autoCorrect={code ? false : rest.autoCorrect}
      autoCapitalize={code ? "characters" : rest.autoCapitalize}
      spellCheck={code ? false : rest.spellCheck}
      className={`min-h-target-field w-full rounded-md border bg-control-fill px-3 text-text ${VARIANTS[variant]} ${invalid ? "border-critical" : "border-control-edge"} ${editable ? "" : "opacity-disabled"}`}
      placeholderClassName="text-placeholder"
    />
  );
}
// The Input: a 48 dp text field, red-edged when invalid; the code variant is mono, upper case and without suggestions (K1 §5).
