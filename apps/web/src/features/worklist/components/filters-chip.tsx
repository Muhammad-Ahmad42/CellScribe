import { Chip } from "@/components/ui/chip";

type FiltersChipProps = {
  text: string;
  removeLabel: string;
  onRemove: () => void;
};

export function FiltersChip({ text, removeLabel, onRemove }: FiltersChipProps) {
  return (
    <Chip active removeLabel={removeLabel} onRemove={onRemove}>
      {text}
    </Chip>
  );
}
// A removable chip beside the dropdowns (D2 §4): the fault signature D7 sends, such as "Signature: Transport · X2 degradation".
