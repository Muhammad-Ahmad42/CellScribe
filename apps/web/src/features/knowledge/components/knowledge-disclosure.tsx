import { Button } from "@/components/ui/button";
import { chevronDownGlyph, chevronUpGlyph } from "@/components/ui/icons";

type KnowledgeDisclosureProps = {
  open: boolean;
  controls: string;
  openLabel: string;
  closeLabel: string;
  onToggle: () => void;
  className?: string;
};

export function KnowledgeDisclosure(props: KnowledgeDisclosureProps) {
  const { open, controls, openLabel, closeLabel, onToggle, className } = props;
  return (
    <Button
      kind="tertiary"
      size="sm"
      className={className}
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      trailingIcon={open ? chevronUpGlyph : chevronDownGlyph}
      onClick={onToggle}
    >
      {open ? closeLabel : openLabel}
    </Button>
  );
}
// D12's row disclosure (D12 §12): "See where it was cited" with aria-expanded, a chevron showing its state.
