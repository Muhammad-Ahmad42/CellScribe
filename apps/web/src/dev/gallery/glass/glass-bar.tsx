import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";
import { bellGlyph } from "@/components/ui/icons";

type GlassBarProps = {
  title: string;
  bell: string;
  account: string;
  initials: string;
};

export function GlassBar({ title, bell, account, initials }: GlassBarProps) {
  return (
    <div className="absolute inset-x-0 top-0 flex h-(--doc-glass-bar-height) items-center gap-2 glass border-x-0 border-t-0 ps-4 pe-2 shadow-(--doc-glass-bar-shadow)">
      <span className="flex-1 text-section-heading">{title}</span>
      <IconButton icon={bellGlyph} iconSize="lg" label={bell} />
      <button
        type="button"
        className="inline-grid h-control w-account-button place-items-center rounded-md focus-visible:focus-ring"
      >
        <Avatar initials={initials} label={account} />
      </button>
    </div>
  );
}
// The Glass board's top bar once content scrolls under it: glass with only its foot hairline and the top light line.
