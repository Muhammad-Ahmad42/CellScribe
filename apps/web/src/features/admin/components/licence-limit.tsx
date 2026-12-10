import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { limitText } from "../lib/licence-view";

type LicenceLimitProps = {
  value: number | null;
  template: string;
  noLimit: string;
  mark: string;
};

export function LicenceLimit(props: LicenceLimitProps) {
  const { value, template, noLimit, mark } = props;
  const text = limitText(value, template);
  if (text !== null) return <span className="tabular-nums">{text}</span>;
  return (
    <span title={noLimit}>
      <span aria-hidden="true">{mark}</span>
      <VisuallyHidden>{noLimit}</VisuallyHidden>
    </span>
  );
}
// A licence limit with its unit, or a dash that says "The licence sets no limit." when the file sets none (J19 §6), never a zero.
