import { checkGlyph, clockGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

type DevicesStatePillProps = { silent: string | null; active: string };

export function DevicesStatePill({ silent, active }: DevicesStatePillProps) {
  if (silent) {
    return (
      <Pill tone="warning" icon={clockGlyph}>
        {silent}
      </Pill>
    );
  }
  return (
    <Pill tone="success" icon={checkGlyph}>
      {active}
    </Pill>
  );
}
// J16's state (J16 §6): "Active" with a check, or "Silent for {n} days" with a clock, never colour alone.
