import { Button } from "@/components/ui/button";

type SessionPickButtonProps = { label: string; onPick: () => void };

export function SessionPickButton({ label, onPick }: SessionPickButtonProps) {
  return (
    <Button kind="tertiary" size="sm" className="-ms-3" onClick={onPick}>
      {label}
    </Button>
  );
}
// A point's name as a button (K14 §7): picks the point, ringing it on the map and in both tables, from the keyboard too.
