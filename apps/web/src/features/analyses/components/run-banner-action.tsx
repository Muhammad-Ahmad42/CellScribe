import { GatedSmallLink } from "./gated-small-link";

type RunBannerActionProps = {
  href: string;
  label: string;
  reason?: string;
};

export function RunBannerAction({ href, label, reason }: RunBannerActionProps) {
  return (
    <GatedSmallLink
      href={href}
      allowed={reason === undefined}
      reason={reason ?? ""}
      className="-my-1 ms-1 align-baseline"
    >
      {label}
    </GatedSmallLink>
  );
}
// A banner's small tertiary link (E5 §8), set in the banner's own line; with a reason it is disabled and focusable.
