import type { ComponentProps } from "react";

import { Button } from "./button";

type DescribedButtonProps = ComponentProps<typeof Button> & {
  describedBy: string;
};

export function DescribedButton({
  describedBy,
  ...rest
}: DescribedButtonProps) {
  return <Button {...rest} aria-describedby={describedBy} />;
}
// A Button whose description is fixed, so the Tooltip around it cannot add its own words a second time.
