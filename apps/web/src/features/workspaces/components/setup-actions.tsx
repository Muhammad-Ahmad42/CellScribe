import { Button } from "@/components/ui/button";
import { mergeClasses } from "@/lib/styling/variants";

type SetupActionsProps = {
  signOutLabel: string;
  busy: boolean;
  onSignOut: () => void;
  leaveLabel?: string;
  onLeave?: () => void;
  disabled?: boolean;
};

export function SetupActions({
  signOutLabel,
  busy,
  onSignOut,
  leaveLabel,
  onLeave,
  disabled,
}: SetupActionsProps) {
  return (
    <div
      className={mergeClasses(
        "-mb-3 flex items-center",
        leaveLabel ? "-mx-3 justify-between" : "justify-center",
      )}
    >
      {leaveLabel ? (
        <Button
          kind="tertiary"
          touch
          className="text-meta"
          disabled={disabled}
          onClick={onLeave}
        >
          {leaveLabel}
        </Button>
      ) : null}
      <Button
        kind="tertiary"
        touch
        className="text-meta"
        disabled={busy || disabled}
        onClick={onSignOut}
      >
        {signOutLabel}
      </Button>
    </div>
  );
}
// The row under a setup card (B1 §4, B2 §4): a tertiary Back or Cancel at the start and Sign out at the end, or Sign out alone, centred.
