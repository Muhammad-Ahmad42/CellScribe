import { Button } from "@/components/ui/button";
import { plusGlyph } from "@/components/ui/icons";

type FiltersAddChipProps = {
  label: string;
  allowed: boolean;
  onOpen: () => void;
};

export function FiltersAddChip({
  label,
  allowed,
  onOpen,
}: FiltersAddChipProps) {
  return (
    <Button
      icon={plusGlyph}
      aria-haspopup="dialog"
      disabled={!allowed}
      onClick={onOpen}
    >
      {label}
    </Button>
  );
}
// O15's "Add filter" (O15 §7): opens the drawer with every filter at once, beside the dropdowns that change one filter at a time.
