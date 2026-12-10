import { Button } from "@/components/ui/button";
import { buildingGlyph } from "@/components/ui/icons";
import { LabelledDivider } from "@/components/ui/labelled-divider";

type CompanySignInProps = {
  or: string;
  label: string;
  busy: boolean;
  loading: boolean;
  onPress: () => void;
};

export function CompanySignIn({
  or,
  label,
  busy,
  loading,
  onPress,
}: CompanySignInProps) {
  return (
    <>
      <LabelledDivider label={or} />
      <div className="flex flex-col gap-stack-tight">
        <Button
          kind="secondary"
          touch
          block
          icon={buildingGlyph}
          loading={loading}
          disabled={busy && !loading}
          onClick={onPress}
        >
          {label}
        </Button>
      </div>
    </>
  );
}
// A1's company sign-in block (V1, single_sign_on): the "or" divider and the secondary button, disabled while a password sign-in runs.
